const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const axios = require("axios");
const multer = require("multer");

const app = express();

app.use(cors());
app.use(express.json());

/* ================================
   FILE UPLOAD CONFIG
================================ */

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage: storage });

app.use("/uploads", express.static("uploads"));

console.log("Starting server...");

/* ================================
   DATABASE CONNECTION
================================ */

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "Alekya@123",
  database: "f3_database",
});

db.connect((err) => {
  if (err) {
    console.log("DB Connection Error:", err);
  } else {
    console.log("Connected to MySQL");
  }
});

/* ================================
   SIGNUP
================================ */

app.post("/signup", async (req, res) => {

  const { email, password, role } = req.body;

  if (!email || !password || !role) {
    return res.status(400).json({
      message: "All fields are required"
    });
  }

  try {

    const checkSql =
      "SELECT * FROM users WHERE email = ?";

    db.query(
      checkSql,
      [email],
      async (err, result) => {

        if (err) {
          return res.status(500).json({
            message: "Server error"
          });
        }

        if (result.length > 0) {
          return res.status(400).json({
            message: "User already exists"
          });
        }

        const hashedPassword =
          await bcrypt.hash(password, 10);

        const insertSql =
          "INSERT INTO users (email, password, role) VALUES (?, ?, ?)";

        db.query(
          insertSql,
          [email, hashedPassword, role],
          (err) => {

            if (err) {
              return res.status(500).json({
                message: "Signup failed"
              });
            }

            res.json({
              message: "Signup successful"
            });

          }
        );

      }
    );

  } catch (error) {

    res.status(500).json({
      message: "Signup failed"
    });

  }

});

/* ================================
   LOGIN
================================ */

app.post("/login", (req, res) => {

  const { email, password } = req.body;

  const sql =
    "SELECT * FROM users WHERE email = ?";

  db.query(sql, [email], async (err, result) => {

    if (err)
      return res.status(500).json({
        message: "Server error"
      });

    if (result.length === 0)
      return res.status(400).json({
        message: "User not found"
      });

    const user = result[0];

    const isMatch =
      await bcrypt.compare(
        password,
        user.password
      );

    if (!isMatch)
      return res.status(400).json({
        message: "Invalid credentials"
      });

    res.json({
      message: "Login successful",
      role: user.role,
    });

  });

});

/* ================================
   UPLOAD PRODUCE
================================ */

app.post(
  "/upload-produce",
  upload.single("image"),
  (req, res) => {

    const {
      name,
      place,
      produce,
      quantity,
      price
    } = req.body;

    const state =
      req.body.state || "";

    const imagePath =
      req.file
        ? `/uploads/${req.file.filename}`
        : "";

    const sql = `
      INSERT INTO marketplace
      (name, place, produce, quantity, price, state, image)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(
      sql,
      [
        name,
        place,
        produce,
        quantity,
        price,
        state,
        imagePath
      ],
      (err) => {

        if (err) {
          return res
            .status(500)
            .send("DB Error");
        }

        res.send({
          message:
            "Upload success"
        });

      }
    );

  }
);

/* ================================
   GET PRODUCTS
================================ */

app.get("/products", (req, res) => {

  const sql =
    "SELECT * FROM marketplace ORDER BY id DESC";

  db.query(sql, (err, result) => {

    if (err) {
      return res
        .status(500)
        .json({
          message:
            "Error fetching products"
        });
    }

    res.json(result);

  });

});
/* ================================
   DELETE PRODUCE
================================ */
/* ================================
   DELETE PRODUCE FROM MARKETPLACE
================================ */

app.delete("/delete-produce/:id", (req, res) => {

  const { id } = req.params;

  console.log("Deleting produce ID:", id);

  const sql =
    "DELETE FROM marketplace WHERE id = ?";

  db.query(sql, [id], (err, result) => {

    if (err) {

      console.log("Delete error:", err);

      return res.status(500).json({
        message: "Delete failed"
      });

    }

    if (result.affectedRows === 0) {

      return res.status(404).json({
        message: "Produce not found"
      });

    }

    res.json({
      success: true
    });

  });

});
/* ================================
   AGMARKNET PRICES
   (ONLY FIX: STATE MATCHING)
================================ */

app.get("/agmarket-prices", async (req, res) => {

  try {

    const commodity =
      req.query.commodity || "";

    const state =
      (req.query.state || "")
        .toUpperCase()
        .trim();

    let offset = 0;
    const limit = 100;

    let finalRecord =
      null;

    while (true) {

      const response =
        await axios.get(
          "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070",
          {
            params: {
              "api-key":
                "579b464db66ec23bdd0000011018001646754d4243a0299db61f7b44",
              format: "json",
              "filters[commodity]":
                commodity,
              limit: limit,
              offset: offset
            }
          }
        );

      const records =
        response.data.records || [];

      if (
        records.length === 0
      )
        break;

      /* ONLY CHANGE HERE */

      finalRecord =
        records.find(
          (item) =>
            item.state &&
            item.state
              .toUpperCase()
              .includes(state)
        );

      if (finalRecord)
        break;

      offset += limit;

      await new Promise(
        (resolve) =>
          setTimeout(
            resolve,
            300
          )
      );

    }

    if (!finalRecord) {

      return res.json({
        commodity,
        mandi:
          "Unavailable",
        state,
        price_per_kg:
          "0.00"
      });

    }

    const modalPrice =
      parseFloat(
        finalRecord.modal_price
      );

    const pricePerKg =
      modalPrice / 100;

    res.json({
      commodity:
        finalRecord.commodity,
      mandi:
        finalRecord.market,
      state:
        finalRecord.state,
      price_per_kg:
        pricePerKg.toFixed(2)
    });

  } catch (error) {

    res.json({
      commodity:
        req.query.commodity,
      mandi:
        "Unavailable",
      state:
        req.query.state,
      price_per_kg:
        "0.00"
    });

  }

});

/* ================================
   SERVER
================================ */

const PORT = 5000;

app.listen(PORT, () => {

  console.log(
    `Server running on port ${PORT}`
  );

});