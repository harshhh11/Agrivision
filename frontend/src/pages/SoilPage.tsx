import React from "react";
import { useFarm } from "../context/FarmContext";
import { useI18n } from "../i18n";
import { Sprout, Sliders, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

export const SoilPage: React.FC = () => {
  const { fields, selectedField } = useFarm();
  const { t } = useI18n();
  const activePlot = selectedField || fields[0] || null;

  return (
    <div className="min-h-screen bg-[#F8F8F6] text-[#111111] font-sans px-5 md:px-10 py-9 max-w-[1200px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 pb-6 border-b border-[#E4E4DF] gap-4">
        <div>
          <div className="flex items-center gap-2 mb-3 text-[11px] font-mono text-[#575753]">
            <Sprout className="w-3.5 h-3.5 text-[#1C3D2E]" strokeWidth={1.5} />
            <span>
              {t("demoBadge")} / {activePlot?.name}
            </span>
          </div>
          <h1 className="font-serif text-4xl md:text-5xl font-normal tracking-[-0.025em] text-[#111111]">
            {t("mySoilTitle")}
          </h1>
          <p className="text-[15px] text-[#575753] mt-2">
            {t("mySoilSubtitle")}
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

      {/* Unified 4-Column Soil Ledger */}
      <div className="bg-white border border-[#E4E4DF] rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E4E4DF] mb-8 overflow-hidden">
        <div className="p-6">
          <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86] block mb-3">
            {t("cardSoilStatus")}
          </span>
          <div className="text-2xl font-serif text-[#111111]">
            {activePlot?.soilType || "Black Soil"}
          </div>
          <p className="text-xs text-[#575753] mt-2 leading-relaxed">
            Rich black soil with high water and nutrient holding capacity.
          </p>
        </div>

        <div className="p-6">
          <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86] block mb-3">
            {t("soilNitrogen")}
          </span>
          <div className="text-3xl font-mono font-semibold text-[#1C3D2E]">
            {activePlot?.nitrogen || 240}{" "}
            <span className="text-xs font-normal text-[#575753]">kg/ha</span>
          </div>
          <p className="text-xs text-[#575753] mt-2 leading-relaxed">
            {t("soilNitrogenDesc")}
          </p>
        </div>

        <div className="p-6">
          <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86] block mb-3">
            {t("soilPhosphorus")}
          </span>
          <div className="text-3xl font-mono font-semibold text-[#111111]">
            {activePlot?.phosphorus || 80}{" "}
            <span className="text-xs font-normal text-[#575753]">kg/ha</span>
          </div>
          <p className="text-xs text-[#575753] mt-2 leading-relaxed">
            {t("soilPhosphorusDesc")}
          </p>
        </div>

        <div className="p-6">
          <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86] block mb-3">
            {t("soilPotassium")}
          </span>
          <div className="text-3xl font-mono font-semibold text-[#111111]">
            {activePlot?.potassium || 160}{" "}
            <span className="text-xs font-normal text-[#575753]">kg/ha</span>
          </div>
          <p className="text-xs text-[#575753] mt-2 leading-relaxed">
            {t("soilPotassiumDesc")}
          </p>
        </div>
      </div>

      {/* Practical Advice */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-[#E4E4DF]">
        <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86] block mb-2">
          Soil Health Guidance
        </span>
        <h2 className="font-serif text-2xl text-[#111111] mb-3">
          {t("actionSoilTitle")}
        </h2>
        <p className="text-[13px] text-[#575753] leading-relaxed mb-5 max-w-3xl">
          {t("actionSoilWhy")}
        </p>
        <div className="pt-4 border-t border-[#F0F0EC] flex items-center justify-between text-xs">
          <span className="text-[#575753]">
            Want to see how changing soil nutrients changes your expected crop?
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
