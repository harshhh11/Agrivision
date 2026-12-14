import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useFarm } from "../context/FarmContext";
import { useI18n } from "../i18n";
import { api } from "../services/api";
import { FarmerProfileModal } from "../components/FarmerProfileModal";
import { FarmAnalytics } from "../components/FarmAnalytics";
import {
  Sprout,
  TrendingUp,
  Droplets,
  ShieldCheck,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Layers,
  Sliders,
  Bug,
  MapPin,
  Sun,
} from "lucide-react";

export const DashboardPage: React.FC = () => {
  const { user, farmerProfile } = useAuth();
  const { fields, selectedField, setSelectedField } = useFarm();
  const {
    t,
    formatYield,
    formatArea,
    translateLocation,
    translateCropStage,
    translateFrequency,
  } = useI18n();

  const [dashboardData, setDashboardData] = useState<any>(null);
  const [profileOpen, setProfileOpen] = useState<boolean>(false);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const res = await api.get("/dashboard/default");
        setDashboardData(res.data);
      } catch (err) {
        console.error("Error loading dashboard data:", err);
      }
    }
    loadDashboard();
  }, []);

  const rawFarmerName =
    farmerProfile?.name ||
    dashboardData?.farmer?.name ||
    user?.name ||
    "Ramesh Patil";
  const farmerName = rawFarmerName
    .split(" ")
    .filter(Boolean)
    .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
  const farmerInitials = farmerName
    ? farmerName
        .split(" ")
        .map((n: string) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "FP";

  const locationLabel = farmerProfile?.village
    ? translateLocation(
        `${farmerProfile.village}, ${farmerProfile.district}, ${farmerProfile.state}`
      )
    : dashboardData?.farmer?.village
    ? translateLocation(
        `${dashboardData.farmer.village}, ${dashboardData.farmer.taluka}, ${dashboardData.farmer.district}, ${dashboardData.farmer.state}`
      )
    : t("farmerLocation");

  const cards = dashboardData?.farmerDashboardCards;

  const liveN = Number(farmerProfile?.nitrogen ?? selectedField?.nitrogen ?? 240);
  const liveP = Number(
    farmerProfile?.phosphorus ?? selectedField?.phosphorus ?? 80
  );
  const liveK = Number(
    farmerProfile?.potassium ?? selectedField?.potassium ?? 160
  );
  const liveMoisture = Number(
    farmerProfile?.soilMoisture ??
      selectedField?.currentSoilMoisture ??
      cards?.water?.soilMoisturePct ??
      35.2
  );
  const liveIrrigation =
    farmerProfile?.irrigationFrequency ||
    selectedField?.irrigationFrequency ||
    "3 times/week";
  const liveCropStage =
    farmerProfile?.cropStage || selectedField?.cropStage || "Grand Growth";
  const liveVariety =
    selectedField?.cropVariety?.split(" (")[0] ||
    farmerProfile?.sugarcaneVariety?.split(" (")[0] ||
    "Co 86032";

  const baseQAcre = Number(
    selectedField?.predictedYieldQAcre ||
      farmerProfile?.targetYieldQAcre ||
      cards?.expectedYield?.quintalsAcre ||
      565
  );
  const npkFactor =
    (liveN - 240) * 0.18 + (liveP - 80) * 0.35 + (liveK - 160) * 0.22;
  const moistureFactor = (liveMoisture - 34.2) * 1.6;
  const liveYieldQAcre = selectedField?.predictedYieldQAcre
    ? Number(selectedField.predictedYieldQAcre.toFixed(1))
    : Math.max(180, Number((baseQAcre + npkFactor + moistureFactor).toFixed(1)));
  const liveYieldTonnesHa = Number((liveYieldQAcre * 0.247105).toFixed(1));
  const yieldFormatted = formatYield(liveYieldTonnesHa, liveYieldQAcre);

  const attentionCount =
    [
      liveMoisture < 25 || liveMoisture > 48,
      liveN < 150 || liveP < 40 || liveK < 80,
      liveIrrigation === "1 time/week" || liveIrrigation === "Bi-weekly",
    ].filter(Boolean).length || (cards?.risk?.attentionItemsCount ?? 2);

  const isWaterAdequate =
    liveMoisture >= 25 && liveIrrigation !== "Bi-weekly";
  const isSoilGood = liveN >= 150 && liveP >= 40 && liveK >= 80;

  const moisturePctBar = Math.min(100, Math.max(8, (liveMoisture / 60) * 100));
  const healthScore = isSoilGood && isWaterAdequate ? 92 : 74;

  return (
    <div className="min-h-screen bg-[#F8F8F6] text-[#111111] font-sans px-5 md:px-10 py-8 max-w-[1380px] mx-auto">
      <FarmerProfileModal
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
      />

      {farmerProfile && !farmerProfile.isProfileComplete && (
        <div className="mb-6 p-4 rounded-xl bg-white border border-[#E4E4DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#111111] font-medium">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-[#1C3D2E] shrink-0" />
            <span>{t("incompleteProfileBanner")}</span>
          </div>
          <Link
            to="/profile/setup"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#111111] text-white text-xs font-medium hover:bg-[#2A2A28] transition-colors shrink-0"
          >
            <span>{t("completeProfile")}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* ==================================================
          ARCHITECTURAL EDITORIAL HEADER + FORECAST CARD
          ================================================== */}
      <section className="mb-8">
        {/* Top Metadata Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-7 border-b border-[#E4E4DF]">
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[#575753]">
            <span className="inline-flex items-center gap-1.5 text-[#111111] font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1C3D2E]" />
              {t("demoBadge")}
            </span>
            <span className="text-[#D4D4CE]">/</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3 h-3 text-[#8C8C86]" />
              {locationLabel}
            </span>
            <span className="hidden md:inline text-[#D4D4CE]">/</span>
            <span className="hidden md:inline text-[#8C8C86]">
              16.7820° N, 74.5240° E
            </span>
          </div>

          <button
            onClick={() => setProfileOpen(true)}
            className="flex items-center gap-2.5 py-1 pl-1.5 pr-3.5 rounded-full bg-white hover:bg-[#F3F3F0] border border-[#E4E4DF] transition-colors text-left"
            title={t("myProfile")}
          >
            <div className="w-6 h-6 rounded-full bg-[#111111] text-white flex items-center justify-center font-serif text-[11px] shrink-0">
              {farmerInitials}
            </div>
            <span className="text-xs font-medium text-[#111111]">
              {farmerName.split(" ")[0]}
            </span>
            <span className="text-[11px] font-mono text-[#8C8C86] hidden sm:inline">
              {farmerProfile?.totalAreaAcres || 10.4} {t("acres")} ·{" "}
              {liveVariety}
            </span>
          </button>
        </div>

        {/* 2-Column Editorial Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7">
            <h1 className="font-serif text-4xl sm:text-5xl md:text-[58px] font-normal tracking-[-0.03em] leading-[1.01] text-[#111111]">
              {t("greetingMorning")},{" "}
              <span className="italic text-[#575753]">{farmerName}</span>
            </h1>
            <p className="text-[15px] text-[#575753] mt-3 max-w-xl leading-relaxed">
              {t("howIsCropToday")} —{" "}
              <span className="text-[#111111] font-medium">
                {translateCropStage(liveCropStage)}
              </span>{" "}
              across{" "}
              <span className="font-mono text-[#111111]">
                {(fields || []).length || 4}
              </span>{" "}
              sugarcane parcels.
            </p>

            {/* Primary Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Link
                to="/twin"
                className="h-10 inline-flex items-center gap-2 bg-[#1B4332] hover:bg-[#143326] text-white text-[13px] px-5 rounded-full font-medium transition-colors"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Open 3D Digital Twin</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/simulation"
                className="h-10 inline-flex items-center gap-2 bg-white hover:bg-[#F3F3F0] border border-[#E4E4DF] text-[#111111] text-[13px] px-5 rounded-full font-medium transition-colors"
              >
                <Sliders className="w-3.5 h-3.5 text-[#B86B2B]" />
                <span>{t("navWhatIf")}</span>
              </Link>
              <Link
                to="/recommendations"
                className="h-10 inline-flex items-center gap-2 bg-white hover:bg-[#F3F3F0] border border-[#E4E4DF] text-[#111111] text-[13px] px-5 rounded-full font-medium transition-colors"
              >
                <span>{t("navWhatShouldIDo")}</span>
              </Link>
            </div>
          </div>

          {/* Right: Crisp White Architectural Yield Card */}
          <div className="lg:col-span-5">
            <div className="bg-white border border-[#E4E4DF] rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#8C8C86]">
                  EXPECTED HARVEST · XGBOOST
                </span>
                <span className="text-[11px] font-mono font-medium text-[#111111] bg-[#F3F3F0] px-2.5 py-0.5 rounded-full border border-[#E4E4DF]">
                  R² 0.9502
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-5xl font-serif tracking-tight text-[#111111] tabular-nums">
                      {yieldFormatted.primary.split(" ")[0]}
                    </span>
                    <span className="text-xs font-mono text-[#575753]">
                      {yieldFormatted.unitLabel}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-[#8C8C86] mt-1">
                    {yieldFormatted.secondary} · ±41.4 Q/ac (90% CV)
                  </div>
                </div>

                {/* Restrained Monochrome-Pine Sparkline */}
                <svg
                  viewBox="0 0 120 40"
                  className="w-28 h-10 shrink-0 overflow-visible"
                >
                  <path
                    d="M2 34 C 24 31, 38 25, 56 22 C 74 19, 92 11, 118 5"
                    fill="none"
                    stroke="#1C3D2E"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <circle cx="118" cy="5" r="3" fill="#1C3D2E" />
                </svg>
              </div>

              <div className="mt-4 pt-3.5 border-t border-[#F0F0EC] flex items-center justify-between text-xs">
                <span className="text-[#1C3D2E] font-medium">
                  +14.2 Q/ac above regional benchmark
                </span>
                <Link
                  to="/predictions"
                  className="text-[#111111] hover:underline font-medium inline-flex items-center gap-0.5"
                >
                  Breakdown <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================================================
          UNIFIED 5-COLUMN SWISS LEDGER STRIP
          ================================================== */}
      <section className="bg-white border border-[#E4E4DF] rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#E4E4DF] mb-8 overflow-hidden">
        {/* 1. Crop Condition */}
        <Link
          to="/crop-health"
          className="p-5 hover:bg-[#FBFBF9] transition-colors flex flex-col justify-between group"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86]">
                {t("cardCropStatus")}
              </span>
              <Sprout className="w-4 h-4 text-[#1B4332]" strokeWidth={1.6} />
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-semibold tracking-tight text-[#111111]">
                {isSoilGood && isWaterAdequate
                  ? t("valGood")
                  : t("valNeedsAttention")}
              </span>
              <span className="text-xs font-mono text-[#575753]">
                {healthScore}/100
              </span>
            </div>
            <div className="h-[2px] w-full bg-[#EAEAE5] mt-3 overflow-hidden">
              <div
                className="h-full bg-[#1C3D2E]"
                style={{ width: `${healthScore}%` }}
              />
            </div>
          </div>
          <div className="flex items-center justify-between mt-4 text-[11px] text-[#575753]">
            <span className="truncate">NDVI 0.84 · {liveVariety}</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#8C8C86] group-hover:text-[#111111] shrink-0" />
          </div>
        </Link>

        {/* 2. Expected Crop */}
        <Link
          to="/predictions"
          className="p-5 hover:bg-[#FBFBF9] transition-colors flex flex-col justify-between group"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86]">
                {t("cardExpectedCrop")}
              </span>
              <TrendingUp className="w-4 h-4 text-[#575753]" strokeWidth={1.5} />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-semibold tracking-tight font-mono tabular-nums text-[#111111]">
                {yieldFormatted.primary.split(" ")[0]}
              </span>
              <span className="text-[11px] text-[#575753]">
                {yieldFormatted.unitLabel}
              </span>
            </div>
            <div className="text-[11px] font-mono text-[#1C3D2E] mt-2">
              {liveYieldQAcre - 451.4 >= 0 ? "+" : ""}
              {(liveYieldQAcre - 451.4).toFixed(1)} Q/ac vs avg
            </div>
          </div>
          <div className="flex items-center justify-between mt-4 text-[11px] text-[#575753]">
            <span className="truncate">{t("basedOnFarmInfo")}</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#8C8C86] group-hover:text-[#111111] shrink-0" />
          </div>
        </Link>

        {/* 3. Water */}
        <Link
          to="/water"
          className="p-5 hover:bg-[#FBFBF9] transition-colors flex flex-col justify-between group"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86]">
                {t("cardWaterStatus")}
              </span>
              <Droplets className="w-4 h-4 text-[#1E5266]" strokeWidth={1.6} />
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-semibold tracking-tight text-[#111111]">
                {isWaterAdequate ? t("valAdequate") : t("valNeedsAttention")}
              </span>
              <span className="text-xs font-mono text-[#1E5266] font-semibold">
                {liveMoisture.toFixed(1)}%
              </span>
            </div>
            <div className="h-[2.5px] w-full bg-[#EAEAE5] mt-3 overflow-hidden">
              <div
                className="h-full bg-[#1E5266]"
                style={{ width: `${moisturePctBar}%` }}
              />
            </div>
          </div>
          <div className="flex items-center justify-between mt-4 text-[11px] text-[#575753]">
            <span className="truncate font-mono">
              {translateFrequency(liveIrrigation)}
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#8C8C86] group-hover:text-[#111111] shrink-0" />
          </div>
        </Link>

        {/* 4. My Soil */}
        <Link
          to="/soil"
          className="p-5 hover:bg-[#FBFBF9] transition-colors flex flex-col justify-between group"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86]">
                {t("cardSoilStatus")}
              </span>
              <Sun className="w-4 h-4 text-[#B86B2B]" strokeWidth={1.6} />
            </div>
            <div className="text-2xl font-semibold tracking-tight text-[#111111]">
              {isSoilGood ? t("valGood") : t("valNeedsAttention")}
            </div>
            <div className="flex items-center gap-3 mt-2.5 text-[11px] font-mono text-[#575753]">
              <span className="text-[#1B4332] font-medium">N {liveN}</span>
              <span className="text-[#D4D4CE]">·</span>
              <span className="text-[#1E5266] font-medium">P {liveP}</span>
              <span className="text-[#D4D4CE]">·</span>
              <span className="text-[#B86B2B] font-medium">K {liveK}</span>
            </div>
          </div>
          <div className="flex items-center justify-between mt-4 text-[11px] text-[#575753]">
            <span className="truncate">Black Vertisol · kg/ha</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#8C8C86] group-hover:text-[#111111] shrink-0" />
          </div>
        </Link>

        {/* 5. Things to Check */}
        <Link
          to="/recommendations"
          className="p-5 hover:bg-[#FBFBF9] transition-colors flex flex-col justify-between group"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86]">
                {t("cardThingsToCheck")}
              </span>
              <ShieldCheck className="w-4 h-4 text-[#575753]" strokeWidth={1.5} />
            </div>
            <div
              className={`text-2xl font-semibold tracking-tight ${
                isWaterAdequate && isSoilGood
                  ? "text-[#1C3D2E]"
                  : "text-[#9A4A2E]"
              }`}
            >
              {isWaterAdequate && isSoilGood
                ? t("valLowRisk")
                : t("valNeedsAttention")}
            </div>
            <div className="text-[11px] font-mono text-[#575753] mt-2">
              {attentionCount} {t("cardThingsToCheck")}
            </div>
          </div>
          <div className="flex items-center justify-between mt-4 text-[11px] text-[#575753]">
            <span className="truncate">Review action plan</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#8C8C86] group-hover:text-[#111111] shrink-0" />
          </div>
        </Link>
      </section>

      {/* ==================================================
          ACTIVE PARCEL FOCUS BAR
          ================================================== */}
      {(fields || []).length > 0 && (
        <div className="mb-10 flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E4E4DF] rounded-xl px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#575753]">
            <Layers className="w-3.5 h-3.5 text-[#111111]" />
            <span>Active Parcel:</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {fields.map((plot) => {
              const isSelected = selectedField?._id === plot._id;
              return (
                <button
                  key={plot._id}
                  onClick={() => setSelectedField(plot)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    isSelected
                      ? "bg-[#1B4332] text-white"
                      : "bg-[#F3F3F0] text-[#575753] hover:text-[#111111]"
                  }`}
                >
                  <span className="font-mono mr-1.5 opacity-75">
                    {plot.code}
                  </span>
                  <span>{plot.cropVariety?.split(" (")[0]}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive Farm Analytics */}
      <FarmAnalytics
        fields={fields}
        farmerProfile={farmerProfile}
        preferredUnit={(user as any)?.preferredUnit || "quintals_acre"}
      />

      {/* What Should I Do? */}
      <section className="mb-14">
        <div className="flex items-end justify-between mb-5">
          <div>
            <h2 className="font-serif text-2xl md:text-[32px] font-normal tracking-[-0.02em] text-[#111111]">
              {t("sectionWhatShouldIDo")}
            </h2>
            <p className="text-[13px] text-[#575753] mt-1">
              {t("whatShouldIDoSubtitle")}
            </p>
          </div>
          <Link
            to="/recommendations"
            className="text-xs font-medium text-[#111111] hover:underline flex items-center gap-1"
          >
            {t("btnSeeMore")} <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border border-[#E4E4DF] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.08em] text-[#575753]">
                  <Droplets className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{t("cardWaterStatus")}</span>
                </div>
                <span className="font-mono text-[11px] text-[#8C8C86]">01</span>
              </div>
              <h3 className="text-[17px] font-semibold text-[#111111] tracking-tight mb-2">
                {t("actionWaterTitle")}
              </h3>
              <p className="text-[13px] text-[#575753] leading-relaxed mb-4">
                <span className="font-semibold text-[#111111]">
                  {t("actionWhyLabel")}
                </span>{" "}
                {t("actionWaterWhy")}
              </p>
            </div>
            <div className="pt-3.5 border-t border-[#F0F0EC] flex items-center justify-between text-xs">
              <span className="text-[#575753] font-medium">
                {t("actionWaterCheck")}
              </span>
              <Link
                to="/water"
                className="inline-flex items-center gap-1 text-[#111111] font-semibold hover:underline shrink-0 ml-3"
              >
                <span>{t("btnCheck")}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="bg-white border border-[#E4E4DF] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.08em] text-[#575753]">
                  <Bug className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{t("factorPest")}</span>
                </div>
                <span className="font-mono text-[11px] text-[#8C8C86]">02</span>
              </div>
              <h3 className="text-[17px] font-semibold text-[#111111] tracking-tight mb-2">
                {t("actionPestTitle")}
              </h3>
              <p className="text-[13px] text-[#575753] leading-relaxed mb-4">
                <span className="font-semibold text-[#111111]">
                  {t("actionWhyLabel")}
                </span>{" "}
                {t("actionPestWhy")}
              </p>
            </div>
            <div className="pt-3.5 border-t border-[#F0F0EC] flex items-center justify-between text-xs">
              <span className="text-[#575753] font-medium">
                {t("actionPestCheck")}
              </span>
              <Link
                to="/crop-health"
                className="inline-flex items-center gap-1 text-[#111111] font-semibold hover:underline shrink-0 ml-3"
              >
                <span>{t("btnCheck")}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Your Sugarcane Plots */}
      <section className="mb-12">
        <div className="flex items-end justify-between mb-5">
          <div>
            <h2 className="font-serif text-2xl md:text-[32px] font-normal tracking-[-0.02em] text-[#111111]">
              {t("sectionFarmDetails")}
            </h2>
            <p className="text-[13px] text-[#575753] mt-1">
              {locationLabel} ·{" "}
              <span className="font-mono">{(fields || []).length || 4}</span>{" "}
              {t("plot")}
            </p>
          </div>
          <Link
            to="/twin"
            className="text-xs font-medium text-[#111111] hover:underline flex items-center gap-1"
          >
            {t("navOpenMyFarm")} <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(fields || []).map((plot) => {
            const plotYield = formatYield(
              plot.predictedYieldTonnesHa,
              plot.predictedYieldQAcre
            );
            const plotArea = formatArea(plot.areaHa, plot.areaAcres);

            return (
              <div
                key={plot._id}
                className="bg-white border border-[#E4E4DF] hover:border-[#BDBDB7] rounded-2xl p-5 flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-mono font-medium text-[#8C8C86]">
                      {plot.code}
                    </span>
                    <span className="text-[11px] font-medium text-[#1C3D2E] bg-[#F3F3F0] px-2.5 py-0.5 rounded-full border border-[#E4E4DF]">
                      {plot.soilType}
                    </span>
                  </div>

                  <h3 className="text-[15px] font-semibold text-[#111111] tracking-tight line-clamp-1 mb-1">
                    {plot.name}
                  </h3>
                  <p className="text-xs text-[#575753] mb-5">
                    {plot.cropVariety} ·{" "}
                    <span className="font-mono">{plotArea}</span>
                  </p>
                </div>

                <div className="pt-3.5 border-t border-[#F0F0EC] flex items-baseline justify-between">
                  <div>
                    <span className="text-[10px] font-mono tracking-[0.06em] text-[#8C8C86] uppercase block mb-0.5">
                      {t("cardExpectedCrop")}
                    </span>
                    <span className="text-[17px] font-semibold font-mono tabular-nums text-[#111111]">
                      {plotYield.primary}
                    </span>
                  </div>
                  <Link
                    to="/twin"
                    onClick={() => setSelectedField(plot)}
                    className="inline-flex items-center gap-0.5 text-xs text-[#111111] font-semibold hover:underline"
                  >
                    <span>{t("btnCheck")}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
