import React from "react";
import { useFarm } from "../context/FarmContext";
import { useI18n } from "../i18n";
import { Sprout, CheckCircle2, Droplets, Sun, Activity } from "lucide-react";
import { SatelliteStressSection } from "../components/SatelliteStressSection";

export const CropHealthPage: React.FC = () => {
  const { fields, selectedField, setSelectedField } = useFarm();
  const { t, translateFrequency } = useI18n();
  const activePlot = selectedField || fields[0] || null;

  const stages = [
    { name: t("stageGermination"), active: false, done: true },
    { name: t("stageTillering"), active: false, done: true },
    { name: t("stageGrandGrowth"), active: true, done: false },
    { name: t("stageRipening"), active: false, done: false },
  ];

  return (
    <div className="min-h-screen bg-[#F8F8F6] text-[#111111] font-sans px-5 md:px-10 py-9 max-w-[1380px] mx-auto">
      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 pb-6 border-b border-[#E4E4DF] gap-4">
        <div>
          <div className="flex items-center gap-2 mb-3 text-[11px] font-mono text-[#575753]">
            <Sprout className="w-3.5 h-3.5 text-[#1C3D2E]" strokeWidth={1.5} />
            <span>
              {t("demoBadge")} / {activePlot?.name}
            </span>
          </div>
          <h1 className="font-serif text-4xl md:text-5xl font-normal tracking-[-0.025em] text-[#111111]">
            {t("myCropTitle")}
          </h1>
          <p className="text-[15px] text-[#575753] mt-2">
            {t("myCropSubtitle")}
          </p>
        </div>

        {/* Plot Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(fields || []).map((plot) => (
            <button
              key={plot._id}
              onClick={() => setSelectedField(plot)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                activePlot?._id === plot._id
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#575753] border border-[#E4E4DF] hover:text-[#111111]"
              }`}
            >
              <span className="font-mono mr-1 opacity-75">{plot.code}</span>
              {plot.cropVariety.split(" ")[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Unified 4-Column Architectural Metric Ledger */}
      <div className="bg-white border border-[#E4E4DF] rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E4E4DF] mb-8 overflow-hidden">
        <div className="p-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86]">
              {t("cropGreenness")}
            </span>
            <Activity className="w-4 h-4 text-[#575753]" strokeWidth={1.5} />
          </div>
          <div className="text-3xl font-serif text-[#1C3D2E]">
            {t("valGood")}
          </div>
          <p className="text-xs text-[#575753] mt-2 leading-relaxed">
            {t("cropGreennessDesc")}
          </p>
          <span className="text-[11px] text-[#8C8C86] font-mono mt-4 block">
            NDVI 0.84 · {t("demoBadge")}
          </span>
        </div>

        <div className="p-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86]">
              {t("cropGrowth")}
            </span>
            <Sprout className="w-4 h-4 text-[#575753]" strokeWidth={1.5} />
          </div>
          <div className="text-2xl font-semibold tracking-tight text-[#111111]">
            {t("stageGrandGrowth").split("(")[0]}
          </div>
          <p className="text-xs text-[#575753] mt-2 leading-relaxed">
            {activePlot?.cropDurationMonths || 14} months · {activePlot?.cropVariety}
          </p>
          <span className="text-[11px] text-[#8C8C86] mt-4 block">
            {t("stageGrowthDesc")}
          </span>
        </div>

        <div className="p-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86]">
              {t("waterCondition")}
            </span>
            <Droplets className="w-4 h-4 text-[#575753]" strokeWidth={1.5} />
          </div>
          <div className="text-3xl font-serif text-[#111111]">
            {t("valAdequate")}
          </div>
          <p className="text-xs text-[#575753] mt-2 leading-relaxed">
            35.2% {t("rootZoneMoisture")} (
            {translateFrequency(
              activePlot?.irrigationFrequency || "2 times/week"
            )}
            )
          </p>
          <span className="text-[11px] text-[#8C8C86] mt-4 block">
            {t("rootMoistureSufficient")}
          </span>
        </div>

        <div className="p-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86]">
              {t("sunlightWeather")}
            </span>
            <Sun className="w-4 h-4 text-[#575753]" strokeWidth={1.5} />
          </div>
          <div className="text-2xl font-mono font-semibold text-[#111111]">
            29.5°C · 8.4h
          </div>
          <p className="text-xs text-[#575753] mt-2 leading-relaxed">
            {t("optimalSunshine")}
          </p>
          <span className="text-[11px] text-[#8C8C86] mt-4 block">
            {t("agroClimaticZone")}
          </span>
        </div>
      </div>

      {/* Crop Growth Stage Timeline */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-[#E4E4DF]">
        <h2 className="font-serif text-2xl text-[#111111] mb-1">
          {t("cropStage")}
        </h2>
        <p className="text-xs text-[#575753] mb-6">
          {t("caneActiveStalkStage")}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
          {stages.map((st, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-xl border ${
                st.active
                  ? "bg-[#111111] border-[#111111] text-white"
                  : st.done
                  ? "bg-[#F8F8F6] border-[#E4E4DF] text-[#575753]"
                  : "bg-white border-[#E4E4DF] text-[#8C8C86]"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-mono">0{idx + 1}</span>
                {st.done && (
                  <CheckCircle2 className="w-4 h-4 text-[#1C3D2E]" />
                )}
                {st.active && (
                  <span className="text-[10px] font-mono uppercase tracking-wider text-white/80">
                    Active
                  </span>
                )}
              </div>
              <div className="text-sm font-medium">{st.name}</div>
            </div>
          ))}
        </div>
      </div>

      <SatelliteStressSection />
    </div>
  );
};
