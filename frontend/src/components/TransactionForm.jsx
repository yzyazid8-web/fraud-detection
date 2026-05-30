import React, { useState } from "react";

const TransactionForm = ({ onSubmit, loading }) => {
  const [form, setForm] = useState({
    TransactionAmt: "",
    ProductCD: "W",
    card1: "",
    card2: "",
    C1: "",
    C13: "",
    C14: "",
    TransactionDT: "86400",
    seuil: "0.69",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {};
    Object.entries(form).forEach(([key, val]) => {
      if (val !== "") payload[key] = isNaN(val) ? val : parseFloat(val);
    });
    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} style={styles.form}>
      <h2 style={styles.title}>🔍 Analyser une transaction</h2>

      <div style={styles.grid}>
        <div style={styles.field}>
          <label style={styles.label}>Montant ($) *</label>
          <input
            style={styles.input}
            type="number"
            name="TransactionAmt"
            value={form.TransactionAmt}
            onChange={handleChange}
            placeholder="ex: 150.00"
            required
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Type de produit *</label>
          <select
            style={styles.input}
            name="ProductCD"
            value={form.ProductCD}
            onChange={handleChange}
          >
            <option value="W">W — Standard</option>
            <option value="R">R — Premium</option>
            <option value="H">H — Service</option>
            <option value="S">S — Abonnement</option>
            <option value="C">C — Cash (risque élevé)</option>
          </select>
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Card1</label>
          <input
            style={styles.input}
            type="number"
            name="card1"
            value={form.card1}
            onChange={handleChange}
            placeholder="ex: 9500"
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Card2</label>
          <input
            style={styles.input}
            type="number"
            name="card2"
            value={form.card2}
            onChange={handleChange}
            placeholder="ex: 111"
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>C1 (compteur)</label>
          <input
            style={styles.input}
            type="number"
            name="C1"
            value={form.C1}
            onChange={handleChange}
            placeholder="ex: 1"
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>C13 (historique)</label>
          <input
            style={styles.input}
            type="number"
            name="C13"
            value={form.C13}
            onChange={handleChange}
            placeholder="ex: 1"
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Heure (TransactionDT)</label>
          <select
            style={styles.input}
            name="TransactionDT"
            value={form.TransactionDT}
            onChange={handleChange}
          >
            <option value="3600">1h du matin</option>
            <option value="25200">7h — pic de fraude</option>
            <option value="43200">12h — midi</option>
            <option value="64800">18h — soir</option>
            <option value="86400">Minuit</option>
          </select>
        </div>
      </div>

      {/* Slider seuil — en dehors de la grille pour prendre toute la largeur */}
      <div style={{ ...styles.field, marginBottom: "20px" }}>
        <label style={styles.label}>
          Seuil de décision : {(parseFloat(form.seuil) * 100).toFixed(0)}%
        </label>
        <input
          style={{ ...styles.input, padding: "4px 12px" }}
          type="range"
          name="seuil"
          min="0.1"
          max="0.99"
          step="0.01"
          value={form.seuil}
          onChange={handleChange}
        />
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "#a6e3a1", fontSize: "11px" }}>
            10% — Détecter max
          </span>
          <span style={{ color: "#f38ba8", fontSize: "11px" }}>
            99% — Très strict
          </span>
        </div>
      </div>

      <button
        type="submit"
        style={loading ? styles.btnDisabled : styles.btn}
        disabled={loading}
      >
        {loading ? "Analyse en cours..." : "🚨 Analyser la transaction"}
      </button>
    </form>
  );
};

const styles = {
  form: {
    background: "#1e1e2e",
    borderRadius: "12px",
    padding: "24px",
    marginBottom: "24px",
  },
  title: {
    color: "#cdd6f4",
    marginBottom: "20px",
    fontSize: "18px",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "16px",
    marginBottom: "20px",
  },
  field: { display: "flex", flexDirection: "column", gap: "6px" },
  label: { color: "#a6adc8", fontSize: "13px" },
  input: {
    background: "#313244",
    border: "1px solid #45475a",
    borderRadius: "8px",
    padding: "8px 12px",
    color: "#cdd6f4",
    fontSize: "14px",
  },
  btn: {
    width: "100%",
    padding: "12px",
    background: "#f38ba8",
    border: "none",
    borderRadius: "8px",
    color: "#1e1e2e",
    fontWeight: "bold",
    fontSize: "15px",
    cursor: "pointer",
  },
  btnDisabled: {
    width: "100%",
    padding: "12px",
    background: "#45475a",
    border: "none",
    borderRadius: "8px",
    color: "#6c7086",
    fontWeight: "bold",
    fontSize: "15px",
    cursor: "not-allowed",
  },
};

export default TransactionForm;