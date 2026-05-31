# 🛡️ Fraud Detection System — IEEE-CIS Dataset

Système de détection de fraude en temps réel basé sur le dataset IEEE-CIS de Vesta Corporation. Pipeline complet de la collecte des données jusqu'au déploiement avec une interface React et une API FastAPI.

---

## 📊 Résultats

| Métrique | Baseline | v1.0 | v2.0 |
|---|---|---|---|
| **AUC-PR** | 0.034 | 0.510 | **0.528** |
| **ROC-AUC** | 0.500 | 0.898 | **0.899** |
| **Recall** | 0.000 | 0.610 | **0.583** |
| **Precision** | 0.000 | 0.212 | **0.378** |
| **F1-Score** | 0.000 | 0.446 | **0.458** |

> Le modèle  détecte **58% des fraudes** avec une précision de **38%** — sur 100 alertes levées, 38 sont de vraies fraudes (vs 21 en v1.0).

---

## 🏗️ Architecture

```
fraud-detection/
│
├── data/
│   ├── raw/                    # Données brutes IEEE-CIS (via Kaggle API)
│   └── processed/              # Features engineered (.parquet)
│
├── notebooks/
│   ├── 01_EDA.ipynb            # Analyse exploratoire
│   ├── 02_feature_engineering.ipynb  # Feature engineering
│   ├── 03_modeling.ipynb       # Modélisation et évaluation
│   └── 04_interpretability.ipynb    # SHAP
│
├── src/
│   ├── data_collection.py      # Téléchargement via Kaggle API
│   ├── features.py             # Feature engineering
│   └── train.py                # Entraînement
│
├── models/
│   ├── xgb_fraud_model.joblib  # Modèle XGBoost v2.0
│   ├── feature_cols.joblib     # Liste des 350 features
│   └── best_threshold.joblib   # Seuil optimal (0.69)
│
├── backend/
│   ├── main.py                 # API FastAPI
│   └── schemas.py              # Modèles Pydantic
│
├── frontend/
│   └── src/
│       ├── App.js
│       └── components/
│           ├── TransactionForm.jsx    # Formulaire de saisie
│           ├── RiskResult.jsx         # Score de risque
│           ├── ShapFeatures.jsx       # Explication SHAP
│           ├── TransactionHistory.jsx # Historique SQLite
│           └── BatchUpload.jsx        # Mode batch CSV
│
├── requirements.txt
└── requirements-dev.txt
```

---

## 🔬 Pipeline 

### 1. Collecte des données

Dataset IEEE-CIS Fraud Detection (Kaggle) — données réelles de Vesta Corporation :

- `train_transaction.csv` — 590 540 transactions, 394 colonnes
- `train_identity.csv` — 144 233 identités, 41 colonnes

```bash
python src/data_collection.py
```

### 2. Analyse exploratoire (EDA)

Insights clés découverts :

- **Déséquilibre extrême** : 3.5% de fraudes (20 663 / 590 540)
- **ProductCD "C"** : taux de fraude 11.7% — 3x la moyenne
- **Pic de fraude à 7h du matin** : 10.7% — les fraudeurs opèrent tôt
- **Transactions avec identité** : 4x plus frauduleuses (7.96% vs 2.10%)

### 3. Feature Engineering — 350 features

| Famille | Features | Exemples |
|---|---|---|
| **Temporelles** | 4 | heure, jour_semaine, est_matin_pic, est_nuit |
| **Comportementales** | 3 | log_amt, ProductCD_encoded, has_identity |
| **NaN indicators** | 7 | addr1_is_null (+9.32% fraude), D2_is_null |
| **Target encoding** | 5 | R_emaildomain_te (corr: 0.15), DeviceType_te |
| **Vesta anonymisées** | 270+ | V1-V339, C1-C14, D1-D15, M1-M9 |

**Insight clé — NaN indicators :**
```
addr1 manquant → taux fraude 11.78% vs 2.46% quand renseigné (+9.32%)
```

**Insight clé — Target encoding :**
```
protonmail.com (destinataire) → 95.12% de fraudes
```

### 4. Modélisation

**Stratégie de gestion du déséquilibre :**

