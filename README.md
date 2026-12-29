# 🛡️ FraudGuard — Détection de fraude bancaire

**Un système complet qui analyse des transactions bancaires, attribue un score de risque de fraude et explique chaque décision — du modèle de machine learning jusqu'à l'interface web.**

Basé sur des **données réelles** (dataset IEEE-CIS de Vesta Corporation, 590 540 transactions).

---

## 🎯 En bref

La fraude par carte bancaire coûte des milliards chaque année, mais elle est **rare** (3,5 % des transactions ici) et **noyée** dans la masse des paiements légitimes. FraudGuard répond à ce problème :

- 🔍 **Il détecte** les transactions suspectes en temps réel et leur donne une probabilité de fraude.
- 🧠 **Il explique** chaque décision : pourquoi telle transaction est jugée risquée (technologie SHAP).
- 📂 **Il traite en masse** : analyse d'un fichier de milliers de transactions en un clic.
- 🖥️ **Il est utilisable** : une interface web simple, pas seulement un notebook.

Le modèle atteint un **ROC-AUC de 0,90** : sur deux transactions tirées au hasard (une fraude, une légitime), il classe correctement la plus risquée **9 fois sur 10**.

## 🖼️ Aperçu

| Analyse d'une transaction | Analyse par lot (CSV) |
|---|---|
| ![Analyse](docs/img/apercu-analyse.png) | ![Batch](docs/img/apercu-batch.png) |

## 💡 Ce que ce projet démontre

- **Data science de bout en bout** : collecte → analyse → feature engineering → modélisation → évaluation.
- **Rigueur méthodologique** : validation temporelle, *zéro fuite de données*, métriques honnêtes et défendables.
- **Application complète, exécutable en local** : API REST (FastAPI) + interface React.
- **Réflexe production** : la même logique de calcul des features est partagée entre l'entraînement et le service, garantissant que *le modèle servi par l'API se comporte exactement comme à l'entraînement*.

---

## 📊 Résultats

Mesurés sur la **période la plus récente** des données, jamais vue par le modèle (split chronologique honnête) :

| Métrique | Valeur | Lecture simple |
|---|---|---|
| **ROC-AUC** | **0,90** | Très bonne capacité à distinguer fraude / légitime |
| **AUC-PR** | **0,52** | Solide sur un problème très déséquilibré (référence hasard : 0,03) |
| **Rappel** | **0,45** | Part des fraudes détectées |
| **Précision** | **0,57** | Sur 100 alertes, ~57 sont de vraies fraudes |

> 🎚️ Le **seuil de décision est ajustable** : on peut privilégier la détection (attraper plus de fraudes) ou la précision (lever moins de fausses alertes), selon le coût métier.

**Honnêteté des chiffres.** Ces résultats évitent les pièges classiques qui gonflent artificiellement les scores : le seuil de décision et les encodages sont calculés **uniquement sur les données passées**, et la performance finale est mesurée sur des transactions **strictement futures**. Pas de fuite du futur dans le passé.

---

## 🏗️ Comment ça marche (côté technique)

```
Données IEEE-CIS  →  Feature engineering  →  XGBoost  →  API FastAPI  →  Interface React
   (590k tx)          (src/features.py)       + SHAP       (REST)         (FraudGuard)
```

**Le pipeline en 4 temps :**

1. **Analyse & features** — temporelles (heure, pic de fraude), comportementales, encodage des catégorielles (cartes, domaines email), indicateurs de valeurs manquantes. ~360 features au total.
2. **Modèle** — XGBoost optimisé par Optuna, déséquilibre géré par pondération des classes (`scale_pos_weight`).
3. **Explicabilité** — SHAP donne, pour chaque prédiction, les features qui ont poussé vers ou contre la fraude.
4. **Service** — FastAPI expose le modèle ; React l'affiche.

**Deux choix d'ingénierie dont je suis content :**

- 🧩 **Une seule logique de features partagée** (`src/features.py`) entre les notebooks et l'API. Les transformations (encodages) sont sauvegardées et rejouées à l'identique au service → **prédictions de l'API = prédictions hors-ligne** (vérifié : écart nul).
- 🔒 **Validation en 3 blocs chronologiques** (entraînement / validation / test) : les hyperparamètres et le seuil se règlent sur la validation, le test ne sert qu'une fois, à la toute fin.

---

## 🚀 Lancer le projet et tester l'API

### Prérequis
- Python 3.12+
- Node.js 18+ (pour l'interface, optionnel)

### 1. Backend — l'API FastAPI

```bash
# Cloner puis se placer dans le dossier
git clone https://github.com/yzyazid8-web/fraud-detection.git
cd fraud-detection

# Créer et activer un environnement virtuel
python -m venv .venv
.venv\Scripts\activate          # Windows
source .venv/bin/activate       # macOS / Linux

# Installer les dépendances
pip install -r requirements.txt

# Lancer l'API
cd backend
uvicorn main:app --reload --port 8000
```

➡️ **L'API tourne sur http://localhost:8000**

### 2. Tester l'API

**Le plus simple — la documentation interactive** : ouvrir **http://localhost:8000/docs** dans un navigateur (Swagger UI). Chaque endpoint peut y etre essayé directement, sans écrire de code.

**Ou en ligne de commande :**

```bash
# Vérifier que l'API est en ligne
curl http://localhost:8000/health

# Analyser une transaction
curl -X POST http://localhost:8000/predict \
  -H "Content-Type: application/json" \
  -d '{"TransactionAmt": 500, "ProductCD": "C", "card1": 9500, "C13": 1, "TransactionDT": 25200}'
```

| Endpoint | Méthode | Rôle |
|---|---|---|
| `/health` | GET | État de l'API |
| `/predict` | POST | Score d'une transaction + explication SHAP |
| `/predict/batch` | POST | Analyse d'un fichier CSV (chemin opérationnel) |
| `/history` | GET / DELETE | Historique des prédictions (SQLite) |

### 3. Frontend — l'interface (optionnel)

```bash
cd frontend
npm install
npm start
```

➡️ **Interface sur http://localhost:3000** (le backend doit tourner en parallèle).

---

## 🛠️ Stack technique

| Domaine | Outils |
|---|---|
| Machine learning | XGBoost, Optuna, SHAP, scikit-learn |
| Données | pandas, NumPy, PyArrow |
| API | FastAPI, Uvicorn, Pydantic |
| Base de données | SQLite |
| Frontend | React 18, Axios |

## 📁 Structure

```
fraud-detection/
├── notebooks/        # Analyse, feature engineering, modélisation, SHAP
├── src/
│   └── features.py   # Logique de features partagée (entraînement ↔ service)
├── models/           # Modèle + encodeurs + seuil sauvegardés
├── backend/          # API FastAPI
├── frontend/         # Interface React (FraudGuard)
└── tests/            # Tests des features (pytest), lancés par la CI
```

---

## ⚠️ Limites assumées

- Le **formulaire** de l'interface est une démo : il ne saisit qu'une poignée de champs, alors que le modèle s'appuie surtout sur ~350 features anonymisées du dataset. Pour des scores fidèles, le **chemin opérationnel est l'analyse par lot (CSV)**, qui rejoue toute la feature engineering.
- Modèle entraîné sur un dataset figé (2019) : un usage réel nécessiterait un ré-entraînement régulier et une surveillance de la dérive.

---

## 📚 Dataset

[IEEE-CIS Fraud Detection](https://www.kaggle.com/c/ieee-fraud-detection) — données réelles de **Vesta Corporation** (Kaggle).
