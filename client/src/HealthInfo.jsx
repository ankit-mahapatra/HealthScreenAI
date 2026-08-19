import React from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

const diseases = [
  {
    name: "Diabetes",
    description: "A condition where blood glucose levels become higher than normal.",
    symptoms: "Increased thirst, frequent urination, fatigue and blurred vision.",
  },
  {
    name: "Hypertension",
    description: "A condition where blood pressure remains consistently high.",
    symptoms: "Often has no obvious symptoms, but headaches or dizziness may occur.",
  },
  {
    name: "Asthma",
    description: "A condition that affects the airways and can make breathing difficult.",
    symptoms: "Wheezing, coughing, chest tightness and shortness of breath.",
  },
  {
    name: "Anemia",
    description: "A condition in which the blood does not carry enough oxygen to the body.",
    symptoms: "Fatigue, weakness, dizziness and pale skin.",
  },
];

const prevention = [
  "Maintain a balanced and nutritious diet.",
  "Exercise regularly and maintain a healthy weight.",
  "Get adequate and regular sleep.",
  "Drink enough water throughout the day.",
  "Avoid smoking and limit harmful substances.",
  "Get regular health checkups.",
];

const medicines = [
  {
    name: "Pain Relievers",
    description: "Medicines commonly used to manage certain types of pain and fever.",
  },
  {
    name: "Antibiotics",
    description:
      "Medicines used to treat certain bacterial infections and should be taken only when prescribed.",
  },
  {
    name: "Antihistamines",
    description: "Medicines commonly used for certain allergy symptoms.",
  },
  {
    name: "Blood Pressure Medicines",
    description: "Medicines prescribed to help manage high blood pressure.",
  },
];

export default function HealthInfo() {
  return (
    <div className="app-shell">
      <Navbar />

      <div className="health-info-page">
        <main className="health-info-container">
          <section className="health-info-hero">
            <span>HEALTH INFORMATION</span>
            <h1>Understand Your Health</h1>
            <p>
              Learn about common diseases, prevention methods and general medicine
              information.
            </p>
          </section>

          <section className="health-section" id="disease">
            <div className="section-heading">
              <span>01</span>
              <div>
                <h2>Diseases</h2>
                <p>General information about common health conditions.</p>
              </div>
            </div>

            <div className="health-card-grid">
              {diseases.map((disease) => (
                <div className="health-card" key={disease.name}>
                  <h3>{disease.name}</h3>
                  <p>{disease.description}</p>
                  <h4>Common Symptoms</h4>
                  <p>{disease.symptoms}</p>
                  <button className="learn-button">Learn More</button>
                </div>
              ))}
            </div>
          </section>

          <section className="health-section" id="prevention">
            <div className="section-heading">
              <span>02</span>
              <div>
                <h2>Prevention</h2>
                <p>Simple habits that can support a healthier lifestyle.</p>
              </div>
            </div>

            <div className="prevention-grid">
              {prevention.map((item, index) => (
                <div className="prevention-card" key={index}>
                  <div className="prevention-number">{String(index + 1).padStart(2, "0")}</div>
                  <p>{item}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="health-section" id="medicines">
            <div className="section-heading">
              <span>03</span>
              <div>
                <h2>Medicines</h2>
                <p>General educational information about medicine categories.</p>
              </div>
            </div>

            <div className="health-card-grid">
              {medicines.map((medicine) => (
                <div className="health-card" key={medicine.name}>
                  <h3>{medicine.name}</h3>
                  <p>{medicine.description}</p>
                  <div className="medicine-warning">
                    Consult a qualified healthcare professional before taking medicines.
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="health-warning">
            <h3>Important Health Disclaimer</h3>
            <p>
              The information provided on HealthScreenAI is for general educational
              purposes only. It should not be considered a diagnosis, prescription or
              replacement for professional medical advice.
            </p>
          </section>
        </main>
      </div>

      <Footer />
    </div>
  );
}
