import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from src.features import (  # noqa: E402
    add_engineered_features,
    apply_encoders,
    build_feature_matrix,
    fit_encoders,
    target_encode_oof,
)


def transactions():
    return pd.DataFrame(
        {
            "TransactionDT": [3600 * 3, 3600 * 8, 3600 * 30, 3600 * 50],
            "TransactionAmt": [10.25, 99.0, 5.5, 300.0],
            "ProductCD": ["W", "C", "H", "W"],
            "P_emaildomain": ["gmail.com", "yahoo.fr", "gmail.com", "orange.fr"],
            "R_emaildomain": ["gmail.com", None, "hotmail.com", "orange.fr"],
            "DeviceType": ["mobile", None, "desktop", "mobile"],
            "card4": ["visa", "visa", "mastercard", "amex"],
            "card6": ["debit", "credit", "debit", "credit"],
            "D1": [10.0, np.nan, 3.0, 1.0],
        }
    )


# Features déterministes

def test_features_temporelles():
    df = add_engineered_features(transactions())
    assert df["heure"].tolist() == [3, 8, 6, 2]
    assert df["jour_semaine"].tolist() == [0, 0, 1, 2]
    assert df["est_nuit"].tolist() == [1, 0, 1, 1]


def test_features_montant_et_email():
    df = add_engineered_features(transactions())
    assert df["cents"].iloc[0] == pytest.approx(0.25)
    assert df["log_amt"].iloc[1] == pytest.approx(np.log1p(99.0))
    assert df["email_match"].tolist() == [1, 0, 0, 1]
    assert df["P_email_provider"].iloc[1] == "yahoo"
    assert df["has_identity"].tolist() == [1, 0, 1, 1]


def test_features_idempotentes():
    once = add_engineered_features(transactions())
    twice = add_engineered_features(once)
    pd.testing.assert_frame_equal(once, twice)


# Encoders appris sur le train seulement

def test_encoders_ignorent_les_lignes_hors_train():
    df = transactions()
    y = pd.Series([1, 0, 0, 1])
    train = pd.Series([True, True, True, False])
    enc = fit_encoders(df, y, train)

    assert enc["global_mean"] == pytest.approx(1 / 3)
    assert "amex" not in enc["target_maps"]["card4"]
    assert enc["target_maps"]["card4"]["visa"] == pytest.approx(0.5)


def test_modalite_inconnue_au_serving():
    df = transactions()
    y = pd.Series([1, 0, 0, 1])
    enc = fit_encoders(df, y, pd.Series([True, True, True, False]))

    out = apply_encoders(df.iloc[[3]], enc)
    assert out["card4_te"].iloc[0] == pytest.approx(enc["global_mean"])
    assert np.isnan(out["card4_freq"].iloc[0])


def test_target_encoding_out_of_fold():
    df = transactions()
    y = pd.Series([1, 0, 0, 1])
    train = pd.Series([True, True, True, True])
    enc = fit_encoders(df, y, train)
    out = target_encode_oof(apply_encoders(df, enc), y, train, enc, n_splits=2)

    # "amex" n'apparait qu'une fois : sa propre cible ne doit pas fuiter
    assert out["card4_te"].iloc[3] == pytest.approx(enc["global_mean"])


# Matrice finale

def test_matrice_alignee_et_numerique():
    df = pd.DataFrame({"a": [None], "b": ["2"]})
    X = build_feature_matrix(df, ["b", "absente", "a"])
    assert list(X.columns) == ["b", "absente", "a"]
    assert X["b"].iloc[0] == 2
    assert X[["absente", "a"]].isna().all().all()
    assert all(np.issubdtype(t, np.number) for t in X.dtypes)
