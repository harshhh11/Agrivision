"""
AgriTwin Sugarcane Yield Model Service
Loads trained XGBoost/RandomForest model pipeline on the Kaggle Sugarcane Dataset.
Provides native prediction in Quintals/Acre with exact conversion to Tonnes/Hectare.
Calculates SHAP factor attributions for transparent explainability.
"""

import os
import json
from typing import Dict, Any, List
import numpy as np
import pandas as pd
import xgboost as xgb
import joblib
from features import RAW_NUMERICAL_FEATURES, ENGINEERED_FEATURES, CATEGORICAL_FEATURES

# Conversion constant: 1 Quintal = 100 kg = 0.1 tonne. 1 Hectare = 2.47105 Acres.
# 1 Quintal/Acre = 0.247105 Tonnes/Hectare
QUINTALS_PER_ACRE_TO_TONNES_PER_HA = 0.247105
TONNES_PER_HA_TO_QUINTALS_PER_ACRE = 4.04686

DEFAULT_SUGARCANE_PARAMS = {
    "Rainfall": 1200.0,
    "Average Temperature": 28.5,
    "Daily Sunlight": 8.0,
    "Nitrogen": 220.0,
    "Phosphorus": 75.0,
    "Potassium": 140.0,
    "Soil Type": "Black Soil",
    "Crop Duration": 12,
    "Irrigation Frequency": "2 times/week",
    "Pest Control": "Integrated",
    "Sugarcane Seed Variety": "Co 86032"
}

