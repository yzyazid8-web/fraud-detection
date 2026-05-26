import os 
import zipfile
from pathlib import Path 

RAW_DATA_PATH = Path("data/raw")

def download_ieee_fraud():
    """
    Télécharge les données IEEE-CIS Fraud Detection depuis Kaggle.
    Nécessite l'authentification Kaggle configurée.
    """
    RAW_DATA_PATH.mkdir(parents=True, exist_ok=True)
    
    print("Téléchargement IEEE-CIS Fraud Detection...")
    os.system(
        "kaggle competitions download "
        "-c ieee-fraud-detection "
        f"-p {RAW_DATA_PATH}"
    )
    
    # Décompression 
    zip_path = RAW_DATA_PATH / "ieee-fraud-detection.zip"
    if zip_path.exists():
        print("Décompression...")
        with zipfile.ZipFile(zip_path, "r") as zip_ref:
            zip_ref.extractall(RAW_DATA_PATH)
        zip_path.unlink() # Supprimer le zip après extraction
        print("Données extraites dans data/raw/")
    else:
        print("FIchier zip non trouvé")
        
    # Lister les fichiers extraits
    fichiers = list(RAW_DATA_PATH.glob("*.csv"))
    print(f"\nFichers disponibles :") 
    for f in fichiers:
        taille = f.stat().st_size / (1024**2)
        print(f" {f.name} - {taille:.1f} MB")
        

if __name__ == "__main__":
    download_ieee_fraud()
                   