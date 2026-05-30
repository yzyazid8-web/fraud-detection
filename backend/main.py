from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import joblib
import numpy as np
import pandas as pd
import shap
import uuid
from pathlib import Path

from schemas import TransactionInput, PredictionOutput

# Chargement du modèle
MODEL_PATH = Path("../models")
model        = joblib.load(MODEL_PATH / "xgb_fraud_model.joblib")
feature_cols = joblib.load(MODEL_PATH / "feature_cols.joblib")
threshold    = joblib.load(MODEL_PATH / "best_threshold.joblib")
explainer    = shap.TreeExplainer(model)

app = FastAPI(
    title="Fraud Detection API",
    description="API de détection de fraude — IEEE-CIS Dataset",
    version="1.0.0"
)

# CORS — permet au frontend React de communiquer avec l'API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_niveau_risque(proba: float) -> str:
    """Convertit une probabilité en niveau de risque lisible."""
    if proba >= 0.8:
        return "CRITIQUE"
    elif proba >= 0.5:
        return "ÉLEVÉ"
    elif proba >= 0.3:
        return "MODÉRÉ"
    else:
        return "FAIBLE"


def prepare_features(transaction: TransactionInput) -> pd.DataFrame:
    """Prépare les features pour la prédiction."""
    # Créer un dict avec toutes les features à NaN par défaut
    features = {col: np.nan for col in feature_cols}

    # Remplir les features disponibles
    features["TransactionAmt"] = transaction.TransactionAmt
    features["log_amt"]        = np.log1p(transaction.TransactionAmt)
    features["heure"]          = (transaction.TransactionDT // 3600) % 24
    features["jour_semaine"]   = (transaction.TransactionDT // (3600 * 24)) % 7
    features["est_nuit"]       = int(0 <= features["heure"] <= 6)
    features["est_matin_pic"]  = int(6 <= features["heure"] <= 10)
    features["has_identity"]   = 0

    product_map = {"W": 0, "R": 1, "H": 2, "S": 3, "C": 4}
    features["ProductCD_encoded"] = product_map.get(transaction.ProductCD, 0)

    # Remplir les features optionnelles
    optional_fields = [
        "card1", "card2", "card3", "card5",
        "addr1", "addr2", "dist1",
        "C1", "C2", "C13", "C14",
        "D1", "D2", "D11"
    ]
    for field in optional_fields:
        val = getattr(transaction, field, None)
        if val is not None and field in features:
            features[field] = val

    return pd.DataFrame([features])[feature_cols]


@app.get("/")
def root():
    return {"message": "Fraud Detection API", "version": "1.0.0"}


@app.get("/health")
def health():
    return {"status": "ok", "threshold": float(threshold)}


@app.post("/predict", response_model=PredictionOutput)
def predict(transaction: TransactionInput):
    try:
        # Préparation des features
        X = prepare_features(transaction)

        # Prédiction
        proba = float(model.predict_proba(X)[0][1])

        # Utiliser le seuil personnalisé ou le seuil optimal par défaut
        seuil_actif = transaction.seuil if transaction.seuil is not None else float(threshold)
        est_fraude  = proba >= seuil_actif

        # SHAP — top 5 features
        shap_vals = explainer.shap_values(X)[0]
        top_idx   = np.argsort(np.abs(shap_vals))[-5:][::-1]
        top_features = [
            {
                "feature": feature_cols[i],
                "valeur":  float(X.iloc[0][feature_cols[i]]),
                "impact":  float(shap_vals[i])
            }
            for i in top_idx
        ]

        return PredictionOutput(
            transaction_id     = str(uuid.uuid4()),
            probabilite_fraude = round(proba, 4),
            est_fraude         = est_fraude,
            niveau_risque      = get_niveau_risque(proba),
            top_features       = top_features,
            seuil_utilise      = round(seuil_actif, 4)
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))