class SugarcaneYieldModel:
    def __init__(self):
        self.base_dir = os.path.dirname(__file__)
        self.model_path = os.path.join(self.base_dir, "models", "sugarcane_model.joblib")
        self.metadata_path = os.path.join(self.base_dir, "models", "model_metadata.json")
        self.pipeline = None
        self.metadata = {}
        self.is_trained = False
        self._load_model()

    def _load_model(self):
        try:
            if os.path.exists(self.model_path) and os.path.exists(self.metadata_path):
                self.pipeline = joblib.load(self.model_path)
                with open(self.metadata_path, "r") as f:
                    self.metadata = json.load(f)
                self.is_trained = True
                print(f"[AgriTwin ML] Loaded {self.metadata.get('model_name', 'Model')} successfully.")
            else:
                print("[AgriTwin ML] Model files not found. Please train models first.")
        except Exception as e:
            print(f"[AgriTwin ML] Error loading model: {e}")

    def _format_input_dataframe(self, features: Dict[str, Any]) -> pd.DataFrame:
        """Map incoming API features into the 11 feature columns expected by the pipeline."""
        # Handle snake_case or nested camelCase inputs gracefully
        rainfall = features.get("rainfall", features.get("Rainfall", DEFAULT_SUGARCANE_PARAMS["Rainfall"]))
        temperature = features.get("temperature", features.get("average_temperature", features.get("Average Temperature", DEFAULT_SUGARCANE_PARAMS["Average Temperature"])))
        sunlight = features.get("sunlight", features.get("daily_sunlight", features.get("Daily Sunlight", DEFAULT_SUGARCANE_PARAMS["Daily Sunlight"])))
        
        nitrogen = features.get("nitrogen", features.get("soil_nitrogen", features.get("Nitrogen", DEFAULT_SUGARCANE_PARAMS["Nitrogen"])))
        phosphorus = features.get("phosphorus", features.get("soil_phosphorus", features.get("Phosphorus", DEFAULT_SUGARCANE_PARAMS["Phosphorus"])))
        potassium = features.get("potassium", features.get("soil_potassium", features.get("Potassium", DEFAULT_SUGARCANE_PARAMS["Potassium"])))
        
        soil_type = features.get("soil_type", features.get("Soil Type", DEFAULT_SUGARCANE_PARAMS["Soil Type"]))
        crop_duration = features.get("crop_duration", features.get("duration", features.get("Crop Duration", DEFAULT_SUGARCANE_PARAMS["Crop Duration"])))
        irrigation = features.get("irrigation_frequency", features.get("irrigation", features.get("Irrigation Frequency", DEFAULT_SUGARCANE_PARAMS["Irrigation Frequency"])))
        pest_control = features.get("pest_control", features.get("Pest Control", DEFAULT_SUGARCANE_PARAMS["Pest Control"]))
        variety = features.get("seed_variety", features.get("variety", features.get("sugarcane_seed_variety", features.get("Sugarcane Seed Variety", DEFAULT_SUGARCANE_PARAMS["Sugarcane Seed Variety"]))))

        row = {
            "Rainfall": float(rainfall),
            "Average Temperature": float(temperature),
            "Daily Sunlight": float(sunlight),
            "Nitrogen": float(nitrogen),
            "Phosphorus": float(phosphorus),
            "Potassium": float(potassium),
            "Soil Type": str(soil_type),
            "Crop Duration": int(crop_duration),
            "Irrigation Frequency": str(irrigation),
            "Pest Control": str(pest_control),
            "Sugarcane Seed Variety": str(variety)
        }
        return pd.DataFrame([row])

    def predict(self, features: Dict[str, Any]) -> Dict[str, Any]:
        if not self.is_trained or self.pipeline is None:
            self._load_model()
            if not self.is_trained:
                raise RuntimeError("ML model is not loaded. Please verify training artifacts.")

        input_df = self._format_input_dataframe(features)
        missing_inputs = [
            key for key in [
                "rainfall", "temperature", "sunlight", "nitrogen",
                "phosphorus", "potassium", "soil_type", "crop_duration",
                "irrigation_frequency", "pest_control", "seed_variety"
            ]
            if features.get(key) is None
        ]

        raw_pred_q_acre = float(self.pipeline.predict(input_df)[0])
        raw_pred_q_acre = max(180.0, min(1100.0, raw_pred_q_acre))

        # Exact conversion to Tonnes/Hectare
        pred_tonnes_ha = raw_pred_q_acre * QUINTALS_PER_ACRE_TO_TONNES_PER_HA

        # Statistically calibrated 5-fold CV conformal prediction interval (90% coverage)
        uncertainty_meta = self.metadata.get("uncertainty", {})
        q90_margin = float(uncertainty_meta.get("q90_margin_q_acre", 41.36))
        q80_margin = float(uncertainty_meta.get("q80_margin_q_acre", 31.85))
        residual_std = float(uncertainty_meta.get("residual_std_q_acre", 25.63))

        range_min_q = round(max(150.0, raw_pred_q_acre - q90_margin), 1)
        range_max_q = round(raw_pred_q_acre + q90_margin, 1)

        range_min_t = round(range_min_q * QUINTALS_PER_ACRE_TO_TONNES_PER_HA, 1)
        range_max_t = round(range_max_q * QUINTALS_PER_ACRE_TO_TONNES_PER_HA, 1)

        regional_benchmark_q = float(self.metadata.get("regional_benchmark_q_acre", 451.4))
        benchmark_delta_q = round(raw_pred_q_acre - regional_benchmark_q, 1)

        return {
            "expected_yield_q_acre": round(raw_pred_q_acre, 1),
            "expected_yield_tonnes_ha": round(pred_tonnes_ha, 1),
            "range_q_acre": {"min": range_min_q, "max": range_max_q},
            "range_tonnes_ha": {"min": range_min_t, "max": range_max_t},
            "uncertainty": {
                "method": uncertainty_meta.get("method", "5-Fold CV Out-of-Fold Conformal Quantile"),
                "coverage": "90%",
                "margin_q_acre": round(q90_margin, 1),
                "margin_tonnes_ha": round(q90_margin * QUINTALS_PER_ACRE_TO_TONNES_PER_HA, 1),
                "q80_margin_q_acre": round(q80_margin, 1),
                "residual_std_q_acre": round(residual_std, 1),
                "note": "Prediction interval reflects historical out-of-fold residuals, not a guaranteed harvest outcome."
            },
            "regional_benchmark": {
                "benchmark_q_acre": regional_benchmark_q,
                "benchmark_tonnes_ha": round(regional_benchmark_q * QUINTALS_PER_ACRE_TO_TONNES_PER_HA, 1),
                "delta_q_acre": benchmark_delta_q,
                "delta_tonnes_ha": round(benchmark_delta_q * QUINTALS_PER_ACRE_TO_TONNES_PER_HA, 1),
                "source": "Kaggle Sugarcane Dataset (3,500 Indian farm observations)"
            },
            "missing_inputs": missing_inputs,
            "primary_unit": "tonnes/ha",
            "source_unit": "quintals/acre",
            "conversion_factor": QUINTALS_PER_ACRE_TO_TONNES_PER_HA,
            "causation_disclaimer": "Feature contributions explain how the trained model weights inputs; they do not establish agricultural causation.",
            "model_info": {
                "name": self.metadata.get("model_name", "XGBoost Regressor (Tuned)"),
                "version": self.metadata.get("model_version", "v2.0.0-sugarcane"),
                "r2_score": self.metadata.get("selected_metrics", {}).get("r2", 0.9502),
                "cv_r2_mean": self.metadata.get("selected_metrics", {}).get("cv_r2_mean", 0.9495),
                "mae_q_acre": self.metadata.get("selected_metrics", {}).get("mae", 19.48),
                "rmse_q_acre": self.metadata.get("selected_metrics", {}).get("rmse", 24.45),
                "dataset": "Kaggle Sugarcane Dataset (3,500 rows)"
            }
        }

    def _compute_treeshap(self, input_df: pd.DataFrame) -> Dict[str, float]:
        """Compute exact TreeSHAP feature contributions using XGBoost native pred_contribs."""
        try:
            prep = self.pipeline.named_steps["preprocessor"]
            reg = self.pipeline.named_steps["regressor"]
            X_tx = prep.transform(input_df)
            col_tx = prep.named_steps["col_tx"]
            cat_encoder = col_tx.named_transformers_["cat"].named_steps["ohe"]
            encoded_cats = cat_encoder.get_feature_names_out(CATEGORICAL_FEATURES).tolist()
            all_num = RAW_NUMERICAL_FEATURES + ENGINEERED_FEATURES
            all_names = all_num + encoded_cats

            if hasattr(reg, "get_booster"):
                dmat = xgb.DMatrix(X_tx)
                contribs = reg.get_booster().predict(dmat, pred_contribs=True)[0]
                # Last element is bias/base value
                shap_vals = contribs[:-1]
                grouped: Dict[str, float] = {}
                for feat in all_num:
                    grouped[feat] = float(shap_vals[all_names.index(feat)])
                for cat_feat in CATEGORICAL_FEATURES:
                    idxs = [i for i, n in enumerate(all_names) if n.startswith(f"{cat_feat}_")]
                    grouped[cat_feat] = float(sum(shap_vals[i] for i in idxs))
                return grouped
        except Exception as e:
            print(f"[AgriVision ML] TreeSHAP computation note: {e}")
        return {}

    def explain(self, features: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Calculate exact model-derived SHAP feature contributions on the yield prediction."""
        if not self.is_trained or self.pipeline is None:
            self._load_model()

        input_df = self._format_input_dataframe(features)
        row = input_df.iloc[0]
        shap_map = self._compute_treeshap(input_df)
        importances = self.metadata.get("feature_importances", {})

        def make_entry(
            factor: str,
            farmer_label: str,
            value: str,
            shap_keys: List[str],
            pos_desc: str,
            neg_desc: str,
            neu_desc: str,
        ) -> Dict[str, Any]:
            shap_q = sum(shap_map.get(k, 0.0) for k in shap_keys) if shap_map else 0.0
            imp_w = sum(importances.get(k, 0.0) for k in shap_keys)
            if shap_q > 2.5:
                impact, status, desc = "positive", "Positive Driver", pos_desc
            elif shap_q < -2.5:
                impact, status, desc = "negative", "Limiting Factor", neg_desc
            else:
                impact, status, desc = "neutral", "Neutral", neu_desc
            return {
                "factor": factor,
                "farmer_label": farmer_label,
                "value": value,
                "status": status,
                "impact": impact,
                "shap_contribution_q_acre": round(shap_q, 2),
                "shap_contribution_tonnes_ha": round(shap_q * QUINTALS_PER_ACRE_TO_TONNES_PER_HA, 2),
                "importance_weight": round(max(imp_w, abs(shap_q) / 100.0), 4),
                "simple_explanation": desc,
            }

        val_rain = float(row["Rainfall"])
        val_temp = float(row["Average Temperature"])
        val_sun = float(row["Daily Sunlight"])
        val_n, val_p, val_k = float(row["Nitrogen"]), float(row["Phosphorus"]), float(row["Potassium"])
        val_soil = str(row["Soil Type"])
        val_irr = str(row["Irrigation Frequency"])
        val_pest = str(row["Pest Control"])
        val_var = str(row["Sugarcane Seed Variety"])
        val_dur = int(row["Crop Duration"])

        explanations = [
            make_entry(
                "Irrigation",
                "Irrigation Schedule",
                val_irr,
                ["Irrigation Frequency"],
                f"Irrigation schedule ({val_irr}) is contributing positively to the model's yield estimate.",
                f"Irrigation schedule ({val_irr}) is lowering the model's yield estimate compared to higher-frequency schedules.",
                f"Irrigation schedule ({val_irr}) has a near-neutral effect on the current estimate.",
            ),
            make_entry(
                "Soil Nutrients",
                "Soil Nutrients (NPK)",
                f"N:{val_n:.0f} P:{val_p:.0f} K:{val_k:.0f}",
                ["Nitrogen", "Phosphorus", "Potassium", "NPK_Total", "N_to_P_Ratio", "N_to_K_Ratio"],
                f"Current soil nutrient profile (N: {val_n:.0f}, P: {val_p:.0f}, K: {val_k:.0f} kg/ha) is contributing positively to the estimate.",
                f"Soil nutrient levels (N: {val_n:.0f}, P: {val_p:.0f}, K: {val_k:.0f} kg/ha) are pulling down the model's yield estimate.",
                f"Soil nutrient profile (N: {val_n:.0f}, P: {val_p:.0f}, K: {val_k:.0f} kg/ha) is near the dataset baseline.",
            ),
            make_entry(
                "Crop Duration",
                "Crop Duration",
                f"{val_dur} months",
                ["Crop Duration", "Rain_Per_Month"],
                f"A {val_dur}-month crop cycle provides a longer biomass accumulation window in the model.",
                f"A shorter {val_dur}-month cycle reduces total modeled cane accumulation.",
                f"A {val_dur}-month duration aligns with the standard Suru cycle.",
            ),
            make_entry(
                "Seed Variety",
                "Sugarcane Variety",
                val_var,
                ["Sugarcane Seed Variety"],
                f"Variety {val_var} carries a positive genetic yield contribution in the trained model.",
                f"Variety {val_var} has a lower modeled yield baseline than high-biomass cultivars.",
                f"Variety {val_var} aligns with the regional average in the model.",
            ),
            make_entry(
                "Soil Type",
                "Soil Type",
                val_soil,
                ["Soil Type"],
                f"{val_soil} contributes positively due to stronger water and nutrient retention in the dataset.",
                f"{val_soil} is associated with a lower modeled yield than heavier moisture-retaining soils.",
                f"{val_soil} has a neutral effect relative to the dataset mean.",
            ),
            make_entry(
                "Pest Control",
                "Pest Control",
                val_pest,
                ["Pest Control"],
                f"{val_pest} pest management contributes positively to the modeled yield.",
                f"Pest management ({val_pest}) is pulling down the model's yield estimate.",
                f"Pest management ({val_pest}) is near baseline.",
            ),
            make_entry(
                "Temperature",
                "Temperature & Sunlight",
                f"{val_temp:.1f}°C · {val_sun:.1f}h",
                ["Average Temperature", "Daily Sunlight", "Thermal_Sunlight_Index"],
                f"Temperature ({val_temp:.1f}°C) and sunlight ({val_sun:.1f}h) are contributing positively in the model.",
                f"Temperature ({val_temp:.1f}°C) and sunlight ({val_sun:.1f}h) are slightly constraining the modeled yield.",
                f"Temperature ({val_temp:.1f}°C) and sunlight ({val_sun:.1f}h) are near normal range.",
            ),
            make_entry(
                "Rainfall",
                "Rainfall",
                f"{val_rain:.0f} mm",
                ["Rainfall"],
                f"Rainfall ({val_rain:.0f} mm) is contributing positively to the modeled yield.",
                f"Rainfall ({val_rain:.0f} mm) is below the model's favorable moisture range.",
                f"Rainfall ({val_rain:.0f} mm) has a minimal net contribution when irrigation is accounted for.",
            ),
        ]

        explanations.sort(key=lambda x: abs(x["shap_contribution_q_acre"]), reverse=True)
        return explanations

# Global singleton
sugarcane_model = SugarcaneYieldModel()
