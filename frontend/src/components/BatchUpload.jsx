import React, { useState } from "react";
import axios from "axios";

const API_URL = "http://localhost:8000";

const BatchUpload = () => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
    setResult(null);
    setError(null);
  };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await axios.post(`${API_URL}/predict/batch`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "predictions.csv");
      document.body.appendChild(link);
      link.click();
      link.remove();
      setResult("Analyse terminée - fichier predictions.csv téléchargé.");
    } catch (err) {
      setError("Erreur lors de l'analyse batch - vérifie le format du CSV.");
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = () => {
    const template =
      "TransactionDT,TransactionAmt,ProductCD,card1,card2,card5,card6,addr1,dist1,P_emaildomain,R_emaildomain,C1,C13,C14,D1,D2\n" +
      "86400,150.0,W,9500,111,226,debit,315,19,gmail.com,,1,1,1,0,0\n" +
      "25200,500.0,C,1234,555,226,credit,204,,protonmail.com,hotmail.com,2,5,3,10,10\n" +
      "43200,75.0,H,5678,333,137,debit,330,5,yahoo.fr,,1,2,2,0,\n";
    const url = window.URL.createObjectURL(new Blob([template], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "template_batch.csv");
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <h3 className="card-title" style={{ margin: 0 }}>Analyse batch — CSV</h3>
        <button onClick={downloadTemplate} className="btn">⬇ Template</button>
      </div>
      <p className="card-sub">Le chemin opérationnel : chaque ligne passe par la feature engineering complète.</p>

      <div className="note">
         <strong>Scores identiques au modèle offline.</strong> Plus ton CSV contient de colonnes
        IEEE-CIS (card, email, C/D…), plus les prédictions sont fidèles.
      </div>

      <input type="file" accept=".csv" onChange={handleFileChange} style={{ display: "none" }} id="batch-file" />
      <label htmlFor="batch-file" className="dropzone">
        {file ? ` ${file.name}` : "Choisir un fichier CSV (ou glisser-déposer)"}
      </label>

      {file && (
        <p className="hint" style={{ marginTop: 10 }}>
          Sélectionné : <strong style={{ color: "var(--text)" }}>{file.name}</strong> ({(file.size / 1024).toFixed(1)} KB)
        </p>
      )}

      {error && <div className="alert-error" style={{ marginTop: 12 }}>{error}</div>}
      {result && <div className="alert-ok" style={{ marginTop: 12 }}>{result}</div>}

      <button onClick={handleUpload} disabled={!file || loading} className="btn btn-primary btn-block" style={{ marginTop: 16 }}>
        {loading ? "Analyse en cours…" : "Lancer l'analyse batch"}
      </button>
    </div>
  );
};

export default BatchUpload;
