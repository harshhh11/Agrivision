import React, { useState } from "react";
import { useFarm } from "../context/FarmContext";
import { useI18n } from "../i18n";
import { DigitalTwinMap } from "../components/DigitalTwinMap";
import { DigitalTwin3D } from "../components/DigitalTwin3D";
import { FieldDetailModal } from "../components/FieldDetailModal";
import { Field } from "../types";
import { HelpCircle, Edit3, ArrowRight, CheckCircle2, AlertCircle, Box, Map } from "lucide-react";
import { Link } from "react-router-dom";

export const DigitalTwinPage: React.FC = () => {
  const { farm, fields, selectedField, setSelectedField } = useFarm();
  const { t, formatYield, formatArea, translateCropStage, translateSoilType, translateFrequency } = useI18n();
  const [activeInspectorField, setActiveInspectorField] = useState<Field | null>(null);
  const [viewMode, setViewMode] = useState<"3d" | "map">("3d");

  const activeField = selectedField || fields[0] || null;
  const yieldFormatted = activeField
    ? formatYield(
        activeField.predictedYieldTonnesHa || activeField.predictedYield || 139.6,
        activeField.predictedYieldQAcre || 565.0
      )
    : { primary: "139.6 tonnes/ha", secondary: "(565 quintals/acre)", unitLabel: "tonnes/ha" };

  return (
    <div className="w-full min-h-[calc(100vh-65px)] bg-[#F8F8F6] text-[#111111] font-sans px-4 sm:px-6 lg:px-8 py-6 flex flex-col">
      
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-[#E4E4DF] shrink-0">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono text-[#575753] mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#1C3D2E]" />
            <span className="font-medium text-[#111111]">{t("demoBadge")}</span>
            <span className="text-[#D4D4CE]">/</span>
            <span>{farm?.totalAreaHa || 12.5} {t("hectares")} ({farm?.village || "Shirol, Kolhapur"})</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-[-0.025em] text-[#111111]">
            {t("navMyFarm")}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* 3D Twin vs Satellite Map Mode Switcher */}
          <div className="inline-flex items-center bg-white border border-[#E4E4DF] p-0.5 rounded-full text-xs">
            <button
              onClick={() => setViewMode("3d")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-medium transition-colors ${
                viewMode === "3d"
                  ? "bg-[#1B4332] text-white"
                  : "text-[#575753] hover:text-[#111111]"
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>3D Twin</span>
            </button>
            <button
              onClick={() => setViewMode("map")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-medium transition-colors ${
                viewMode === "map"
                  ? "bg-[#1B4332] text-white"
                  : "text-[#575753] hover:text-[#111111]"
              }`}
            >
              <Map className="w-3.5 h-3.5" />
              <span>Satellite Map</span>
            </button>
          </div>

          <Link
            to="/simulation"
            className="inline-flex items-center gap-1.5 bg-white border border-[#E4E4DF] text-[#111111] text-xs px-4 py-2 rounded-full font-medium hover:bg-[#F3F3F0] transition-colors"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#575753]" />
            <span>{t("navWhatIf")}</span>
          </Link>

          <Link
            to="/recommendations"
            className="inline-flex items-center gap-1.5 bg-[#111111] text-white text-xs px-4 py-2 rounded-full font-medium hover:bg-[#1C3D2E] transition-colors"
          >
            <span>{t("navWhatShouldIDo")}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Main 2-Column Application Layout */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_420px] gap-5 items-start">
        
        {/* ==================================================
            LEFT COLUMN: 3D Digital Twin / Satellite Map
            ================================================== */}
        <div className="w-full h-[460px] sm:h-[520px] lg:h-[calc(100vh-160px)] min-h-[460px] lg:min-h-[580px]">
          {viewMode === "3d" ? (
            <DigitalTwin3D
              fields={fields}
              selectedField={selectedField}
              onSelectField={(f) => {
                setSelectedField(f);
                setActiveInspectorField(f);
              }}
            />
          ) : (
            <DigitalTwinMap
              fields={fields}
              selectedField={selectedField}
              onSelectField={(f) => {
                setSelectedField(f);
                setActiveInspectorField(f);
              }}
              showLayerSelector={true}
            />
          )}
        </div>

        {/* ==================================================
            RIGHT COLUMN: Architectural Field Inspector
            ================================================== */}
        <div className="w-full lg:max-h-[calc(100vh-160px)] lg:overflow-y-auto bg-white border border-[#E4E4DF] rounded-2xl p-5 md:p-6 flex flex-col justify-between space-y-5">
          
          <div className="space-y-4">
            {/* Quick Plot Selector Tabs */}
            <div className="flex items-center gap-1 bg-[#F3F3F0] p-1 rounded-xl border border-[#E4E4DF]">
              {fields.map((f) => {
                const isSel = activeField?._id === f._id;
                return (
                  <button
                    key={f._id}
                    onClick={() => {
                      setSelectedField(f);
                      setActiveInspectorField(f);
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-[11px] font-mono font-semibold transition-colors ${
                      isSel
                        ? "bg-white text-[#111111] shadow-brand-sm"
                        : "text-[#575753] hover:text-[#111111]"
                    }`}
                  >
                    {f.code}
                  </button>
                );
              })}
            </div>

            {/* Panel Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#E4E4DF]">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86] block">
                  {t("demoBadge")}
                </span>
                <h2 className="font-serif text-xl text-[#111111] tracking-tight">
                  {activeField ? activeField.name : t("navMyFarm")}
                </h2>
              </div>
              <span className="text-[11px] font-mono bg-[#F3F3F0] text-[#111111] border border-[#E4E4DF] px-2.5 py-1 rounded-full font-semibold">
                {activeField?.code || "FLD-01"}
              </span>
            </div>

            {activeField ? (
              <>
                {/* Field Overview Specs */}
                <div className="flex items-center justify-between text-xs text-[#575753] bg-[#F8F8F6] px-3.5 py-2.5 rounded-xl border border-[#E4E4DF]">
                  <div>
                    <span className="text-[10px] font-mono text-[#8C8C86] uppercase block">{t("sugarcaneCrop")}</span>
                    <span className="font-semibold text-[#111111]">{activeField.cropVariety || "Co 86032"}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-mono text-[#8C8C86] uppercase block">{t("hectares")}</span>
                    <span className="font-mono font-semibold text-[#111111]">{formatArea(activeField.areaHa, activeField.areaAcres)}</span>
                  </div>
                </div>

                {/* Expected Crop Card (Heritage Forest Brand Card) */}
                <div className="p-5 rounded-2xl bg-[#1B4332] text-white">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-mono tracking-[0.12em] text-white/70 uppercase">
                      {t("cardExpectedCrop")}
                    </span>
                    <span className="text-[10px] font-mono bg-white/15 text-white px-2 py-0.5 rounded-full">
                      XGBoost
                    </span>
                  </div>
                  <div className="text-3xl font-serif text-white tracking-tight tabular-nums">
                    {yieldFormatted.primary}
                  </div>
                  <span className="text-xs font-mono text-white/75 mt-1 block">
                    {yieldFormatted.secondary}
                  </span>
                </div>

                {/* Live NPK & Moisture Bar Strip */}
                <div className="p-3.5 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF] grid grid-cols-4 gap-2 text-center">
                  <div>
                    <span className="text-[10px] font-mono text-[#8C8C86] block">N</span>
                    <span className="text-xs font-mono font-semibold text-[#1B4332]">{activeField.nitrogen || 240}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-[#8C8C86] block">P</span>
                    <span className="text-xs font-mono font-semibold text-[#1E5266]">{activeField.phosphorus || 80}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-[#8C8C86] block">K</span>
                    <span className="text-xs font-mono font-semibold text-[#B86B2B]">{activeField.potassium || 160}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-[#8C8C86] block">H₂O</span>
                    <span className="text-xs font-mono font-semibold text-[#1E5266]">{(activeField.currentSoilMoisture || 34.2).toFixed(0)}%</span>
                  </div>
                </div>

                {/* Detailed Status Grid */}
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  {/* Crop Growth */}
                  <div className="p-3 rounded-xl bg-neutral-50 border border-[#EBEBEB]">
                    <span className="text-[10px] font-medium text-[#777777] uppercase block">{t("cropGrowth")}</span>
                    <span className="font-semibold text-neutral-900 mt-0.5 block truncate">
                      {translateCropStage(activeField.cropStage || "Grand Growth")}
                    </span>
                  </div>

                  {/* Water Condition */}
                  <div className="p-3 rounded-xl bg-neutral-50 border border-[#EBEBEB]">
                    <span className="text-[10px] font-medium text-[#777777] uppercase block">{t("cardWaterStatus")}</span>
                    <span className="font-semibold text-neutral-900 mt-0.5 block truncate">
                      {translateFrequency(activeField.irrigationFrequency || "3 times/week")}
                    </span>
                  </div>

                  {/* Soil Type */}
                  <div className="p-3 rounded-xl bg-neutral-50 border border-[#EBEBEB]">
                    <span className="text-[10px] font-medium text-[#777777] uppercase block">{t("cardSoilStatus")}</span>
                    <span className="font-semibold text-neutral-900 mt-0.5 block truncate">
                      {translateSoilType(activeField.soilType || "Black Soil")}
                    </span>
                  </div>

                  {/* Risk / Health Condition */}
                  <div className="p-3 rounded-xl bg-neutral-50 border border-[#EBEBEB]">
                    <span className="text-[10px] font-medium text-[#777777] uppercase block">{t("cardThingsToCheck")}</span>
                    <div className="flex items-center gap-1 mt-0.5">
                      {activeField.riskLevel === "Moderate" || activeField.riskLevel === "High" ? (
                        <>
                          <AlertCircle className="w-3 h-3 text-amber-600 shrink-0" />
                          <span className="font-semibold text-amber-700 truncate">{t("valNeedsAttention")}</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                          <span className="font-semibold text-emerald-700 truncate">{t("valGood")}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Environmental Microclimate (Telemetry) */}
                <div className="p-3 rounded-xl bg-neutral-50/80 border border-[#EBEBEB] text-xs">
                  <span className="text-[10px] font-mono text-[#888888] uppercase block mb-1">
                    {t("sunlightWeather")}
                  </span>
                  <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-neutral-200/60">
                    <div>
                      <span className="text-[10px] text-[#666666] block">{t("factorRain")}</span>
                      <span className="font-mono font-semibold text-neutral-900">{activeField.rainfallMm || 1280} mm</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#666666] block">{t("factorTemp")}</span>
                      <span className="font-mono font-semibold text-neutral-900">{activeField.temperatureC || 29.5}°C</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#666666] block">{t("optSunlight")}</span>
                      <span className="font-mono font-semibold text-neutral-900">{activeField.dailySunlightHours || 8.4}h</span>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-xs text-[#6F6F6F]">
                {t("clickPlotInspect")}
              </div>
            )}
          </div>

          {/* Action Button: Change Farm Information */}
          {activeField && (
            <div className="pt-3 border-t border-[#EBEBEB]">
              <button
                onClick={() => setActiveInspectorField(activeField)}
                className="w-full flex items-center justify-center gap-2 bg-black text-white text-xs font-semibold py-3 px-4 rounded-full hover:bg-neutral-800 transition-colors shadow-sm active:scale-[0.99]"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{t("changeFarmInfoBtn")}</span>
              </button>
            </div>
          )}
        </div>

      </div>

      {/* Interactive Modal for Changing Farm Information & Recalculating */}
      {activeInspectorField && (
        <FieldDetailModal
          field={activeInspectorField}
          onClose={() => setActiveInspectorField(null)}
        />
      )}

    </div>
  );
};
