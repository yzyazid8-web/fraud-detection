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

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {};
    Object.entries(form).forEach(([key, val]) => {
      if (val !== "") payload[key] = isNaN(val) ? val : parseFloat(val);
    });
    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} className="card">
      <h2 className="card-title">Analyser une transaction</h2>
      <p className="card-sub">Saisis les caractéristiques principales de la transaction.</p>

      <div className="form-grid">
        <div className="field">
          <label className="label">Montant ($) *</label>
          <input className="input" type="number" name="TransactionAmt"
            value={form.TransactionAmt} onChange={handleChange} placeholder="ex : 150.00" required />
        </div>

        <div className="field">
          <label className="label">Type de produit *</label>
          <select className="select" name="ProductCD" value={form.ProductCD} onChange={handleChange}>
            <option value="W">W — Standard</option>
            <option value="R">R — Premium</option>
            <option value="H">H — Service</option>
            <option value="S">S — Abonnement</option>
            <option value="C">C — Cash (risque élevé)</option>
          </select>
        </div>

        <div className="field">
          <label className="label">Card1</label>
          <input className="input" type="number" name="card1" value={form.card1} onChange={handleChange} placeholder="ex : 9500" />
        </div>

        <div className="field">
          <label className="label">Card2</label>
          <input className="input" type="number" name="card2" value={form.card2} onChange={handleChange} placeholder="ex : 111" />
        </div>

        <div className="field">
          <label className="label">C1 (compteur)</label>
          <input className="input" type="number" name="C1" value={form.C1} onChange={handleChange} placeholder="ex : 1" />
        </div>

        <div className="field">
          <label className="label">C13 (historique)</label>
          <input className="input" type="number" name="C13" value={form.C13} onChange={handleChange} placeholder="ex : 1" />
        </div>

        <div className="field">
          <label className="label">Heure (TransactionDT)</label>
          <select className="select" name="TransactionDT" value={form.TransactionDT} onChange={handleChange}>
            <option value="3600">1h du matin</option>
            <option value="25200">7h — pic de fraude</option>
            <option value="43200">12h — midi</option>
            <option value="64800">18h — soir</option>
            <option value="86400">Minuit</option>
          </select>
        </div>
      </div>

      <div className="field" style={{ marginBottom: 20 }}>
        <label className="label">
          Seuil de décision : <strong>{(parseFloat(form.seuil) * 100).toFixed(0)}%</strong>
        </label>
        <input className="range" type="range" name="seuil" min="0.1" max="0.99" step="0.01"
          value={form.seuil} onChange={handleChange} />
        <div className="bar-foot">
          <span className="hint" style={{ color: "var(--green)" }}>10% — détecter max</span>
          <span className="hint" style={{ color: "var(--red)" }}>99% — très strict</span>
        </div>
      </div>

      <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
        {loading ? "Analyse en cours…" : "Analyser la transaction"}
      </button>
    </form>
  );
};

export default TransactionForm;
