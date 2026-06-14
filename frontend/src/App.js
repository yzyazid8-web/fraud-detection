import React, { useState, useRef } from "react";
import axios from "axios";
import TransactionForm from "./components/TransactionForm";
import RiskResult from "./components/RiskResult";
import ShapFeatures from "./components/ShapFeatures";
import TransactionHistory from "./components/TransactionHistory";
import BatchUpload from "./components/BatchUpload";

const API_URL = "http://localhost:8000";

const TABS = [
  { id: "analyser", label: "Analyser" },
  { id: "batch", label: "Batch CSV" },
  { id: "historique", label: "Historique" },
];

function App() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("analyser");
  const historyRef = useRef(null);

  const handleSubmit = async (payload) => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await axios.post(`${API_URL}/predict`, payload);
      setResult(res.data);
      historyRef.current?.refresh();
    } catch (err) {
      setError(err.response?.data?.detail || "Erreur de connexion à l'API");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span className="brand-logo"></span>
            <div>
              <div className="brand-name">FraudGuard</div>
              <div className="brand-sub">Détection de fraude — IEEE-CIS</div>
            </div>
          </div>
          <span className="pill">XGBoost · ROC-AUC 0.90</span>
        </div>
      </header>

      <div className="container">
        <nav className="tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`tab ${tab === t.id ? "active" : ""}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {tab === "analyser" && (
          <>
            <div className="note">
              <strong>Démo rapide.</strong> Le modèle s'appuie surtout sur ~350 features
              anonymisées (V/C/D) non saisissables ici. Pour des scores réels et complets,
              utilise l'onglet <strong>Batch CSV</strong>.
            </div>

            <TransactionForm onSubmit={handleSubmit} loading={loading} />

            {error && <div className="alert-error"> {error}</div>}

            {result && (
              <>
                <RiskResult result={result} />
                <ShapFeatures features={result.top_features} />
              </>
            )}

            {!result && !loading && !error && (
              <div className="empty">
                Remplis le formulaire et lance l'analyse pour obtenir un score
                et son explication SHAP.
              </div>
            )}
          </>
        )}

        {tab === "batch" && <BatchUpload />}

        {tab === "historique" && <TransactionHistory ref={historyRef} />}
      </div>
    </div>
  );
}

export default App;
