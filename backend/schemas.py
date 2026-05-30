from pydantic import BaseModel
from typing import Optional

class TransactionInput(BaseModel):
    TransactionAmt: float
    ProductCD: str
    card1: Optional[float] = None
    card2: Optional[float] = None
    card3: Optional[float] = None
    card5: Optional[float] = None
    addr1: Optional[float] = None
    addr2: Optional[float] = None
    dist1: Optional[float] = None
    C1: Optional[float] = None
    C2: Optional[float] = None
    C13: Optional[float] = None
    C14: Optional[float] = None
    TransactionDT: Optional[int] = 86400
    seuil: Optional[float] = None  # ← seuil personnalisable

    class Config:
        json_schema_extra = {
            "example": {
                "TransactionAmt": 150.0,
                "ProductCD": "W",
                "card1": 9500,
                "card2": 111.0,
                "C1": 1.0,
                "C13": 1.0,
                "TransactionDT": 86400,
                "seuil": 0.5
            }
        }


class PredictionOutput(BaseModel):
    transaction_id: str
    probabilite_fraude: float
    est_fraude: bool
    niveau_risque: str
    top_features: list
    seuil_utilise: float