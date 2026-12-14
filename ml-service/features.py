"""Shared agronomic feature engineering for training and inference."""

import numpy as np
import pandas as pd

RAW_NUMERICAL_FEATURES = [
    "Rainfall",
    "Average Temperature",
    "Daily Sunlight",
    "Nitrogen",
    "Phosphorus",
    "Potassium",
    "Crop Duration",
]

ENGINEERED_FEATURES = [
    "NPK_Total",
    "N_to_P_Ratio",
    "N_to_K_Ratio",
    "Thermal_Sunlight_Index",
    "Rain_Per_Month",
]

CATEGORICAL_FEATURES = [
    "Soil Type",
    "Irrigation Frequency",
    "Pest Control",
    "Sugarcane Seed Variety",
]


def add_agronomic_features(X: pd.DataFrame) -> pd.DataFrame:
    """Create domain-grounded agronomic interaction features without target leakage."""
    df = X.copy()
    for col in RAW_NUMERICAL_FEATURES:
        df[col] = pd.to_numeric(df[col], errors="coerce")
    for col in CATEGORICAL_FEATURES:
        df[col] = df[col].fillna("None").astype(str).str.strip()

    df["NPK_Total"] = df["Nitrogen"] + df["Phosphorus"] + df["Potassium"]
    df["N_to_P_Ratio"] = df["Nitrogen"] / np.maximum(df["Phosphorus"], 1.0)
    df["N_to_K_Ratio"] = df["Nitrogen"] / np.maximum(df["Potassium"], 1.0)
    df["Thermal_Sunlight_Index"] = df["Average Temperature"] * df["Daily Sunlight"]
    df["Rain_Per_Month"] = df["Rainfall"] / np.maximum(df["Crop Duration"], 1.0)
    return df
