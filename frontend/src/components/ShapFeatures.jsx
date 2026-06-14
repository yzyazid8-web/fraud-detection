import React from "react";

const ShapFeatures = ({ features }) => {
  if (!features || features.length === 0) return null;

  const maxImpact = Math.max(...features.map((f) => Math.abs(f.impact)));

  return (
    <div className="card">
      <h3 className="card-title">Explication de la décision (SHAP)</h3>
      <p className="card-sub">Les features qui ont le plus influencé cette prédiction :</p>

      {features.map((f, i) => {
        const pct = (Math.abs(f.impact) / maxImpact) * 100;
        const positive = f.impact > 0;
        const color = positive ? "var(--red)" : "var(--green)";
        const tag = positive ? "↑ augmente le risque" : "↓ réduit le risque";

        return (
          <div key={i} className="shap-row">
            <div className="shap-head">
              <span className="shap-name mono">{f.feature}</span>
              <div className="shap-right">
                <span className="shap-val">
                  {f.valeur !== null && f.valeur !== undefined ? Number(f.valeur).toFixed(2) : "N/A"}
                </span>
                <span className="shap-tag" style={{ color }}>{tag}</span>
              </div>
            </div>
            <div className="shap-track">
              <div
                className="shap-fill"
                style={{
                  width: `${pct / 2}%`,
                  background: color,
                  left: positive ? "50%" : `calc(50% - ${pct / 2}%)`,
                }}
              />
            </div>
            <div className="shap-impact">
              Impact SHAP : {f.impact > 0 ? "+" : ""}{f.impact.toFixed(4)}
            </div>
          </div>
        );
      })}

      <div className="legend">
        <span>Rouge - pousse vers la fraude</span>
        <span>Vert - réduit le risque</span>
      </div>
    </div>
  );
};

export default ShapFeatures;
