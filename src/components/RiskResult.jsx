import React from "react";

const RISK_COLORS = {
  FAIBLE:    { bg: "#a6e3a1", text: "#1e1e2e", emoji: "✅" },
  MODÉRÉ:   { bg: "#f9e2af", text: "#1e1e2e", emoji: "⚠️" },
  ÉLEVÉ:    { bg: "#fab387", text: "#1e1e2e", emoji: "🔶" },
  CRITIQUE:  { bg: "#f38ba8", text: "#1e1e2e", emoji: "🚨" },
};

const RiskResult = ({ result }) => {
  if (!result) return null;

  const risk    = RISK_COLORS[result.niveau_risque] || RISK_COLORS["FAIBLE"];
  const pct     = Math.round(result.probabilite_fraude * 100);
  const barColor = pct > 70 ? "#f38ba8" : pct > 40 ? "#fab387" : "#a6e3a1";

  return (
    <div style={styles.container}>
      {/* Header résultat */}
      <div style={{ ...styles.badge, background: risk.bg, color: risk.text }}>
        <span style={styles.emoji}>{risk.emoji}</span>
        <div>
          <div style={styles.badgeTitle}>Niveau de risque : {result.niveau_risque}</div>
          <div style={styles.badgeSub}>
            Transaction {result.est_fraude ? "⛔ BLOQUÉE" : "✅ AUTORISÉE"}
          </div>
        </div>
      </div>

      {/* Score de probabilité */}
      <div style={styles.scoreSection}>
        <div style={styles.scoreHeader}>
          <span style={styles.scoreLabel}>Probabilité de fraude</span>
          <span style={styles.scoreValue}>{pct}%</span>
        </div>
        <div style={styles.barBg}>
          <div style={{ ...styles.barFill, width: `${pct}%`, background: barColor }} />
        </div>
        <div style={styles.scoreFooter}>
          <span style={styles.hint}>Seuil de décision : {Math.round(result.seuil_utilise * 100)}%</span>
          <span style={styles.hint}>ID : {result.transaction_id.slice(0, 8)}...</span>
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    background: "#1e1e2e",
    borderRadius: "12px",
    padding: "24px",
    marginBottom: "24px",
  },
  badge: {
    display: "flex",
    alignItems: "center",
    gap: "16px",
    borderRadius: "10px",
    padding: "16px 20px",
    marginBottom: "20px",
  },
  emoji:      { fontSize: "32px" },
  badgeTitle: { fontWeight: "bold", fontSize: "16px" },
  badgeSub:   { fontSize: "13px", marginTop: "4px" },
  scoreSection: { },
  scoreHeader: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: "8px",
  },
  scoreLabel: { color: "#a6adc8", fontSize: "14px" },
  scoreValue: { color: "#cdd6f4", fontWeight: "bold", fontSize: "18px" },
  barBg: {
    background: "#313244",
    borderRadius: "8px",
    height: "12px",
    overflow: "hidden",
    marginBottom: "8px",
  },
  barFill: {
    height: "100%",
    borderRadius: "8px",
    transition: "width 0.5s ease",
  },
  scoreFooter: {
    display: "flex",
    justifyContent: "space-between",
  },
  hint: { color: "#6c7086", fontSize: "12px" },
};

export default RiskResult;