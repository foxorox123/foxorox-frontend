// src/components/Footer.js
import React from "react";
import { Link } from "react-router-dom";
import exanteLogo from "./exante.png"; // upewnij się, że plik istnieje w tym katalogu

function Footer() {
  return (
    <footer
      className="footer"
      style={{
        padding: "20px",
        backgroundColor: "#111",
        color: "#f0f0f0",
        fontSize: "16px",
        textAlign: "center",
      }}
    >
      <nav
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "16px",
          marginBottom: "16px",
        }}
      >
        <Link to="/about" style={{ color: "#f0f0f0", textDecoration: "none" }}>About</Link>
        <Link to="/faq" style={{ color: "#f0f0f0", textDecoration: "none" }}>FAQ</Link>
        <Link to="/privacy" style={{ color: "#f0f0f0", textDecoration: "none" }}>Privacy</Link>
        <a href="/forecast-performance" style={{ color: "#f0f0f0", textDecoration: "none" }}>Forecast Performance</a>
        <Link to="/terms" style={{ color: "#f0f0f0", textDecoration: "none" }}>Terms</Link>
        <Link to="/contact" style={{ color: "#f0f0f0", textDecoration: "none" }}>Contact</Link>
        <a
          href="/blog/index.html"
          style={{ color: "#f58220", textDecoration: "none", fontWeight: "bold" }}
        >
          Blog
        </a>
      </nav>

      <p style={{fontSize:"0.9rem"}}>Foxorox is operated by Aerga Sp. z o.o. · Mieruniszki 44, 16-424 Filipów, Poland · KRS 0000432044 · NIP 8442350830 · REGON 200721130 · <a href="mailto:foxorox.support@gmail.com" style={{color:"inherit"}}>foxorox.support@gmail.com</a></p>
      <p style={{fontSize:"0.85rem"}}>General mathematical and statistical market research. No personalized investment advice or guaranteed outcomes.</p>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: "10px",
          flexWrap: "wrap",
        }}
      >
        <img
          src={exanteLogo}
          alt="Exante Logo"
          style={{ width: "134px", height: "37px" }}
        />
        <a
          href="https://exante.eu/p/39551/"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: "#f58220", textDecoration: "none", fontWeight: "bold" }}
        >
          Partnership with Exante Broker
        </a>
      </div>
    </footer>
  );
}

export default Footer;
