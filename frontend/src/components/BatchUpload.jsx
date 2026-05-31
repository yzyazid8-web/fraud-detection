import React, { useState } from "react";
import axios from "axios";

const API_URL = "http://localhost:8000";

const BatchUpload = () => {
  const [file,     setFile]     = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [result,   setResult]   = useState(null);
  const [error,    setError]    = useState(null);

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

      const response = await axios.post(`${API_URL}/predict/batch`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        responseType: "blob",
      });

      // Télécharger le CSV résultat
      const url      = window.URL.createObjectURL(new Blob([response.data]));
      const link     = document.createElement("a");
      link.href      = url;
      link.setAttribute("download", "predictions.csv");
      document.body.appendChild(link);
      link.click();
      link.remove();

      setResult("✅ Analyse terminée — fichier téléchargé !");
    } catch (err) {
      setError("Erreur lors de l'analyse batch — vérifiez le format du CSV.");
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = () => {
    const template = "TransactionAmt,ProductCD,card1,card2,C1,C13,TransactionDT\n" +
      "150.0,W,9500,111,1,1,86400\n" +
      "500.0,C,1234,222,2,5,25200\n" +
      "75.0,H,5678,333,1,2,43200\n";
    const blob = new Blob([template], { type: "text/csv" });
    const url  = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href  = url;
    link.setAttribute("download", "template_batch.csv");
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>📂 Analyse batch — CSV</h3>
        <button onClick={downloadTemplate} style={styles.btnTemplate}>
          ⬇️ Télécharger le template
        </button>
      </div>

      <p style={styles.subtitle}>
        Uploadez un fichier CSV de transactions pour obtenir les scores de fraude en masse.
      </p>

      <div style={styles.uploadZone}>
        <input
          type="file"
          accept=".csv"
          onChange={handleFileChange}
          style={styles.fileInput}
          id="batch-file"
        />
        <label htmlFor="batch-file" style={styles.fileLabel}>
          {file ? `📄 ${file.name}` : "📁 Choisir un fichier CSV"}
        </label>
      </div>

      {file && (
        <div style={styles.fileInfo}>
          Fichier sélectionné : <strong style={{ color: "#cdd6f4" }}>{file.name}</strong>
          {" "}({(file.size / 1024).toFixed(1)} KB)
        </div>
      )}

      {error && <div style={styles.error}>⚠️ {error}</div>}
      {result && <div style={styles.success}>{result}</div>}

      <button
        onClick={handleUpload}
        disabled={!file || loading}
        style={!file || loading ? styles.btnDisabled : styles.btn}
      >
        {loading ? "Analyse en cours..." : "🚀 Lancer l'analyse batch"}
      </button>
    </div>
  );
};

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
    marginBottom: "8px",
  },
  title: { color: "#cdd6f4", fontSize: "16px", margin: 0 },
  subtitle: { color: "#a6adc8", fontSize: "13px", marginBottom: "16px" },
  btnTemplate: {
    background: "#313244",
    border: "none",
    borderRadius: "8px",
    padding: "6px 12px",
    color: "#cba6f7",
    fontSize: "12px",
    cursor: "pointer",
  },
  uploadZone: { marginBottom: "12px" },
  fileInput: { display: "none" },
  fileLabel: {
    display: "block",
    background: "#313244",
    border: "2px dashed #45475a",
    borderRadius: "8px",
    padding: "20px",
    textAlign: "center",
    color: "#a6adc8",
    fontSize: "14px",
    cursor: "pointer",
  },
  fileInfo: { color: "#6c7086", fontSize: "12px", marginBottom: "12px" },
  error: {
    background: "#f38ba820",
    border: "1px solid #f38ba8",
    borderRadius: "8px",
    padding: "10px 14px",
    color: "#f38ba8",
    fontSize: "13px",
    marginBottom: "12px",
  },
  success: {
    background: "#a6e3a120",
    border: "1px solid #a6e3a1",
    borderRadius: "8px",
    padding: "10px 14px",
    color: "#a6e3a1",
    fontSize: "13px",
    marginBottom: "12px",
  },
  btn: {
    width: "100%",
    padding: "12px",
    background: "#cba6f7",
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

export default BatchUpload;