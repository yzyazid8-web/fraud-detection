import React, { useState, useEffect, forwardRef, useImperativeHandle } from "react";
import axios from "axios";

const API_URL = "http://localhost:8000";

const RISK = {
  FAIBLE: { color: "#16a34a", bg: "#f0fdf4", border: "#bbf7d0" },
  "MODÉRÉ": { color: "#b45309", bg: "#fffbeb", border: "#fde68a" },
  "ÉLEVÉ": { color: "#ea580c", bg: "#fff7ed", border: "#fed7aa" },
  CRITIQUE: { color: "#dc2626", bg: "#fef2f2", border: "#fecaca" },
};

const TransactionHistory = forwardRef(function TransactionHistory(props, ref) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/history?limit=20`);
      setHistory(res.data);
    } catch (err) {
      console.error("Erreur historique:", err);
    } finally {
      setLoading(false);
    }
  };

  useImperativeHandle(ref, () => ({ refresh: fetchHistory }));
  useEffect(() => { fetchHistory(); }, []);

  const clearHistory = async () => {
    await axios.delete(`${API_URL}/history`);
    setHistory([]);
  };

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h3 className="card-title" style={{ margin: 0 }}>Historique des transactions</h3>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={fetchHistory} className="btn">↻ Actualiser</button>
          <button onClick={clearHistory} className="btn btn-danger">Vider</button>
        </div>
      </div>

      {loading ? (
        <div className="empty">Chargement…</div>
      ) : history.length === 0 ? (
        <div className="empty">Aucune transaction analysée pour l'instant.</div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                {["Heure", "Montant", "Produit", "Probabilité", "Risque", "Décision"].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {history.map((row) => {
                const r = RISK[row.niveau_risque] || RISK.FAIBLE;
                return (
                  <tr key={row.id}>
                    <td>{new Date(row.timestamp).toLocaleTimeString("fr-FR")}</td>
                    <td>${row.transaction_amt.toFixed(2)}</td>
                    <td className="mono">{row.product_cd}</td>
                    <td>{(row.probabilite_fraude * 100).toFixed(1)}%</td>
                    <td>
                      <span className="badge" style={{ color: r.color, background: r.bg, borderColor: r.border }}>
                        {row.niveau_risque}
                      </span>
                    </td>
                    <td style={{ color: row.est_fraude ? "var(--red)" : "var(--green)", fontWeight: 600 }}>
                      {row.est_fraude ? "Bloquée" : "Autorisée"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
});

export default TransactionHistory;
