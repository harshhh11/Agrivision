import React from "react";
import { useFarm } from "../context/FarmContext";
import { useI18n } from "../i18n";
import { Droplets, Sliders, ArrowUpRight, CloudRain } from "lucide-react";
import { Link } from "react-router-dom";

export const WaterPage: React.FC = () => {
  const { fields, selectedField } = useFarm();
  const { t } = useI18n();
  const activePlot = selectedField || fields[0] || null;

  return (
    <div className="min-h-screen bg-[#F8F8F6] text-[#111111] font-sans px-5 md:px-10 py-9 max-w-[1200px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 pb-6 border-b border-[#E4E4DF] gap-4">
        <div>
          <div className="flex items-center gap-2 mb-3 text-[11px] font-mono text-[#575753]">
            <Droplets className="w-3.5 h-3.5 text-[#1C3D2E]" strokeWidth={1.5} />
            <span>
              {t("demoBadge")} / {activePlot?.name}
            </span>
          </div>
          <h1 className="font-serif text-4xl md:text-5xl font-normal tracking-[-0.025em] text-[#111111]">
            {t("cardWaterStatus")}
          </h1>
          <p className="text-[15px] text-[#575753] mt-2">
            {t("waterSubtitle") ||
              "Check your watering rounds and soil moisture."}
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

      {/* Unified 3-Column Water Ledger */}
      <div className="bg-white border border-[#E4E4DF] rounded-2xl grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E4E4DF] mb-8 overflow-hidden">
        <div className="p-6">
          <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86] block mb-3">
            {t("waterCondition")}
          </span>
          <div className="text-3xl font-serif text-[#1C3D2E]">
            {t("valAdequate")}
          </div>
          <p className="text-xs text-[#575753] mt-2">
            Average root-zone moisture:{" "}
            <strong className="font-mono text-[#111111]">35.2%</strong>
          </p>
        </div>

        <div className="p-6">
          <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86] block mb-3">
            {t("factorWater")}
          </span>
          <div className="text-3xl font-serif text-[#111111]">
            {t("waterTimes2")}
          </div>
          <p className="text-xs text-[#575753] mt-2">
            Drip / Furrow irrigation
          </p>
        </div>

        <div className="p-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86]">
              {t("factorRain")}
            </span>
            <CloudRain className="w-4 h-4 text-[#575753]" strokeWidth={1.5} />
          </div>
          <div className="text-3xl font-mono font-semibold text-[#111111]">
            {activePlot?.rainfallMm || 1280}{" "}
            <span className="text-xs font-normal text-[#575753]">mm</span>
          </div>
          <p className="text-xs text-[#575753] mt-2">
            Seasonal monsoon rainfall
          </p>
        </div>
      </div>

      {/* Practical Water Advice Card */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-[#E4E4DF]">
        <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86] block mb-2">
          Agronomic Guidance
        </span>
        <h2 className="font-serif text-2xl text-[#111111] mb-3">
          {t("actionWaterTitle")}
        </h2>
        <p className="text-[13px] text-[#575753] leading-relaxed mb-5 max-w-3xl">
          Sugarcane is in the active stalk elongation stage and requires steady
          water. Watering 2 to 3 times a week via drip or furrow ensures deep
          root penetration without waterlogging.
        </p>
        <div className="pt-4 border-t border-[#F0F0EC] flex items-center justify-between text-xs">
          <span className="text-[#575753]">
            Try changing your water frequency in What-If:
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
