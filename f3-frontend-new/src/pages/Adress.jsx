import React, { useState } from "react";
import { Link } from "react-router-dom";

function Address() {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    pincode: "",
    state: "",
    city: "",
    house: "",
    road: ""
    
  });
  const checkoutItems = JSON.parse(localStorage.getItem("checkoutItems")) || [];

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

const handleFinalBuy = async () => {

  const checkoutItems = JSON.parse(localStorage.getItem("checkoutItems")) || [];

  console.log("Sending items:", checkoutItems); // DEBUG

  await fetch("http://localhost:5000/add-notification", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      customerName: form.name,
      phone: form.phone,
      state: form.state,
      city: form.city,
      house: form.house,
      road: form.road,
      items: checkoutItems
    })
  });

  alert("Purchase ordered successfully!");
};
  return (
 

    <div style={{ padding: "40px" }}>
      <h2>Address Details</h2>

      <input name="name" placeholder="Full Name" onChange={handleChange} />
      <input name="phone" placeholder="Phone Number" onChange={handleChange} />
      <input name="pincode" placeholder="Pincode" onChange={handleChange} />
      <input name="state" placeholder="State" onChange={handleChange} />
      <input name="city" placeholder="City" onChange={handleChange} />
      <input name="house" placeholder="House No / Building" onChange={handleChange} />
      <input name="road" placeholder="Road / Area" onChange={handleChange} />

      <button onClick={handleFinalBuy} style={{
        marginTop: "20px",
        padding: "12px",
        background: "#ff6f00",
        color: "white",
        border: "none",
        borderRadius: "8px"
      }}>
        Buy Now
      </button>
    </div>


  );
}

export default Address;