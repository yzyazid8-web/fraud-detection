from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import io
import csv
import joblib
import numpy as np
import pandas as pd
import shap
import uuid
import sqlite3
from datetime import datetime
from pathlib import Path

from schemas import TransactionInput, PredictionOutput

# Chargement du modèle
MODEL_PATH = Path("../models")
model        = joblib.load(MODEL_PATH / "xgb_fraud_model.joblib")
feature_cols = joblib.load(MODEL_PATH / "feature_cols.joblib")
threshold    = joblib.load(MODEL_PATH / "best_threshold.joblib")
explainer    = shap.TreeExplainer(model)

# Base de données SQLite
DB_PATH = Path("../data/history.db")

def init_db():
    """Crée la table historique si elle n'existe pas."""
    conn = sqlite3.connect(DB_PATH)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS predictions (
            id TEXT PRIMARY KEY,
            timestamp TEXT,
            transaction_amt REAL,
            product_cd TEXT,
            probabilite_fraude REAL,
            est_fraude INTEGER,
            niveau_risque TEXT,
            seuil_utilise REAL
        )
    """)
    conn.commit()
    conn.close()

def save_prediction(pred: PredictionOutput, transaction: TransactionInput):
    """Sauvegarde une prédiction dans SQLite."""
    conn = sqlite3.connect(DB_PATH)
    conn.execute("""
        INSERT INTO predictions VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        pred.transaction_id,
        datetime.now().isoformat(),
        transaction.TransactionAmt,
        transaction.ProductCD,
        pred.probabilite_fraude,
        int(pred.est_fraude),
        pred.niveau_risque,
        pred.seuil_utilise
    ))
    conn.commit()
    conn.close()

# Initialiser la DB au démarrage
init_db()

app = FastAPI(
    title="Fraud Detection API",
    description="API de détection de fraude — IEEE-CIS Dataset",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_niveau_risque(proba: float) -> str:
    if proba >= 0.8:
        return "CRITIQUE"
    elif proba >= 0.5:
        return "ÉLEVÉ"
    elif proba >= 0.3:
        return "MODÉRÉ"
    else:
        return "FAIBLE"


def prepare_features(transaction: TransactionInput) -> pd.DataFrame:
    features = {col: np.nan for col in feature_cols}
    features["TransactionAmt"] = transaction.TransactionAmt
    features["log_amt"]        = np.log1p(transaction.TransactionAmt)
    features["heure"]          = (transaction.TransactionDT // 3600) % 24
    features["jour_semaine"]   = (transaction.TransactionDT // (3600 * 24)) % 7
    features["est_nuit"]       = int(0 <= features["heure"] <= 6)
    features["est_matin_pic"]  = int(6 <= features["heure"] <= 10)
    features["has_identity"]   = 0

    product_map = {"W": 0, "R": 1, "H": 2, "S": 3, "C": 4}
    features["ProductCD_encoded"] = product_map.get(transaction.ProductCD, 0)

    optional_fields = [
        "card1", "card2", "card3", "card5",
        "addr1", "addr2", "dist1",
        "C1", "C2", "C13", "C14", "D1", "D2", "D11"
    ]
    for field in optional_fields:
        val = getattr(transaction, field, None)
        if val is not None and field in features:
            features[field] = val

    return pd.DataFrame([features])[feature_cols]


@app.get("/")
def root():
    return {"message": "Fraud Detection API v2.0", "version": "2.0.0"}


@app.get("/health")
def health():
    return {"status": "ok", "threshold": float(threshold)}


@app.post("/predict", response_model=PredictionOutput)
def predict(transaction: TransactionInput):
    try:
        X      = prepare_features(transaction)
        proba  = float(model.predict_proba(X)[0][1])

        seuil_actif = transaction.seuil if transaction.seuil is not None else float(threshold)
        est_fraude  = proba >= seuil_actif

        shap_vals    = explainer.shap_values(X)[0]
        top_idx      = np.argsort(np.abs(shap_vals))[-5:][::-1]
        top_features = [
            {
                "feature": feature_cols[i],
                "valeur":  float(X.iloc[0][feature_cols[i]]),
                "impact":  float(shap_vals[i])
            }
            for i in top_idx
        ]

        result = PredictionOutput(
            transaction_id     = str(uuid.uuid4()),
            probabilite_fraude = round(proba, 4),
            est_fraude         = est_fraude,
            niveau_risque      = get_niveau_risque(proba),
            top_features       = top_features,
            seuil_utilise      = round(seuil_actif, 4)
        )

        # Sauvegarder dans l'historique
        save_prediction(result, transaction)

        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/history")
def get_history(limit: int = 20):
    """Retourne les dernières prédictions."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.execute("""
        SELECT * FROM predictions
        ORDER BY timestamp DESC
        LIMIT ?
    """, (limit,))
    rows = cursor.fetchall()
    conn.close()

    columns = ["id", "timestamp", "transaction_amt", "product_cd",
               "probabilite_fraude", "est_fraude", "niveau_risque", "seuil_utilise"]

    return [dict(zip(columns, row)) for row in rows]


@app.delete("/history")
def clear_history():
    """Vide l'historique."""
    conn = sqlite3.connect(DB_PATH)
    conn.execute("DELETE FROM predictions")
    conn.commit()
    conn.close()
    return {"message": "Historique effacé"}

@app.post("/predict/batch")
async def predict_batch(file: UploadFile = File(...)):
    """
    Analyse un fichier CSV de transactions en masse.
    Retourne un CSV enrichi avec les scores de fraude.
    """
    try:
        # Lire le CSV uploadé
        contents = await file.read()
        df_input = pd.read_csv(io.StringIO(contents.decode("utf-8")))

        print(f"Batch reçu : {len(df_input)} transactions")

        results = []
        for _, row in df_input.iterrows():
            # Construire un TransactionInput depuis la ligne
            transaction = TransactionInput(
                TransactionAmt = float(row.get("TransactionAmt", 100)),
                ProductCD      = str(row.get("ProductCD", "W")),
                card1          = float(row["card1"]) if "card1" in row and pd.notna(row["card1"]) else None,
                card2          = float(row["card2"]) if "card2" in row and pd.notna(row["card2"]) else None,
                C1             = float(row["C1"]) if "C1" in row and pd.notna(row["C1"]) else None,
                C13            = float(row["C13"]) if "C13" in row and pd.notna(row["C13"]) else None,
                TransactionDT  = int(row["TransactionDT"]) if "TransactionDT" in row and pd.notna(row["TransactionDT"]) else 86400,
            )

            X     = prepare_features(transaction)
            proba = float(model.predict_proba(X)[0][1])
            seuil = float(threshold)

            results.append({
                **row.to_dict(),
                "probabilite_fraude": round(proba, 4),
                "est_fraude":         int(proba >= seuil),
                "niveau_risque":      get_niveau_risque(proba),
                "seuil_utilise":      round(seuil, 4),
            })

        # Retourner un CSV
        df_output = pd.DataFrame(results)
        output    = io.StringIO()
        df_output.to_csv(output, index=False)
        output.seek(0)

        return StreamingResponse(
            io.BytesIO(output.getvalue().encode()),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=predictions.csv"}
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
