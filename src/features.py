"""
Feature engineering partagé entre l'entraînement (notebooks) et le serving (backend).

Garantit que le modèle en production voit EXACTEMENT les mêmes features qu'à
l'entraînement (fini le train/serve skew).

Pipeline :
    1. add_engineered_features(df) -> features déterministes (sans cible)
    2. fit_encoders(df, y, train_mask)  -> maps target/frequency calculées SUR LE TRAIN
    3. apply_encoders(df, encoders) -> applique ces maps (identique train/serving)
    4. target_encode_oof(...) -> uniquement pour construire le parquet d'entraînement
    5. build_feature_matrix(df, cols) -> aligne sur les colonnes attendues par le modèle
"""
import numpy as np
import pandas as pd
from sklearn.model_selection import KFold

# 
PRODUCT_MAP = {"W": 0, "R": 1, "H": 2, "S": 3, "C": 4}
NAN_INDICATOR_COLS = ["D2", "D3", "D6", "dist1", "dist2", "addr1", "addr2"]
D_NORMALIZE_COLS  = ["D1", "D2", "D4", "D10", "D15"]
CATEGORICAL_TE = ["P_emaildomain", "R_emaildomain", "DeviceType", "card4", "card6"]
CATEGORICAL_FREQ = ["card4", "card6", "P_emaildomain", "R_emaildomain", "DeviceInfo"]
EMAIL_PARTS = ["P_email_provider", "P_email_suffix", "R_email_provider", "R_email_suffix"]


def add_engineered_features(df: pd.DataFrame) -> pd.DataFrame:
    """Features déterministes : ne dépendent ni de la cible ni d'encoders. Idempotent."""
    df = df.copy()

    # Présence d'identité
    df["has_identity"] = df["DeviceType"].notna().astype(int) if "DeviceType" in df.columns else 0

    # Temporelles
    df["heure"] = (df["TransactionDT"] // 3600) % 24
    df["jour_semaine"] = (df["TransactionDT"] // (3600 * 24)) % 7
    df["est_nuit"] = ((df["heure"] >= 0) & (df["heure"] <= 6)).astype(int)
    df["est_matin_pic"] = ((df["heure"] >= 6) & (df["heure"] <= 10)).astype(int)

    # Montant
    df["log_amt"] = np.log1p(df["TransactionAmt"])
    df["cents"] = df["TransactionAmt"] - np.floor(df["TransactionAmt"])

    # ProductCD
    if "ProductCD" in df.columns:
        df["ProductCD_encoded"] = df["ProductCD"].map(PRODUCT_MAP)

    # Indicateurs de valeur manquante (signal fort sur ces colonnes)
    for col in NAN_INDICATOR_COLS:
        if col in df.columns:
            df[f"{col}_is_null"] = df[col].isnull().astype(int)

    # Normalisation des colonnes D (deltas de temps qui dérivent)
    for col in D_NORMALIZE_COLS:
        if col in df.columns:
            df[f"{col}_n"] = df[col] - (df["TransactionDT"] / (24 * 60 * 60))

    # Email : provider, suffixe, correspondance P (acheteur) vs R (destinataire)
    for prefix in ["P", "R"]:
        col = f"{prefix}_emaildomain"
        if col in df.columns:
            df[f"{prefix}_email_provider"] = df[col].str.split(".").str[0]
            df[f"{prefix}_email_suffix"] = df[col].str.split(".").str[-1]
    if {"P_emaildomain", "R_emaildomain"}.issubset(df.columns):
        df["email_match"] = (df["P_emaildomain"] == df["R_emaildomain"]).astype(int)

    return df


def fit_encoders(df: pd.DataFrame, y: pd.Series, train_mask: pd.Series) -> dict:
    """
    Calcule les encoders SUR LE TRAIN uniquement.
    Retourne un dict sérialisable (joblib) réutilisé tel quel au serving.
    """
    df = add_engineered_features(df)
    mask = train_mask.to_numpy()
    train = df.loc[mask]
    y_train = y.loc[mask]
    global_mean = float(y_train.mean())

    # Target encoding : moyenne de la cible par modalité (sur le train)
    target_maps = {}
    tmp = train.assign(_y=y_train.values)
    for col in CATEGORICAL_TE:
        if col in df.columns:
            target_maps[col] = tmp.groupby(col)["_y"].mean().to_dict()

    # Frequency encoding : nombre d'occurrences par modalité (sur le train)
    freq_maps = {}
    for col in CATEGORICAL_FREQ + [c for c in EMAIL_PARTS if c in df.columns]:
        if col in df.columns:
            freq_maps[col] = train[col].value_counts(dropna=False).to_dict()

    return {"target_maps": target_maps, "freq_maps": freq_maps, "global_mean": global_mean}


def apply_encoders(df: pd.DataFrame, encoders: dict) -> pd.DataFrame:
    """Applique les encoders. Déterministe -> identique à l'entraînement et au serving."""
    df = add_engineered_features(df)
    gm = encoders["global_mean"]

    for col, mapping in encoders["target_maps"].items():
        if col in df.columns:
            df[f"{col}_te"] = df[col].map(mapping).fillna(gm)

    for col, mapping in encoders["freq_maps"].items():
        if col in df.columns:
            df[f"{col}_freq"] = df[col].map(mapping)  # modalité inconnue -> NaN (géré par XGBoost)

    return df


def target_encode_oof(df: pd.DataFrame, y: pd.Series, train_mask: pd.Series,
                      encoders: dict, n_splits: int = 5) -> pd.DataFrame:
    """
    Pour CONSTRUIRE le parquet d'entraînement uniquement.
    Remplace les `_te` des lignes TRAIN par une version out-of-fold (évite l'overfit).
    Les lignes val/test gardent les moyennes du train posées par apply_encoders.
    """
    gm = encoders["global_mean"]
    train_idx = df.index[train_mask.to_numpy()]
    y_tr = y.loc[train_idx]
    kf = KFold(n_splits=n_splits, shuffle=False)
    pos = np.arange(len(train_idx))

    for col in encoders["target_maps"]:
        if col not in df.columns:
            continue
        oof = pd.Series(np.nan, index=train_idx)
        for tr, va in kf.split(pos):
            rows_tr, rows_va = train_idx[tr], train_idx[va]
            means = df.loc[rows_tr].assign(_y=y_tr.loc[rows_tr].values).groupby(col)["_y"].mean()
            oof.loc[rows_va] = df.loc[rows_va, col].map(means)
        df.loc[train_idx, f"{col}_te"] = oof.fillna(gm).values

    return df


def build_feature_matrix(df: pd.DataFrame, feature_cols: list) -> pd.DataFrame:
    """Aligne sur les colonnes attendues par le modèle (colonnes absentes -> NaN).

    Force le type numérique : un DataFrame d'une seule ligne avec des None produit
    des colonnes `object` que XGBoost refuse.
    """
    out = pd.DataFrame(index=df.index)
    for c in feature_cols:
        out[c] = df[c] if c in df.columns else np.nan
    out = out.apply(pd.to_numeric, errors="coerce")
    return out[feature_cols]