| Stratégie | AUC-PR | F1 |
|---|---|---|
| Baseline naïve | 0.034 | 0.000 |
| XGBoost + scale_pos_weight | **0.528** | **0.458** |
| XGBoost + SMOTE | 0.498 | 0.430 |
| LightGBM + Optuna | 0.504 | 0.339 |

> `scale_pos_weight = 27.5` (ratio légitimes/fraudes) — pénalise 27x plus les fraudes manquées.

**Optimisation Optuna (10 trials, TimeSeriesSplit CV) :**
```
n_estimators    : 453
learning_rate   : 0.092
max_depth       : 9
subsample       : 0.701
colsample_bytree: 0.712
```

**Seuil de décision ajustable :**

| Seuil | Recall | Precision | F1 | Usage |
|---|---|---|---|---|
| 0.30 | ~0.80 | ~0.15 | ~0.25 | Détecter max de fraudes |
| 0.50 | 0.583 | 0.378 | 0.458 | Équilibre |
| 0.69 | 0.42 | 0.60 | 0.495 | Réduire faux positifs |

### 5. Interprétabilité SHAP

Top features par importance globale :

1. `TransactionAmt` — montants élevés = plus risqué
2. `C13` — faible historique = suspect
3. `V70` — score Vesta anonymisé
4. `R_emaildomain_te` — protonmail destinataire = critique
5. `card1` / `card2` — identifiant carte

---

## 🚀 Installation et lancement

### Prérequis

- Python 3.12+
- Node.js 24+
- Compte Kaggle (pour télécharger les données)

### Backend

```bash
# Créer l'environnement virtuel
python -m venv .venv
.venv\Scripts\activate  # Windows
source .venv/bin/activate  # Linux/Mac

# Installer les dépendances
pip install -r requirements.txt

# Lancer l'API
cd backend
uvicorn main:app --reload --port 8000
```

API disponible sur : http://localhost:8000/docs

### Frontend

```bash
cd frontend
npm install
npm start
```

Interface disponible sur : http://localhost:3000

---

## 🔌 API Endpoints

| Méthode | Endpoint | Description |
|---|---|---|
| GET | `/` | Santé de l'API |
| GET | `/health` | Statut + seuil optimal |
| POST | `/predict` | Prédiction transaction unique |
| GET | `/history` | Historique des prédictions |
| DELETE | `/history` | Vider l'historique |
| POST | `/predict/batch` | Analyse batch CSV |

**Exemple de requête `/predict` :**

```json
{
  "TransactionAmt": 500.0,
  "ProductCD": "C",
  "card1": 9500,
  "C13": 1.0,
  "TransactionDT": 25200,
  "seuil": 0.5
}
```

**Exemple de réponse :**

```json
{
  "transaction_id": "e8506349-...",
  "probabilite_fraude": 0.7234,
  "est_fraude": true,
  "niveau_risque": "ÉLEVÉ",
  "top_features": [
    {"feature": "R_emaildomain_te", "valeur": 0.95, "impact": 0.64},
    {"feature": "C13", "valeur": 1.0, "impact": 0.33}
  ],
  "seuil_utilise": 0.5
}
```

---

## 📱 Interface utilisateur

- **Formulaire de transaction** — saisie des caractéristiques avec slider de seuil interactif
- **Score de risque** — jauge visuelle + niveau FAIBLE/MODÉRÉ/ÉLEVÉ/CRITIQUE
- **Explication SHAP** — top 5 features qui ont influencé la décision
- **Historique** — tableau des dernières transactions analysées (SQLite)
- **Mode batch** — upload CSV + téléchargement des résultats

---

## 🛠️ Stack technique

| Composant | Technologie |
|---|---|
| Modèle ML | XGBoost 2.0 |
| Optimisation | Optuna |
| Interprétabilité | SHAP |
| Feature engineering | pandas, scikit-learn |
| Backend API | FastAPI + Uvicorn |
| Base de données | SQLite |
| Frontend | React 18 |
| HTTP Client | Axios |

---

## 📈 Améliorations futures

- [ ] Fine-tuning sur données plus récentes
- [ ] Déploiement cloud (Railway, Render)
- [ ] Dashboard analytics avec graphiques temps réel
- [ ] Authentification JWT sur l'API
- [ ] Tests unitaires (pytest + Jest)

---

Dataset : [IEEE-CIS Fraud Detection](https://www.kaggle.com/c/ieee-fraud-detection) — Vesta Corporation