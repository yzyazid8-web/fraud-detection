import io
import sys
import uuid
import sqlite3
from pathlib import Path
from datetime import datetime
from contextlib import closing

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import joblib
import numpy as np
import pandas as pd
import shap

# --- Chemins robustes (indépendants du dossier de lancement) ---
BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))

from src import features as F          # logique de FE partagée avec l'entraînement
from schemas import TransactionInput, PredictionOutput

# --- Chargement des artefacts ---
MODEL_DIR    = BASE_DIR / "models"
model        = joblib.load(MODEL_DIR / "xgb_fraud_model.joblib")
feature_cols = joblib.load(MODEL_DIR / "feature_cols.joblib")
threshold    = joblib.load(MODEL_DIR / "best_threshold.joblib")
encoders     = joblib.load(MODEL_DIR / "encoders.joblib")
explainer    = shap.TreeExplainer(model)

DB_PATH = BASE_DIR / "data" / "history.db"


# --- SQLite (connexion ouverte/fermée proprement à chaque appel) ---
def db_execute(query: str, params=(), fetch: bool = False):
    with closing(sqlite3.connect(DB_PATH)) as conn:
        cur = conn.execute(query, params)
        rows = cur.fetchall() if fetch else None
        conn.commit()
        return rows


def init_db():
    db_execute("""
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


def save_prediction(pred: "PredictionOutput", transaction: "TransactionInput"):
    db_execute(
        "INSERT INTO predictions VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (
            pred.transaction_id,
            datetime.now().isoformat(),
            transaction.TransactionAmt,
            transaction.ProductCD,
            pred.probabilite_fraude,
            int(pred.est_fraude),
            pred.niveau_risque,
            pred.seuil_utilise,
        ),
    )


init_db()

app = FastAPI(
    title="Fraud Detection API",
    description="API de détection de fraude — IEEE-CIS Dataset",
    version="3.0.0",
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
    return "FAIBLE"


def build_X(df_raw: pd.DataFrame) -> pd.DataFrame:
    """Transforme des transactions brutes en matrice de features attendue par le modèle.

    Applique EXACTEMENT la même feature engineering qu'à l'entraînement
    (via src/features.py + encoders.joblib) -> modèle en prod = modèle offline.
    """
    df_feat = F.apply_encoders(df_raw, encoders)
    return F.build_feature_matrix(df_feat, feature_cols)


@app.get("/")
def root():
    return {"message": "Fraud Detection API v3.0", "version": "3.0.0"}


@app.get("/health")
def health():
    return {"status": "ok", "threshold": float(threshold), "n_features": len(feature_cols)}


@app.post("/predict", response_model=PredictionOutput)
def predict(transaction: TransactionInput):
    try:
        df_raw = pd.DataFrame([transaction.model_dump(exclude={"seuil"})])
        X = build_X(df_raw)
        proba = float(model.predict_proba(X)[0][1])

        seuil_actif = transaction.seuil if transaction.seuil is not None else float(threshold)
        est_fraude = proba >= seuil_actif

        shap_vals = explainer.shap_values(X)[0]
        top_idx = np.argsort(np.abs(shap_vals))[-5:][::-1]
        top_features = []
        for i in top_idx:
            val = float(X.iloc[0, i])
            top_features.append({
                "feature": feature_cols[i],
                "valeur": None if np.isnan(val) else round(val, 4),
                "impact": round(float(shap_vals[i]), 4),
            })

        result = PredictionOutput(
            transaction_id=str(uuid.uuid4()),
            probabilite_fraude=round(proba, 4),
            est_fraude=est_fraude,
            niveau_risque=get_niveau_risque(proba),
            top_features=top_features,
            seuil_utilise=round(seuil_actif, 4),
        )
        save_prediction(result, transaction)
        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/history")
def get_history(limit: int = 20):
    rows = db_execute(
        "SELECT * FROM predictions ORDER BY timestamp DESC LIMIT ?",
        (limit,),
        fetch=True,
    )
    columns = ["id", "timestamp", "transaction_amt", "product_cd",
               "probabilite_fraude", "est_fraude", "niveau_risque", "seuil_utilise"]
    return [dict(zip(columns, row)) for row in rows]


@app.delete("/history")
def clear_history():
    db_execute("DELETE FROM predictions")
    return {"message": "Historique effacé"}


@app.post("/predict/batch")
async def predict_batch(file: UploadFile = File(...)):
    """Analyse un CSV de transactions brutes (format IEEE-CIS) et renvoie un CSV enrichi.

    Les colonnes du CSV passent par la VRAIE feature engineering (identique à
    l'entraînement) : plus le CSV est complet, plus les scores égalent l'offline.
    """
    try:
        contents = await file.read()
        df_input = pd.read_csv(io.StringIO(contents.decode("utf-8")))

        # Prédiction vectorisée (un seul predict_proba pour tout le batch)
        X = build_X(df_input)
        probas = model.predict_proba(X)[:, 1]
        seuil = float(threshold)

        df_output = df_input.copy()
        df_output["probabilite_fraude"] = probas.round(4)
        df_output["est_fraude"] = (probas >= seuil).astype(int)
        df_output["niveau_risque"] = [get_niveau_risque(p) for p in probas]
        df_output["seuil_utilise"] = round(seuil, 4)

        output = io.StringIO()
        df_output.to_csv(output, index=False)

        return StreamingResponse(
            io.BytesIO(output.getvalue().encode()),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=predictions.csv"},
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
