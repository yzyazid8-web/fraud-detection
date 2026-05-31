import React, { useState, useEffect, forwardRef, useImperativeHandle } from "react";
import axios from "axios";

const API_URL = "http://localhost:8000";

const RISK_COLORS = {
  "FAIBLE":   "#a6e3a1",
  "MODERE":   "#f9e2af",
  "ELEVE":    "#fab387",
  "CRITIQUE": "#f38ba8",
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

  useImperativeHandle(ref, () => ({
    refresh: fetchHistory
  }));

  useEffect(() => {
    fetchHistory();
  }, []);

  const clearHistory = async () => {
    await axios.delete(`${API_URL}/history`);
    setHistory([]);
  };

  if (history.length === 0 && !loading) return null;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>📋 Historique des transactions</h3>
        <div style={styles.actions}>
          <button onClick={fetchHistory} style={styles.btnRefresh}>
            🔄 Actualiser
          </button>
          <button onClick={clearHistory} style={styles.btnClear}>
            🗑️ Vider
          </button>
        </div>
      </div>

      {loading ? (
        <p style={styles.loading}>Chargement...</p>
      ) : (
        <div style={styles.tableWrapper}>
          <table style={styles.table}>
            <thead>
              <tr>
                {["Heure", "Montant", "Produit", "Probabilité", "Risque", "Décision"].map(h => (
                  <th key={h} style={styles.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {history.map((row) => (
                <tr key={row.id} style={styles.tr}>
                  <td style={styles.td}>
                    {new Date(row.timestamp).toLocaleTimeString("fr-FR")}
                  </td>
                  <td style={styles.td}>${row.transaction_amt.toFixed(2)}</td>
                  <td style={styles.td}>{row.product_cd}</td>
                  <td style={styles.td}>
                    {(row.probabilite_fraude * 100).toFixed(1)}%
                  </td>
                  <td style={styles.td}>
                    <span style={{
                      padding: "2px 8px",
                      borderRadius: "20px",
                      fontSize: "11px",
                      fontWeight: "500",
                      background: "#313244",
                      color: RISK_COLORS[row.niveau_risque] || "#a6adc8",
                    }}>
                      {row.niveau_risque}
                    </span>
                  </td>
                  <td style={styles.td}>
                    <span style={{
                      color: row.est_fraude ? "#f38ba8" : "#a6e3a1",
                      fontWeight: "bold",
                      fontSize: "13px",
                    }}>
                      {row.est_fraude ? "⛔ BLOQUÉE" : "✅ AUTORISÉE"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
});

const styles = {
  container: {
    background: "#1e1e2e",
    borderRadius: "12px",
    padding: "24px",
    marginTop: "24px",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px",
  },
  title: { color: "#cdd6f4", fontSize: "16px", margin: 0 },
  actions: { display: "flex", gap: "8px" },
  btnRefresh: {
    background: "#313244",
    border: "none",
    borderRadius: "8px",
    padding: "6px 12px",
    color: "#cdd6f4",
    fontSize: "12px",
    cursor: "pointer",
  },
  btnClear: {
    background: "#f38ba820",
    border: "1px solid #f38ba8",
    borderRadius: "8px",
    padding: "6px 12px",
    color: "#f38ba8",
    fontSize: "12px",
    cursor: "pointer",
  },
  loading: { color: "#6c7086", fontSize: "13px" },
  tableWrapper: { overflowX: "auto" },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "13px",
  },
  th: {
    color: "#a6adc8",
    padding: "8px 12px",
    textAlign: "left",
    borderBottom: "1px solid #313244",
    fontWeight: "500",
  },
  tr: { borderBottom: "1px solid #313244" },
  td: { color: "#cdd6f4", padding: "10px 12px" },
};

export default TransactionHistory;