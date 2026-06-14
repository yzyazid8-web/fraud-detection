import React from "react";

const RISK = {
  FAIBLE: { color: "#16a34a", bg: "#f0fdf4", border: "#bbf7d0", emoji: "✅" },
  "MODÉRÉ": { color: "#b45309", bg: "#fffbeb", border: "#fde68a", emoji: "⚠️" },
  "ÉLEVÉ": { color: "#ea580c", bg: "#fff7ed", border: "#fed7aa", emoji: "🔶" },
  CRITIQUE: { color: "#dc2626", bg: "#fef2f2", border: "#fecaca", emoji: "🚨" },
};

const RiskResult = ({ result }) => {
  if (!result) return null;

  const r = RISK[result.niveau_risque] || RISK.FAIBLE;
  const pct = Math.round(result.probabilite_fraude * 100);
  const barColor = pct > 70 ? "#dc2626" : pct > 40 ? "#ea580c" : "#16a34a";

  return (
    <div className="card">
      <div className="banner" style={{ background: r.bg, borderColor: r.border, color: r.color }}>
        <span className="banner-emoji">{r.emoji}</span>
        <div>
          <div className="banner-title">Niveau de risque : {result.niveau_risque}</div>
          <div className="banner-sub">
            Transaction {result.est_fraude ? "BLOQUÉE" : "AUTORISÉE"}
          </div>
        </div>
      </div>

      <div className="bar-head">
        <span className="bar-label">Probabilité de fraude</span>
        <span className="bar-value" style={{ color: barColor }}>{pct}%</span>
      </div>
      <div className="bar-track">
        <div className="bar-fill" style={{ width: `${pct}%`, background: barColor }} />
      </div>
      <div className="bar-foot">
        <span className="hint">Seuil de décision : {Math.round(result.seuil_utilise * 100)}%</span>
        <span className="hint mono">ID : {result.transaction_id.slice(0, 8)}…</span>
      </div>
    </div>
  );
};

export default RiskResult;
