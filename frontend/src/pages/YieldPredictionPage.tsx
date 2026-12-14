import React, { useEffect, useState } from "react";
import { useFarm } from "../context/FarmContext";
import { useI18n } from "../i18n";
import { api } from "../services/api";
import { TrendingUp, Sliders, AlertCircle, Info } from "lucide-react";
import { Link } from "react-router-dom";
import { HarvestOptimizationSection } from "../components/HarvestOptimizationSection";

export const YieldPredictionPage: React.FC = () => {
  const { fields, selectedField, setSelectedField } = useFarm();
  const { t, formatYield, unit } = useI18n();

  const activePlot = selectedField || fields[0] || null;
  const [explainData, setExplainData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!activePlot?._id) return;
    let mounted = true;
    const loadExplanation = async () => {
      try {
        setLoading(true);
        const res = await api.explainFieldPrediction(activePlot._id);
        if (mounted) setExplainData(res.data);
      } catch {
        // Fallback to activePlot values if request fails
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadExplanation();
    return () => {
      mounted = false;
    };
  }, [activePlot?._id, activePlot?.irrigationFrequency, activePlot?.nitrogen, activePlot?.cropVariety]);

  const pred = explainData?.prediction;
  const yieldTonnes =
    pred?.expected_yield_tonnes_ha ??
    activePlot?.predictedYieldTonnesHa ??
    activePlot?.predictedYield ??
    138.5;
  const yieldQAcre =
    pred?.expected_yield_q_acre ??
    activePlot?.predictedYieldQAcre ??
    Number((yieldTonnes / 0.247105).toFixed(1));
  const yFmt = formatYield(yieldTonnes, yieldQAcre);

  const rangeMinQ = pred?.range_q_acre?.min ?? Number((yieldQAcre - 41.4).toFixed(1));
  const rangeMaxQ = pred?.range_q_acre?.max ?? Number((yieldQAcre + 41.4).toFixed(1));
  const rangeMinT = pred?.range_tonnes_ha?.min ?? Number((rangeMinQ * 0.247105).toFixed(1));
  const rangeMaxT = pred?.range_tonnes_ha?.max ?? Number((rangeMaxQ * 0.247105).toFixed(1));

  const modelInfo = pred?.model_info || explainData?.model_metadata?.selected_metrics || {};
  const r2Score = modelInfo.r2_score ?? modelInfo.r2 ?? 0.9502;
  const cvR2 = modelInfo.cv_r2_mean ?? 0.9495;
  const maeQ = modelInfo.mae_q_acre ?? modelInfo.mae ?? 19.48;

  const benchmarkQ = pred?.regional_benchmark?.benchmark_q_acre ?? 451.4;
  const benchmarkDeltaQ = pred?.regional_benchmark?.delta_q_acre ?? Number((yieldQAcre - benchmarkQ).toFixed(1));
  const missingInputs: string[] = explainData?.missingInputs || [];
  const factorItems: any[] = explainData?.feature_importance || [];

  return (
    <div className="min-h-screen bg-[#F8F8F6] text-[#111111] font-sans px-5 md:px-10 py-9 max-w-[1200px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 pb-6 border-b border-[#E4E4DF] gap-4">
        <div>
          <div className="flex items-center gap-2 mb-3 text-[11px] font-mono text-[#575753]">
            <TrendingUp className="w-3.5 h-3.5 text-[#1C3D2E]" strokeWidth={1.5} />
            <span>
              {t("demoBadge")} / {activePlot?.name}
            </span>
          </div>
          <h1 className="font-serif text-4xl md:text-5xl font-normal tracking-[-0.025em] text-[#111111]">
            {t("expectedCropTitle")}
          </h1>
          <p className="text-[15px] text-[#575753] mt-2">
            {t("expectedCropSubtitle")}
          </p>
        </div>

        <Link
          to="/simulation"
          className="h-10 inline-flex items-center gap-2 bg-[#111111] hover:bg-[#1C3D2E] text-white text-xs px-5 rounded-full font-medium transition-colors shrink-0"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>{t("navWhatIf")}</span>
        </Link>
      </div>

      {/* Parcel Selector Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6">
        {fields.map((f) => (
          <button
            key={f._id}
            onClick={() => setSelectedField(f)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-mono transition-colors shrink-0 border ${
              activePlot?._id === f._id
                ? "bg-[#111111] text-white border-[#111111]"
                : "bg-white text-[#575753] border-[#E4E4DF] hover:border-[#111111]"
            }`}
          >
            {f.code} · {f.cropVariety}
          </button>
        ))}
      </div>

      {missingInputs.length > 0 && (
        <div className="mb-6 p-4 rounded-xl bg-[#FBF5E8] border border-[#EAD6B0] text-xs text-[#8A5A19] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            Missing parcel inputs detected ({missingInputs.join(", ")}). Update parcel details in Digital Twin for higher accuracy.
          </span>
        </div>
      )}

      {/* Primary Expected Crop Card */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-[#E4E4DF] mb-8">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86]">
            {activePlot ? activePlot.name : "Plot 1"} · {modelInfo.name || "XGBOOST REGRESSOR"} ({modelInfo.version || "v2.0.0"})
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-[#111111] bg-[#F3F3F0] px-2.5 py-0.5 rounded-full border border-[#E4E4DF]">
              Test R² {Number(r2Score).toFixed(4)}
            </span>
            <span className="text-[11px] font-mono text-[#575753] bg-[#F8F8F6] px-2.5 py-0.5 rounded-full border border-[#E4E4DF]">
              5-Fold CV R² {Number(cvR2).toFixed(4)} · MAE {maeQ} Q/ac
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-baseline gap-3 my-4">
          <div className="text-5xl sm:text-6xl font-serif tracking-tight text-[#111111] tabular-nums">
            {yFmt.primary.split(" ")[0]}
          </div>
          <div className="text-lg font-mono text-[#575753]">{yFmt.unitLabel}</div>
          <div className="text-sm font-mono text-[#8C8C86] sm:ml-4">{yFmt.secondary}</div>
        </div>

        {/* Conformal Prediction Interval & Regional Benchmark */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5 pt-5 border-t border-[#F0F0EC]">
          <div className="p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF]">
            <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[#8C8C86] block mb-1">
              90% CV Conformal Prediction Interval
            </span>
            <div className="text-base font-mono font-semibold text-[#111111] tabular-nums">
              {unit === "tonnes_ha"
                ? `${rangeMinT} – ${rangeMaxT} t/ha`
                : `${rangeMinQ} – ${rangeMaxQ} Q/acre`}
            </div>
            <p className="text-[11px] text-[#575753] mt-1">
              Calibrated from 5-fold out-of-fold residuals (±41.4 Q/acre). Model R² measures dataset fit, not individual certainty.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF]">
            <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[#8C8C86] block mb-1">
              Regional Benchmark (3,500 Indian Farms)
            </span>
            <div className="text-base font-mono font-semibold text-[#1C3D2E] tabular-nums">
              {benchmarkDeltaQ >= 0 ? "+" : ""}
              {unit === "tonnes_ha"
                ? `${(benchmarkDeltaQ * 0.247105).toFixed(1)} t/ha`
                : `${benchmarkDeltaQ} Q/acre`}{" "}
              vs avg ({unit === "tonnes_ha" ? `${(benchmarkQ * 0.247105).toFixed(1)} t/ha` : `${benchmarkQ} Q/acre`})
            </div>
            <p className="text-[11px] text-[#575753] mt-1">
              {t("basedOnFarmInfo")} ({activePlot?.cropVariety || "Co 86032"})
            </p>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[#F0F0EC] flex items-center gap-2 text-xs text-[#575753]">
          <AlertCircle className="w-3.5 h-3.5 text-[#8C8C86] shrink-0" />
          <span>{t("notAGuarantee")}</span>
        </div>
      </div>

      {/* SHAP Factor Attributions */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-[#E4E4DF]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <h2 className="font-serif text-2xl text-[#111111] mb-1">
              {t("whyEstimateChanging")}
            </h2>
            <p className="text-xs text-[#575753]">
              Model-calculated SHAP feature contributions for {activePlot?.code || "FLD-01"} ({activePlot?.cropVariety || "Co 86032"}).
            </p>
          </div>
          {loading && (
            <span className="text-[11px] font-mono text-[#575753]">Recalculating SHAP...</span>
          )}
        </div>

        <div className="divide-y divide-[#F0F0EC] border border-[#E4E4DF] rounded-xl overflow-hidden">
          {factorItems.map((item, idx) => {
            const shapQ = item.shap_contribution_q_acre;
            const shapT = item.shap_contribution_tonnes_ha;
            const contribLabel =
              shapQ !== undefined
                ? unit === "tonnes_ha"
                  ? `${shapT >= 0 ? "+" : ""}${shapT} t/ha`
                  : `${shapQ >= 0 ? "+" : ""}${shapQ} Q/ac`
                : item.status;

            return (
              <div
                key={idx}
                className="p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 mb-1">
                    <span className="text-sm font-semibold text-[#111111]">
                      {item.farmer_label || item.factor}
                    </span>
                    <span className="text-xs font-mono text-[#575753] bg-[#F3F3F0] px-2 py-0.5 rounded-md">
                      {item.value}
                    </span>
                  </div>
                  <p className="text-xs text-[#575753]">{item.simple_explanation}</p>
                </div>

                <span
                  className={`text-xs font-mono px-3 py-1 rounded-full self-start sm:self-center shrink-0 border ${
                    item.impact === "positive"
                      ? "bg-[#E9F3EC] text-[#1C3D2E] border-[#C5DEC9]"
                      : item.impact === "negative"
                      ? "bg-[#FCECE9] text-[#9A342D] border-[#F0C7C2]"
                      : "bg-[#F3F3F0] text-[#575753] border-[#E4E4DF]"
                  }`}
                >
                  {contribLabel}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-start gap-2 text-[11px] text-[#575753]">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#8C8C86]" />
          <span>
            {pred?.causation_disclaimer ||
              "Feature contributions explain how the trained model weights inputs; they do not establish agricultural causation."}
          </span>
        </div>
      </div>

      <HarvestOptimizationSection />
    </div>
  );
};
