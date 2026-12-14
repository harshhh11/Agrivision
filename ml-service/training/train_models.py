"""
AgriTwin / AgriVision Sugarcane Model Training & Evaluation Pipeline
Performs data cleaning, agronomic feature engineering, 5-fold cross-validation,
multi-algorithm comparison, residual & conformal prediction interval calibration,
and versioned model persistence.
"""

import os
import sys
import json
import datetime
import numpy as np
import pandas as pd
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from features import (
    RAW_NUMERICAL_FEATURES,
    ENGINEERED_FEATURES,
    CATEGORICAL_FEATURES,
    add_agronomic_features,
)
from sklearn.model_selection import train_test_split, KFold, cross_val_score, cross_val_predict
from sklearn.preprocessing import OneHotEncoder, StandardScaler, FunctionTransformer
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.linear_model import Ridge
from sklearn.tree import DecisionTreeRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
import xgboost as xgb
import joblib

TARGET_COLUMN = "Final Sugarcane Yield"


def load_and_clean_dataset(csv_path: str) -> tuple[pd.DataFrame, dict]:
    if not os.path.exists(csv_path):
        raise FileNotFoundError(f"Sugarcane dataset not found at {csv_path}")

    # Keep 'None' as a valid Pest Control category rather than NaN
    df = pd.read_csv(csv_path, keep_default_na=False)
    raw_rows = len(df)

    # Convert empty strings to NaN for numeric checks, normalize Pest Control
    df["Pest Control"] = df["Pest Control"].replace({"": "None", "NA": "None", "nan": "None"})
    for col in RAW_NUMERICAL_FEATURES + [TARGET_COLUMN]:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    # Drop rows with missing target or invalid non-positive target/duration
    df = df.dropna(subset=[TARGET_COLUMN])
    df = df[(df[TARGET_COLUMN] > 0) & (df["Crop Duration"] > 0)]

    # Deduplicate exact observations
    dup_count = int(df.duplicated().sum())
    if dup_count > 0:
        df = df.drop_duplicates().reset_index(drop=True)

    cleaning_report = {
        "raw_rows": raw_rows,
        "cleaned_rows": len(df),
        "duplicates_removed": dup_count,
        "missing_pest_control_normalized": int((df["Pest Control"] == "None").sum()),
        "target_min_q_acre": round(float(df[TARGET_COLUMN].min()), 2),
        "target_max_q_acre": round(float(df[TARGET_COLUMN].max()), 2),
        "target_mean_q_acre": round(float(df[TARGET_COLUMN].mean()), 2),
        "target_std_q_acre": round(float(df[TARGET_COLUMN].std()), 2),
    }
    return df, cleaning_report


def build_preprocessor():
    all_num = RAW_NUMERICAL_FEATURES + ENGINEERED_FEATURES
    num_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])
    cat_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="constant", fill_value="None")),
        ("ohe", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
    ])
    col_transformer = ColumnTransformer(
        transformers=[
            ("num", num_pipe, all_num),
            ("cat", cat_pipe, CATEGORICAL_FEATURES),
        ]
    )
    return Pipeline([
        ("feat_eng", FunctionTransformer(add_agronomic_features, validate=False)),
        ("col_tx", col_transformer),
    ])


