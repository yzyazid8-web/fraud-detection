import React from "react";

const ShapFeatures = ({ features }) => {
  if (!features || features.length === 0) return null;

  const maxImpact = Math.max(...features.map((f) => Math.abs(f.impact)));

  return (
    <div style={styles.container}>
      <h3 style={styles.title}>🧠 Explication de la décision (SHAP)</h3>
      <p style={styles.subtitle}>
        Les features qui ont le plus influencé cette prédiction :
      </p>

      {features.map((f, i) => {
        const pct     = Math.abs(f.impact) / maxImpact * 100;
        const positive = f.impact > 0;
        const color    = positive ? "#f38ba8" : "#a6e3a1";
        const label    = positive ? "↑ augmente le risque" : "↓ réduit le risque";

        return (
          <div key={i} style={styles.featureRow}>
            <div style={styles.featureHeader}>
              <span style={styles.featureName}>{f.feature}</span>
              <div style={styles.featureRight}>
                <span style={styles.featureVal}>
                  {f.valeur !== null && f.valeur !== undefined
                    ? Number(f.valeur).toFixed(2)
                    : "N/A"}
                </span>
                <span style={{ ...styles.featureLabel, color }}>
                  {label}
                </span>
              </div>
            </div>
            <div style={styles.barBg}>
              <div
                style={{
                  ...styles.barFill,
                  width: `${pct}%`,
                  background: color,
                  marginLeft: positive ? "50%" : `calc(50% - ${pct / 2}%)`,
                }}
              />
            </div>
            <div style={styles.impactVal}>
              Impact SHAP : {f.impact > 0 ? "+" : ""}{f.impact.toFixed(4)}
            </div>
          </div>
        );
      })}

      <div style={styles.legend}>
        <span style={styles.legendRed}>🔴 Rouge = pousse vers la fraude</span>
        <span style={styles.legendGreen}>🟢 Vert = réduit le risque</span>
      </div>
    </div>
  );
};

const styles = {
  container: {
    background: "#1e1e2e",
    borderRadius: "12px",
    padding: "24px",
  },
  title: {
    color: "#cdd6f4",
    fontSize: "16px",
    marginBottom: "6px",
  },
  subtitle: {
    color: "#a6adc8",
    fontSize: "13px",
    marginBottom: "20px",
  },
  featureRow: {
    marginBottom: "16px",
  },
  featureHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "6px",
  },
  featureName: {
    color: "#cdd6f4",
    fontWeight: "bold",
    fontSize: "14px",
  },
  featureRight: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  featureVal: {
    color: "#a6adc8",
    fontSize: "13px",
  },
  featureLabel: {
    fontSize: "12px",
    fontWeight: "500",
  },
  barBg: {
    background: "#313244",
    borderRadius: "8px",
    height: "8px",
    overflow: "hidden",
    position: "relative",
  },
  barFill: {
    height: "100%",
    borderRadius: "8px",
    position: "absolute",
    transition: "width 0.5s ease",
  },
  impactVal: {
    color: "#6c7086",
    fontSize: "11px",
    marginTop: "4px",
  },
  legend: {
    display: "flex",
    gap: "20px",
    marginTop: "20px",
    paddingTop: "16px",
    borderTop: "1px solid #313244",
  },
  legendRed:   { color: "#f38ba8", fontSize: "12px" },
  legendGreen: { color: "#a6e3a1", fontSize: "12px" },
};

export default ShapFeatures;