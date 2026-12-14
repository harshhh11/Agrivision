import React from "react";
import { useFarm } from "../context/FarmContext";
import { useI18n } from "../i18n";
import { TrendingUp, Sliders, ArrowUpRight, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";

export const YieldPredictionPage: React.FC = () => {
  const { fields, selectedField } = useFarm();
  const { t, formatYield } = useI18n();

  const activePlot = selectedField || fields[0] || null;

  const yieldTonnes =
    activePlot?.predictedYieldTonnesHa || activePlot?.predictedYield || 138.5;
  const yieldQAcre =
    activePlot?.predictedYieldQAcre ||
    Number((yieldTonnes / 0.247105).toFixed(1));
  const yFmt = formatYield(yieldTonnes, yieldQAcre);

  const factorItems = [
    {
      name: t("factorRain"),
      value: `${activePlot?.rainfallMm || 1280} mm`,
      status: t("valGood"),
      isGood: true,
      note: "Rain is suitable for sugarcane growth.",
    },
    {
      name: t("factorWater"),
      value: activePlot?.irrigationFrequency || "2 times/week",
      status: t("valGood"),
      isGood: true,
      note: "Regular watering keeps roots active.",
    },
    {
      name: t("factorSoil"),
      value: `${activePlot?.soilType || "Black Soil"} (N: ${
        activePlot?.nitrogen || 240
      })`,
      status: t("valGood"),
      isGood: true,
      note: "Good soil nutrients for stem formation.",
    },
    {
      name: t("factorTemp"),
      value: `${activePlot?.temperatureC || 29.5}°C`,
      status: t("valGood"),
      isGood: true,
      note: "Warm weather supports fast elongation.",
    },
    {
      name: t("factorPest"),
      value: activePlot?.pestControl || "Integrated",
      status: t("valCheck"),
      isGood: false,
      note: "Inspect lower stalks for borer activity.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8F8F6] text-[#111111] font-sans px-5 md:px-10 py-9 max-w-[1200px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 pb-6 border-b border-[#E4E4DF] gap-4">
        <div>
          <div className="flex items-center gap-2 mb-3 text-[11px] font-mono text-[#575753]">
            <TrendingUp
              className="w-3.5 h-3.5 text-[#1C3D2E]"
              strokeWidth={1.5}
            />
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

      {/* Primary Expected Crop Card */}
      <div className="bg-white p-8 rounded-2xl border border-[#E4E4DF] mb-8">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86]">
            {activePlot ? activePlot.name : "Plot 1"} · XGBOOST FORECAST
          </span>
          <span className="text-[11px] font-mono text-[#111111] bg-[#F3F3F0] px-2.5 py-0.5 rounded-full border border-[#E4E4DF]">
            R² 0.9402
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-baseline gap-3 my-4">
          <div className="text-5xl sm:text-6xl font-serif tracking-tight text-[#111111] tabular-nums">
            {yFmt.primary.split(" ")[0]}
          </div>
          <div className="text-lg font-mono text-[#575753]">
            {yFmt.unitLabel}
          </div>
          <div className="text-sm font-mono text-[#8C8C86] sm:ml-4">
            {yFmt.secondary}
          </div>
        </div>

        <p className="text-sm text-[#575753] mt-2">
          {t("basedOnFarmInfo")} ({activePlot?.cropVariety || "Co 86032"})
        </p>

        <div className="mt-6 pt-4 border-t border-[#F0F0EC] flex items-center gap-2 text-xs text-[#575753]">
          <AlertCircle className="w-3.5 h-3.5 text-[#8C8C86] shrink-0" />
          <span>{t("notAGuarantee")}</span>
        </div>
      </div>

      {/* SHAP Factor Attributions */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-[#E4E4DF]">
        <h2 className="font-serif text-2xl text-[#111111] mb-1">
          {t("whyEstimateChanging")}
        </h2>
        <p className="text-xs text-[#575753] mb-6">
          Here is what is helping your crop grow or what needs checking:
        </p>

        <div className="divide-y divide-[#F0F0EC] border border-[#E4E4DF] rounded-xl overflow-hidden">
          {factorItems.map((item, idx) => (
            <div
              key={idx}
              className="p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2.5 mb-1">
                  <span className="text-sm font-semibold text-[#111111]">
                    {item.name}
                  </span>
                  <span className="text-xs text-[#575753] font-mono">
                    {item.value}
                  </span>
                </div>
                <p className="text-xs text-[#575753]">{item.note}</p>
              </div>

              <div className="shrink-0">
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-medium border ${
                    item.isGood
                      ? "bg-[#F3F3F0] text-[#1C3D2E] border-[#E4E4DF]"
                      : "bg-amber-50 text-amber-900 border-amber-200"
                  }`}
                >
                  {item.status}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-4 border-t border-[#F0F0EC] flex items-center justify-between text-xs">
          <span className="text-[#575753]">
            Want to see how changing these values changes your crop?
          </span>
          <Link
            to="/simulation"
            className="font-semibold text-[#111111] hover:underline inline-flex items-center gap-1"
          >
            <span>{t("navWhatIf")}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};
