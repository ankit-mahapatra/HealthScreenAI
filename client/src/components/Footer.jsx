import React from "react";
import { useNavigate } from "react-router-dom";

export default function Footer() {
  const navigate = useNavigate();

  return (
    <footer className="health-footer">
      <div className="footer-container">
        <div className="footer-brand">
          <h2>HealthScreenAI</h2>
          <p>
            A voice-based health screening assistant designed to make
            preliminary health screening simple and accessible.
          </p>
          <span className="footer-disclaimer">
            For informational purposes only. Not a substitute for
            professional medical advice.
          </span>
        </div>

        <div className="footer-column">
          <h3>Quick Links</h3>
          <button onClick={() => navigate("/")}>Screening Call</button>
          <button onClick={() => navigate("/health-info#disease")}>
            Disease
          </button>
          <button onClick={() => navigate("/health-info#prevention")}>
            Prevention
          </button>
          <button onClick={() => navigate("/health-info#medicines")}>
            Medicines
          </button>
        </div>

        <div className="footer-column">
          <h3>Contact</h3>
          <p>support@healthscreenai.com</p>
          <p>+91 00000 00000</p>
          <p>India</p>
        </div>

        <div className="footer-column">
          <h3>User Reviews</h3>
          <div className="review">
            <div className="stars">★★★★★</div>
            <p>"Simple and easy-to-use health screening experience."</p>
          </div>
          <div className="review">
            <div className="stars">★★★★★</div>
            <p>"The voice screening and transcript are very helpful."</p>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© 2026 HealthScreenAI. All rights reserved.</span>
        <span>Built for accessible preliminary screening</span>
      </div>
    </footer>
  );
}