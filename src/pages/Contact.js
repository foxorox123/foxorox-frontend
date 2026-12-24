import React from "react";

export default function Contact() {
  return (
    <div className="main-container">
      <img src="/logo-foxorox.png" alt="Foxorox Logo" className="logo" />
      <h1 className="highlight">Contact Us</h1>
      <p className="subtitle"><strong>Foxorox is operated by Aerga Sp. z o.o.</strong><br />Mieruniszki 44, 16-424 Filipów, Poland<br />KRS: 0000432044 · NIP: 8442350830 · REGON: 200721130</p>
      <p className="subtitle">
        Got questions? Email us at <a href="mailto:support.foxorox@gmail.com" style={{ color: '#f58220' }}>support.foxorox@gmail.com</a><br />
        Support is available Mon–Fri, 9AM–5PM (CET).
      </p>
    </div>
  );
}