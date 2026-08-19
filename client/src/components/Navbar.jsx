import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

const LINKS = [
  { label: "Screening Call", path: "/" },
  { label: "Disease", path: "/health-info#disease" },
  { label: "Prevention", path: "/health-info#prevention" },
  { label: "Medicines", path: "/health-info#medicines" },
];

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const go = (path) => {
    setMenuOpen(false);
    navigate(path);
  };

  const isActive = (path) => {
    const base = path.split("#")[0];
    return location.pathname === base;
  };

  return (
    <nav className="health-navbar">
      <div className="health-logo" onClick={() => go("/")}>
        HealthScreenAI
      </div>

      <div className="navbar-links">
        {LINKS.map((link) => (
          <button
            key={link.path}
            className={`navbar-link ${isActive(link.path) ? "active" : ""}`}
            onClick={() => go(link.path)}
          >
            {link.label}
          </button>
        ))}
      </div>

      <button
        className="menu-button"
        onClick={() => setMenuOpen((open) => !open)}
        aria-label="Open menu"
      >
        <span></span>
        <span></span>
        <span></span>
      </button>

      <div className={`navbar-mobile-menu ${menuOpen ? "open" : ""}`}>
        {LINKS.map((link) => (
          <button
            key={link.path}
            className={`navbar-link ${isActive(link.path) ? "active" : ""}`}
            onClick={() => go(link.path)}
          >
            {link.label}
          </button>
        ))}
      </div>
    </nav>
  );
}