def train_and_evaluate(csv_path: str, output_dir: str):
    df, cleaning_report = load_and_clean_dataset(csv_path)
    print(f"[AgriVision ML] Cleaned dataset: {cleaning_report}")

    X = df[RAW_NUMERICAL_FEATURES + CATEGORICAL_FEATURES]
    y = df[TARGET_COLUMN]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    candidates = {
        "Ridge Regression (Baseline)": Ridge(alpha=1.0),
        "Decision Tree Regressor": DecisionTreeRegressor(max_depth=10, min_samples_leaf=5, random_state=42),
        "Random Forest (XGBRF)": xgb.XGBRFRegressor(
            n_estimators=200, max_depth=10, subsample=0.85, colsample_bynode=0.85, random_state=42, n_jobs=-1
        ),
        "XGBoost Regressor (Tuned)": xgb.XGBRegressor(
            n_estimators=260,
            max_depth=4,
            learning_rate=0.05,
            subsample=0.85,
            colsample_bytree=0.85,
            reg_alpha=0.5,
            reg_lambda=1.5,
            random_state=42,
            n_jobs=-1,
        ),
        "XGBoost Regressor (Regularized)": xgb.XGBRegressor(
            n_estimators=320,
            max_depth=5,
            learning_rate=0.04,
            subsample=0.85,
            colsample_bytree=0.85,
            reg_alpha=0.8,
            reg_lambda=2.0,
            random_state=42,
            n_jobs=-1,
        ),
    }

    cv = KFold(n_splits=5, shuffle=True, random_state=42)
    comparisons = []
    best_name = None
    best_pipeline = None
    best_test_r2 = -999.0
    best_metrics = {}
    best_residuals = None

    for name, reg in candidates.items():
        pipe = Pipeline([
            ("preprocessor", build_preprocessor()),
            ("regressor", reg),
        ])
        cv_r2_scores = cross_val_score(pipe, X_train, y_train, cv=cv, scoring="r2", n_jobs=-1)
        pipe.fit(X_train, y_train)
        preds = pipe.predict(X_test)

        mae = float(mean_absolute_error(y_test, preds))
        rmse = float(np.sqrt(mean_squared_error(y_test, preds)))
        r2 = float(r2_score(y_test, preds))
        cv_r2_mean = float(np.mean(cv_r2_scores))
        cv_r2_std = float(np.std(cv_r2_scores))

        print(
            f"  {name}: Test R2={r2:.4f} | CV R2={cv_r2_mean:.4f}±{cv_r2_std:.4f} | MAE={mae:.2f} | RMSE={rmse:.2f}"
        )

        comparisons.append({
            "algorithm": name,
            "mae": round(mae, 2),
            "rmse": round(rmse, 2),
            "r2": round(r2, 4),
            "cv_r2_mean": round(cv_r2_mean, 4),
            "cv_r2_std": round(cv_r2_std, 4),
        })

        if r2 > best_test_r2:
            best_test_r2 = r2
            best_name = name
            best_pipeline = pipe
            best_metrics = {
                "mae": round(mae, 2),
                "rmse": round(rmse, 2),
                "r2": round(r2, 4),
                "cv_r2_mean": round(cv_r2_mean, 4),
                "cv_r2_std": round(cv_r2_std, 4),
            }
            best_residuals = np.abs(y_test.values - preds)

    # Check existing baseline metadata
    meta_path = os.path.join(output_dir, "model_metadata.json")
    baseline_r2 = 0.0
    baseline_mae = 999.0
    if os.path.exists(meta_path):
        with open(meta_path, "r") as f:
            old_meta = json.load(f)
            baseline_r2 = float(old_meta.get("selected_metrics", {}).get("r2", 0.0))
            baseline_mae = float(old_meta.get("selected_metrics", {}).get("mae", 999.0))

    print(f"\n[AgriVision ML] Best Candidate: {best_name} (R2={best_metrics['r2']}, MAE={best_metrics['mae']}) vs Baseline (R2={baseline_r2}, MAE={baseline_mae})")

    # Conformal prediction interval calibration from out-of-fold / test residuals
    oof_preds = cross_val_predict(best_pipeline, X_train, y_train, cv=cv, n_jobs=-1)
    oof_abs_err = np.abs(y_train.values - oof_preds)
    q80_interval = float(np.quantile(oof_abs_err, 0.80))
    q90_interval = float(np.quantile(oof_abs_err, 0.90))
    residual_std = float(np.std(y_train.values - oof_preds))

    # Extract feature importances aggregated back to raw + engineered features
    col_tx = best_pipeline.named_steps["preprocessor"].named_steps["col_tx"]
    cat_encoder = col_tx.named_transformers_["cat"].named_steps["ohe"]
    encoded_cat_features = cat_encoder.get_feature_names_out(CATEGORICAL_FEATURES).tolist()
    all_num = RAW_NUMERICAL_FEATURES + ENGINEERED_FEATURES
    all_feature_names = all_num + encoded_cat_features

    regressor = best_pipeline.named_steps["regressor"]
    if hasattr(regressor, "feature_importances_"):
        importances = regressor.feature_importances_.tolist()
    else:
        importances = [1.0 / len(all_feature_names)] * len(all_feature_names)

    feature_importance_map = {}
    for feat in all_num:
        idx = all_feature_names.index(feat)
        feature_importance_map[feat] = round(float(importances[idx]), 4)
    for cat_feat in CATEGORICAL_FEATURES:
        cat_indices = [i for i, name in enumerate(all_feature_names) if name.startswith(f"{cat_feat}_")]
        feature_importance_map[cat_feat] = round(float(sum(importances[i] for i in cat_indices)), 4)

    # Regional benchmark from dataset
    regional_benchmark_q_acre = round(float(df[TARGET_COLUMN].mean()), 1)

    os.makedirs(output_dir, exist_ok=True)
    model_save_path = os.path.join(output_dir, "sugarcane_model.joblib")
    joblib.dump(best_pipeline, model_save_path)

    metadata = {
        "model_name": best_name,
        "model_version": "v2.0.0-sugarcane",
        "training_timestamp": datetime.datetime.now().isoformat(),
        "dataset_name": "Kaggle Sugarcane Dataset",
        "dataset_rows": len(df),
        "cleaning_report": cleaning_report,
        "target_variable": TARGET_COLUMN,
        "native_target_unit": "quintals/acre",
        "conversion_unit": "tonnes/ha",
        "conversion_factor": 0.247105,
        "regional_benchmark_q_acre": regional_benchmark_q_acre,
        "uncertainty": {
            "method": "5-Fold CV Out-of-Fold Conformal Quantile",
            "q80_margin_q_acre": round(q80_interval, 2),
            "q90_margin_q_acre": round(q90_interval, 2),
            "residual_std_q_acre": round(residual_std, 2),
        },
        "features": {
            "numerical": RAW_NUMERICAL_FEATURES,
            "engineered": ENGINEERED_FEATURES,
            "categorical": CATEGORICAL_FEATURES,
            "all_features": RAW_NUMERICAL_FEATURES + ENGINEERED_FEATURES + CATEGORICAL_FEATURES,
        },
        "model_comparisons": comparisons,
        "selected_metrics": best_metrics,
        "baseline_comparison": {
            "previous_r2": baseline_r2,
            "previous_mae": baseline_mae,
            "r2_delta": round(best_metrics["r2"] - baseline_r2, 4),
            "mae_delta": round(best_metrics["mae"] - baseline_mae, 2),
            "promoted": best_metrics["r2"] >= baseline_r2,
        },
        "feature_importances": feature_importance_map,
    }

    with open(meta_path, "w") as f:
        json.dump(metadata, f, indent=2)
    print(f"[AgriVision ML] Saved model + metadata v2.0.0 to {output_dir}")


if __name__ == "__main__":
    base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    csv_file = os.path.join(base_dir, "data", "sugarcane", "sugarcane_dataset.csv")
    models_dir = os.path.join(base_dir, "ml-service", "models")
    train_and_evaluate(csv_file, models_dir)
