import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import "./theme.css";
import "./App.css";
import "./HealthInfo.css";

import App from "./App.jsx";
import HealthInfo from "./HealthInfo.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/health-info" element={<HealthInfo />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);