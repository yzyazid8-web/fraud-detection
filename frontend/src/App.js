import React, { useState, useRef } from "react";
import axios from "axios";
import TransactionForm from "./components/TransactionForm";
import RiskResult from "./components/RiskResult";
import ShapFeatures from "./components/ShapFeatures";
import TransactionHistory from "./components/TransactionHistory";
import BatchUpload from "./components/BatchUpload";

const API_URL = "http://localhost:8000";

function App() {
  const [result,  setResult]  = useState(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);
  const historyRef = useRef(null);

  const handleSubmit = async (payload) => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await axios.post(`${API_URL}/predict`, payload);
      setResult(response.data);
      if (historyRef.current) {
        historyRef.current.refresh();
      }
    } catch (err) {
      setError(
        err.response?.data?.detail || "Erreur de connexion à l'API"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.app}>
      <div style={styles.header}>
        <h1 style={styles.headerTitle}>🛡️ Fraud Detection System</h1>
        <p style={styles.headerSub}>
          Détection de fraude en temps réel — IEEE-CIS Dataset
        </p>
        <div style={styles.badges}>
          <span style={styles.badge}>XGBoost</span>
          <span style={styles.badge}>AUC-PR 0.52</span>
          <span style={styles.badge}>SHAP Explainability</span>
          <span style={styles.badge}>350 features</span>
        </div>
      </div>

      <div style={styles.content}>
        <TransactionForm onSubmit={handleSubmit} loading={loading} />

        {error && (
          <div style={styles.error}>⚠️ {error}</div>
        )}

        {result && (
          <>
            <RiskResult result={result} />
            <ShapFeatures features={result.top_features} />
          </>
        )}

        {!result && !loading && !error && (
          <div style={styles.placeholder}>
            <p style={styles.placeholderText}>
              Remplis le formulaire et clique sur "Analyser" pour obtenir
              une prédiction avec explication SHAP.
            </p>
          </div>
        )}

        <TransactionHistory ref={historyRef} />
        <BatchUpload />
      </div>
    </div>
  );
}

const styles = {
  app: {
    minHeight: "100vh",
    background: "#181825",
    fontFamily: "'Segoe UI', sans-serif",
  },
  header: {
    background: "#1e1e2e",
    borderBottom: "1px solid #313244",
    padding: "24px 32px",
    marginBottom: "32px",
  },
  headerTitle: { color: "#cdd6f4", fontSize: "24px", margin: "0 0 6px" },
  headerSub:   { color: "#a6adc8", fontSize: "14px", margin: "0 0 12px" },
  badges:      { display: "flex", gap: "8px" },
  badge: {
    background: "#313244",
    color: "#cba6f7",
    padding: "3px 10px",
    borderRadius: "20px",
    fontSize: "12px",
  },
  content: {
    maxWidth: "800px",
    margin: "0 auto",
    padding: "0 24px 48px",
  },
  error: {
    background: "#f38ba820",
    border: "1px solid #f38ba8",
    borderRadius: "8px",
    padding: "12px 16px",
    color: "#f38ba8",
    marginBottom: "16px",
    fontSize: "14px",
  },
  placeholder: {
    background: "#1e1e2e",
    borderRadius: "12px",
    padding: "48px 24px",
    textAlign: "center",
  },
  placeholderText: {
    color: "#6c7086",
    fontSize: "14px",
    lineHeight: "1.6",
  },
};

export default App;