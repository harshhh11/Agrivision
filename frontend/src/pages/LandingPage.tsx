import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useFarm } from "../context/FarmContext";
import { useAuth } from "../context/AuthContext";
import { useI18n, languageList } from "../i18n";
import { ProfileDropdown } from "../components/ProfileDropdown";
import { BrandLogo } from "../components/BrandLogo";
import { Footer } from "../components/Footer";
import {
  ArrowRight,
  ArrowUpRight,
  Globe,
  ChevronDown,
  Layers,
  Sparkles,
  Droplets,
  Sprout,
  TrendingUp,
  ShieldCheck,
  Sliders,
  CheckCircle2,
  Satellite,
  Cpu,
  Languages,
  Menu,
  X,
} from "lucide-react";

export const LandingPage: React.FC = () => {
  const { fields, selectedField } = useFarm();
  const { farmerProfile } = useAuth();
  const { formatYield, language, setLanguage, unit, setUnit, t } = useI18n();
  const [langOpen, setLangOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeField = selectedField || fields[0];
  const formattedYield = activeField
    ? formatYield(
        activeField.predictedYieldTonnesHa || 139.6,
        activeField.predictedYieldQAcre || 565
      )
    : { primary: "139.6 t/ha", secondary: "(565 Q/acre)", unitLabel: "t/ha" };

  const navLinks = [
    { name: "Overview", path: "/", isActive: true },
    { name: "3D Twin", path: "/twin", isActive: false },
    { name: "Insights", path: "/crop-health", isActive: false },
    { name: "Predictions", path: "/predictions", isActive: false },
    { name: "What-If", path: "/simulation", isActive: false },
  ];

  const varieties = [
    {
      code: "Co 86032",
      alias: "Nayana",
      tag: "High Sucrose · Drought Tolerant",
      note: "Premier standard across Maharashtra & Peninsular India.",
    },
    {
      code: "CoM 0265",
      alias: "Phule 265",
      tag: "Heavy Tillering · Salt Tolerant",
      note: "High-biomass cultivar engineered for Adsali & Pre-seasonal.",
    },
    {
      code: "Co 0238",
      alias: "Karan 4",
      tag: "Heavy Cane Weight",
      note: "Exceptional stalk girth and millable cane recovery.",
    },
    {
      code: "VSI 434",
      alias: "Early Maturing",
      tag: "Peak Sugar Recovery",
      note: "Vasantdada Sugar Institute selection for rapid sucrose.",
    },
  ];

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#FFFFFF] text-[#0A0F0D] font-sans selection:bg-[#0B120E] selection:text-white flex flex-col">
      {/* ==================================================
          STICKY GLASSMORPHIC BRAND HEADER
          ================================================== */}
      <header className="sticky top-0 z-50 w-full bg-white/85 backdrop-blur-xl border-b border-black/[0.06]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 h-16 flex items-center justify-between gap-3">
          <Link to="/" className="group flex items-center shrink-0">
            <BrandLogo variant="dark" size="sm" />
          </Link>

          <nav className="hidden lg:flex items-center gap-1 bg-[#F3F3F0] p-1 rounded-full border border-[#E6E6E1]/80">
            {navLinks.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`text-[13px] px-4 py-1.5 rounded-full transition-all duration-150 ${
                  item.isActive
                    ? "bg-white text-[#0A0F0D] font-semibold shadow-brand-sm"
                    : "text-[#646864] hover:text-[#0A0F0D] font-medium"
                }`}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            {/* Unit Toggle */}
            <div className="hidden sm:flex items-center bg-[#F3F3F0] rounded-full p-0.5 border border-[#E6E6E1] text-[11px] font-medium h-9">
              <button
                onClick={() => setUnit("tonnes_ha")}
                className={`px-2.5 py-1 rounded-full transition-all ${
                  unit === "tonnes_ha"
                    ? "bg-white text-[#0A0F0D] shadow-brand-sm font-semibold"
                    : "text-[#646864]"
                }`}
              >
                t/ha
              </button>
              <button
                onClick={() => setUnit("quintals_acre")}
                className={`px-2.5 py-1 rounded-full transition-all ${
                  unit === "quintals_acre"
                    ? "bg-white text-[#0A0F0D] shadow-brand-sm font-semibold"
                    : "text-[#646864]"
                }`}
              >
                Q/acre
              </button>
            </div>

            {/* Language Selector */}
            <div className="relative">
              <button
                onClick={() => setLangOpen(!langOpen)}
                className="h-9 px-3 rounded-full bg-white border border-[#E6E6E1] hover:border-[#C2C6C0] text-[12px] text-[#3A3E3A] hover:text-[#0A0F0D] flex items-center gap-1.5 transition-all"
              >
                <Globe className="w-3.5 h-3.5 text-[#646864]" />
                <span className="font-medium uppercase">{language}</span>
                <ChevronDown className="w-3 h-3 text-[#8E928E]" />
              </button>

              {langOpen && (
                <div className="absolute right-0 mt-2 w-44 max-h-72 overflow-y-auto bg-white rounded-2xl shadow-brand-lg border border-[#E6E6E1] py-1.5 z-50 animate-fade-in text-xs divide-y divide-neutral-100">
                  {languageList.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => {
                        setLanguage(lang.code);
                        setLangOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2 hover:bg-[#F7F7F5] flex items-center justify-between ${
                        language === lang.code
                          ? "font-bold text-[#0A0F0D] bg-[#F7F7F5]"
                          : "text-[#646864]"
                      }`}
                    >
                      <span className="font-medium">{lang.nativeName}</span>
                      <span className="text-[10px] text-[#9E9E96] font-normal">
                        {lang.name}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <ProfileDropdown />

            <Link
              to="/farm"
              className="h-9 rounded-full px-4 sm:px-5 text-xs sm:text-[13px] font-medium bg-[#0B120E] hover:bg-[#1B4332] text-white transition-all duration-200 active:scale-95 shadow-brand-sm inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>
                {farmerProfile?.isProfileComplete
                  ? "My Farm"
                  : t("exploreDemoFarm")}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-80" />
            </Link>
          </div>

          {/* Mobile / Tablet Compact Header Actions */}
          <div className="flex lg:hidden items-center gap-2 shrink-0">
            <Link
              to="/farm"
              className="h-9 rounded-full px-3.5 text-xs font-medium bg-[#0B120E] hover:bg-[#1B4332] text-white transition-all inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>{farmerProfile?.isProfileComplete ? "My Farm" : "Demo Farm"}</span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-80" />
            </Link>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="w-9 h-9 rounded-full border border-[#E6E6E1] bg-white flex items-center justify-center text-[#0A0F0D] hover:bg-[#F3F3F0] transition-colors"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-[#E6E6E1] px-5 py-4 space-y-4 shadow-brand-lg max-h-[80vh] overflow-y-auto">
            <nav className="flex flex-col space-y-1.5">
              {navLinks.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`text-sm py-2.5 px-4 rounded-xl transition-colors ${
                    item.isActive
                      ? "bg-[#0B120E] text-white font-medium"
                      : "text-[#4A4E4A] bg-[#F7F7F5] hover:bg-[#EFEFEA]"
                  }`}
                >
                  {item.name}
                </Link>
              ))}
            </nav>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#E6E6E1]">
              <Link
                to={farmerProfile?.isProfileComplete ? "/profile" : "/login"}
                onClick={() => setMobileMenuOpen(false)}
                className="text-xs font-semibold text-[#1B4332] px-3 py-2 rounded-full bg-[#F3F3F0]"
              >
                {farmerProfile?.isProfileComplete ? "My Profile" : "Login / Demo"}
              </Link>

              <div className="flex items-center bg-[#F3F3F0] rounded-full p-0.5 border border-[#E6E6E1] text-[11px] font-medium">
                <button
                  onClick={() => setUnit("tonnes_ha")}
                  className={`px-2.5 py-1 rounded-full ${unit === "tonnes_ha" ? "bg-white text-[#0A0F0D] font-semibold shadow-brand-sm" : "text-[#646864]"}`}
                >
                  t/ha
                </button>
                <button
                  onClick={() => setUnit("quintals_acre")}
                  className={`px-2.5 py-1 rounded-full ${unit === "quintals_acre" ? "bg-white text-[#0A0F0D] font-semibold shadow-brand-sm" : "text-[#646864]"}`}
                >
                  Q/acre
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E6E6E1]">
              {languageList.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => {
                    setLanguage(lang.code);
                    setMobileMenuOpen(false);
                  }}
                  className={`px-2.5 py-1 rounded-full text-xs ${
                    language === lang.code
                      ? "bg-[#0B120E] text-white font-medium"
                      : "text-[#646864] bg-[#F3F3F0]"
                  }`}
                >
                  {lang.nativeName}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* ==================================================
          SECTION 1: CINEMATIC HERO + LIVE TELEMETRY
          ================================================== */}
      <section className="relative w-full min-h-[calc(100vh-64px)] overflow-hidden flex flex-col justify-between">
        {/* Seamless Video Backdrop */}
        <div
          className="absolute inset-x-0 bottom-0 overflow-hidden pointer-events-none z-0"
          style={{ top: "40px" }}
        >
          <video
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover object-bottom"
            src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260328_083109_283f3553-e28f-428b-a723-d639c617eb2b.mp4"
          />
          {/* Smooth top fade from white */}
          <div className="absolute top-0 inset-x-0 h-48 bg-gradient-to-b from-[#FFFFFF] via-[#FFFFFF]/85 to-transparent pointer-events-none" />
          {/* Smooth bottom fade into alabaster section below (no hard line) */}
          <div className="absolute bottom-0 inset-x-0 h-44 bg-gradient-to-t from-[#F7F7F5] via-[#F7F7F5]/80 to-transparent pointer-events-none" />
        </div>

        {/* Hero Copy */}
        <div className="relative z-10 max-w-7xl mx-auto w-full px-6 md:px-10 pt-10 sm:pt-14 pb-8 flex-1 flex flex-col items-center justify-between text-center">
          <div className="flex flex-col items-center max-w-5xl mx-auto">
            {/* Live System Pill */}
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#F7F7F5]/95 backdrop-blur-md border border-[#E6E6E1] shadow-brand-sm mb-7 animate-fade-in">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#0A0F0D] font-medium">
                Digital Twin OS · Maharashtra Sugarcane
              </span>
              <span className="text-[#C2C6C0]">|</span>
              <span className="text-[11px] font-mono font-semibold text-[#1B4332]">
                R² 0.9402
              </span>
            </div>

            <h1
              className="font-serif text-[42px] sm:text-7xl md:text-8xl lg:text-[98px] font-normal text-[#0A0F0D] animate-fade-rise select-none"
              style={{ lineHeight: 0.94, letterSpacing: "-0.03em" }}
            >
              See your <span className="font-serif italic text-[#4A524C]">farm,</span>
              <br />
              before the future{" "}
              <span className="font-serif italic text-[#4A524C]">arrives.</span>
            </h1>

            <p className="text-base sm:text-[18px] max-w-2xl mt-7 leading-relaxed text-[#4A4E4A] font-normal animate-fade-rise-delay">
              AgriVision builds a living digital replica of your sugarcane
              holding — unifying soil chemistry, IMD weather, Sentinel-2
              imagery, and Explainable AI to forecast yield and guide every
              irrigation and nutrient decision.
            </p>

            {/* Dual Brand CTAs */}
            <div className="mt-9 animate-fade-rise-delay-2 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/farm"
                className="group inline-flex items-center justify-center gap-2.5 rounded-full px-8 sm:px-10 py-4 text-[15px] font-medium bg-[#0B120E] hover:bg-[#1B4332] text-white transition-all duration-200 hover:scale-[1.02] active:scale-95 shadow-brand-lg"
              >
                <span>Explore Your Farm</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/simulation"
                className="inline-flex items-center justify-center gap-2 rounded-full px-7 py-4 text-[15px] font-medium bg-white/85 hover:bg-white backdrop-blur-md text-[#0A0F0D] border border-black/10 transition-all duration-200 shadow-brand-sm"
              >
                <Sliders className="w-4 h-4 text-[#1B4332]" />
                <span>Run What-If Simulator</span>
              </Link>
            </div>
          </div>

          {/* Bottom HUD + 4 Live Glassmorphic Telemetry Cards */}
          <div className="w-full pt-14 sm:pt-16">
            <div className="flex items-center justify-between mb-3 text-xs font-mono">
              <div className="flex items-center gap-2 bg-[#111111]/80 backdrop-blur-xl text-white px-3.5 py-1.5 rounded-full border border-white/15 shadow-lg">
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                <span className="tracking-wider text-[11px]">
                  FIELD OVERLAY: KASBA BAWADA · CO 86032
                </span>
              </div>

              <div className="bg-[#111111]/80 backdrop-blur-xl text-white/90 px-3.5 py-1.5 rounded-full border border-white/15 shadow-lg text-[11px] hidden sm:flex items-center gap-2">
                <Satellite className="w-3.5 h-3.5 text-white/75" />
                <span>16.7820° N, 74.5240° E • ELV 550m</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-left">
              <Link
                to="/soil"
                className="bg-[#111111]/80 hover:bg-[#111111]/90 backdrop-blur-xl border border-white/15 transition-all duration-300 rounded-2xl p-5 text-white group block hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-neutral-400">
                    SOIL MOISTURE
                  </span>
                  <Droplets className="w-4 h-4 text-white/70 group-hover:text-white" strokeWidth={1.5} />
                </div>
                <div className="text-3xl font-serif tracking-tight text-white">
                  32.4%
                </div>
                <span className="text-xs text-neutral-300 font-medium mt-1.5 inline-flex items-center gap-1.5">
                  Optimal Field Capacity
                </span>
              </Link>

              <Link
                to="/crop-health"
                className="bg-[#111111]/80 hover:bg-[#111111]/90 backdrop-blur-xl border border-white/15 transition-all duration-300 rounded-2xl p-5 text-white group block hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-neutral-400">
                    SENTINEL NDVI
                  </span>
                  <Sprout className="w-4 h-4 text-white/70 group-hover:text-white" strokeWidth={1.5} />
                </div>
                <div className="text-3xl font-serif tracking-tight text-white">
                  0.84
                </div>
                <span className="text-xs text-neutral-300 font-medium mt-1.5 inline-flex items-center gap-1.5">
                  High Vigour Biomass
                </span>
              </Link>

              <Link
                to="/predictions"
                className="bg-[#111111]/80 hover:bg-[#111111]/90 backdrop-blur-xl border border-white/15 transition-all duration-300 rounded-2xl p-5 text-white group block hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-neutral-400">
                    FORECASTED YIELD
                  </span>
                  <TrendingUp className="w-4 h-4 text-white/70 group-hover:text-white" strokeWidth={1.5} />
                </div>
                <div className="text-3xl font-serif tracking-tight text-white truncate">
                  {formattedYield.primary}
                </div>
                <span className="text-xs text-neutral-400 font-mono mt-1.5 block">
                  ±0.4 t/ha · 95% Confidence
                </span>
              </Link>

              <Link
                to="/water"
                className="bg-[#111111]/80 hover:bg-[#111111]/90 backdrop-blur-xl border border-white/15 transition-all duration-300 rounded-2xl p-5 text-white group block hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-neutral-400">
                    AGRO-RISK LEVEL
                  </span>
                  <ShieldCheck className="w-4 h-4 text-white/70 group-hover:text-white" strokeWidth={1.5} />
                </div>
                <div className="text-3xl font-serif tracking-tight text-white">
                  Low
                </div>
                <span className="text-xs text-neutral-300 mt-1.5 block">
                  Light rainfall expected in 18h
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ==================================================
          SECTION 2: AGRONOMIC & SCIENTIFIC TRUST BAR
          ================================================== */}
      <section className="border-b border-[#E6E6E1] bg-[#F7F7F5] py-8">
        <div className="max-w-7xl mx-auto px-6 md:px-10 flex flex-wrap items-center justify-between gap-6">
          <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#646864]">
            Engineered on Verified Agronomic Infrastructure
          </span>
          <div className="flex flex-wrap items-center gap-6 md:gap-10 text-xs font-medium text-[#3A3E3A]">
            <span className="inline-flex items-center gap-2">
              <Satellite className="w-3.5 h-3.5 text-[#1B4332]" />
              Copernicus Sentinel-2 MSI
            </span>
            <span className="inline-flex items-center gap-2">
              <Cpu className="w-3.5 h-3.5 text-[#1B4332]" />
              XGBoost + SHAP Explainability
            </span>
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#1B4332]" />
              ICAR / VSI Soil Standards
            </span>
            <span className="inline-flex items-center gap-2">
              <Languages className="w-3.5 h-3.5 text-[#1B4332]" />
              8 Indian Regional Scripts
            </span>
          </div>
        </div>
      </section>

      {/* ==================================================
          SECTION 3: BENTO ARCHITECTURE — THE LIVING TWIN
          ================================================== */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6 md:px-10">
          <div className="max-w-3xl mb-14">
            <span className="agri-eyebrow block mb-3">
              Precision Intelligence Suite
            </span>
            <h2 className="font-serif text-4xl sm:text-5xl md:text-[56px] font-normal tracking-[-0.025em] leading-[1.03] text-[#0A0F0D]">
              Every plot, nutrient, and drop of water —{" "}
              <span className="italic text-[#4A524C]">modeled in real time.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* BENTO 1: Cadastral 3D Digital Twin (7 cols) */}
            <div className="lg:col-span-7 agri-card-interactive p-7 sm:p-9 flex flex-col justify-between bg-[#F7F7F5]/60">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E6E6E1] text-[11px] font-mono text-[#0A0F0D]">
                    <Layers className="w-3.5 h-3.5 text-[#1B4332]" />
                    CADASTRAL DIGITAL TWIN
                  </span>
                  <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    LIVE SYNC
                  </span>
                </div>

                <h3 className="font-serif text-3xl text-[#0A0F0D] tracking-tight mb-3">
                  Interactive Parcel Telemetry & Recalculation
                </h3>
                <p className="text-sm text-[#646864] leading-relaxed max-w-xl mb-8">
                  Inspect exact farm boundaries on satellite imagery, adjust
                  field NPK or irrigation schedules, and watch your yield
                  trajectory recalculate instantaneously.
                </p>
              </div>

              {/* Embedded UI Preview Card */}
              <div className="bg-white rounded-2xl border border-[#E6E6E1] p-5 shadow-brand-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F0F0EC]">
                  <div>
                    <div className="text-[11px] font-mono text-[#646864]">
                      PLOT 01 · KASBA BAWADA
                    </div>
                    <div className="text-base font-semibold text-[#0A0F0D]">
                      Co 86032 (Nayana) · Black Vertisol
                    </div>
                  </div>
                  <Link
                    to="/twin"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-white bg-[#0B120E] hover:bg-[#1B4332] px-3.5 py-2 rounded-full transition-colors"
                  >
                    <span>Open 3D Twin</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-3 gap-4 pt-4">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-[#646864] block">
                      Nitrogen (N)
                    </span>
                    <span className="text-lg font-mono font-semibold text-[#0A0F0D]">
                      240 <span className="text-xs font-normal text-[#646864]">kg/ha</span>
                    </span>
                    <div className="h-1.5 bg-[#EFEFEA] rounded-full mt-2 overflow-hidden">
                      <div className="h-full w-[78%] bg-[#1B4332] rounded-full" />
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono uppercase text-[#646864] block">
                      Phosphorus (P)
                    </span>
                    <span className="text-lg font-mono font-semibold text-[#0A0F0D]">
                      80 <span className="text-xs font-normal text-[#646864]">kg/ha</span>
                    </span>
                    <div className="h-1.5 bg-[#EFEFEA] rounded-full mt-2 overflow-hidden">
                      <div className="h-full w-[70%] bg-emerald-600 rounded-full" />
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono uppercase text-[#646864] block">
                      Potassium (K)
                    </span>
                    <span className="text-lg font-mono font-semibold text-[#0A0F0D]">
                      160 <span className="text-xs font-normal text-[#646864]">kg/ha</span>
                    </span>
                    <div className="h-1.5 bg-[#EFEFEA] rounded-full mt-2 overflow-hidden">
                      <div className="h-full w-[82%] bg-emerald-500 rounded-full" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* BENTO 2: XGBoost Yield Engine (5 cols) */}
            <div className="lg:col-span-5 agri-card-interactive p-7 sm:p-9 bg-[#111111] text-white border-[#222220] flex flex-col justify-between">
              <div>
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-mono text-white/90 mb-6">
                  <Sparkles className="w-3.5 h-3.5" />
                  XGBOOST ML PIPELINE
                </span>
                <h3 className="font-serif text-3xl text-white tracking-tight mb-3">
                  94.02% Explained Variance
                </h3>
                <p className="text-sm text-neutral-300 leading-relaxed">
                  Trained on 12 agronomic, meteorological, and soil-chemistry
                  dimensions with dual Indian unit parity (`Q/acre ↔ t/ha`).
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-white/15 grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 block">
                    R² SCORE
                  </span>
                  <span className="text-3xl font-mono font-semibold text-white">
                    0.9402
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 block">
                    MEAN ABS ERROR
                  </span>
                  <span className="text-3xl font-mono font-semibold text-white">
                    21.2 <span className="text-xs text-neutral-400">Q/ac</span>
                  </span>
                </div>
              </div>
            </div>

            {/* BENTO 3: SHAP Explainable AI (5 cols) */}
            <div className="lg:col-span-5 agri-card-interactive p-7 sm:p-9 flex flex-col justify-between">
              <div>
                <span className="agri-eyebrow block mb-3">
                  Explainable AI (SHAP)
                </span>
                <h3 className="font-serif text-3xl text-[#0A0F0D] tracking-tight mb-3">
                  Zero black-box jargon.
                </h3>
                <p className="text-sm text-[#646864] leading-relaxed mb-6">
                  Every prediction is decomposed into clear agronomic drivers so
                  farmers know exactly why yield is rising or falling.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between p-3 rounded-xl bg-[#EAF3EC] border border-[#CBE4D0] text-xs">
                  <span className="font-medium text-[#132A1E]">
                    Balanced NPK (240 / 80 / 160)
                  </span>
                  <span className="font-mono font-semibold text-[#1B4332]">
                    +18.4 Q/ac
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-[#EAF3EC] border border-[#CBE4D0] text-xs">
                  <span className="font-medium text-[#132A1E]">
                    Favorable Monsoon Moisture (1,280 mm)
                  </span>
                  <span className="font-mono font-semibold text-[#1B4332]">
                    +12.1 Q/ac
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs">
                  <span className="font-medium text-amber-950">
                    Plot 4 Irrigation Interval (1x/wk)
                  </span>
                  <span className="font-mono font-semibold text-amber-800">
                    -9.2 Q/ac
                  </span>
                </div>
              </div>
            </div>

            {/* BENTO 4: What-If Decision Simulator (7 cols) */}
            <div className="lg:col-span-7 agri-card-interactive p-7 sm:p-9 bg-[#F7F7F5]/60 flex flex-col justify-between">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
                <div>
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E6E6E1] text-[11px] font-mono text-[#0A0F0D] mb-4">
                    <Sliders className="w-3.5 h-3.5 text-[#1B4332]" />
                    COUNTERFACTUAL SIMULATOR
                  </span>
                  <h3 className="font-serif text-3xl text-[#0A0F0D] tracking-tight mb-2">
                    Test farm decisions before spending a rupee.
                  </h3>
                  <p className="text-sm text-[#646864] leading-relaxed max-w-xl">
                    Simulate switching to Daily Drip irrigation, adjusting
                    top-dressing Urea/MOP, or changing seed variety to preview
                    net yield delta.
                  </p>
                </div>
                <Link
                  to="/simulation"
                  className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A0F0D] bg-white border border-[#E6E6E1] hover:border-[#0A0F0D] px-4 py-2.5 rounded-full transition-colors"
                >
                  <span>Try Simulator</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="bg-white rounded-2xl border border-[#E6E6E1] p-4">
                  <span className="text-[10px] font-mono uppercase text-[#646864] block mb-1">
                    CURRENT BASELINE
                  </span>
                  <div className="text-2xl font-mono font-semibold text-[#0A0F0D]">
                    565 <span className="text-xs font-normal text-[#646864]">Q/acre</span>
                  </div>
                  <span className="text-[11px] text-[#646864]">
                    3x/week furrow
                  </span>
                </div>
                <div className="bg-white rounded-2xl border border-[#E6E6E1] p-4">
                  <span className="text-[10px] font-mono uppercase text-[#646864] block mb-1">
                    SIMULATED SCENARIO
                  </span>
                  <div className="text-2xl font-mono font-semibold text-[#1B4332]">
                    607 <span className="text-xs font-normal text-[#646864]">Q/acre</span>
                  </div>
                  <span className="text-[11px] text-[#1B4332] font-medium">
                    Daily Drip + Integrated Pest
                  </span>
                </div>
                <div className="bg-[#1B4332] rounded-2xl p-4 text-white">
                  <span className="text-[10px] font-mono uppercase text-emerald-200 block mb-1">
                    PROJECTED UPLIFT
                  </span>
                  <div className="text-2xl font-mono font-semibold text-emerald-300">
                    +42.0 <span className="text-xs font-normal text-emerald-100">Q/acre</span>
                  </div>
                  <span className="text-[11px] text-emerald-100">
                    +10.4 tonnes/ha gain
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================================================
          SECTION 4: CLOSED-LOOP ARCHITECTURE (3 STEPS)
          ================================================== */}
      <section className="py-24 bg-[#F7F7F5] border-y border-[#E6E6E1] agri-grid-pattern">
        <div className="max-w-7xl mx-auto px-6 md:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div>
              <span className="agri-eyebrow block mb-3">
                Closed-Loop Digital Twin
              </span>
              <h2 className="font-serif text-4xl sm:text-5xl font-normal tracking-[-0.025em] text-[#0A0F0D]">
                From Soil Health Card to Harvest.
              </h2>
            </div>
            <Link
              to="/recommendations"
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#0A0F0D] bg-white border border-[#E6E6E1] px-5 py-2.5 rounded-full hover:border-[#0A0F0D] transition-colors self-start"
            >
              <span>View Action Engine</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                step: "01",
                title: "Sense & Sync",
                desc: "Ingest Soil Health Card NPK values, cultivar genetics, irrigation cadence, and Copernicus Sentinel-2 vegetation indices into your parcel twin.",
              },
              {
                step: "02",
                title: "Predict & Attribute",
                desc: "Run the XGBoost yield model and SHAP explainer to isolate which nutrients, moisture levels, or weather windows drive your harvest.",
              },
              {
                step: "03",
                title: "Act in Your Language",
                desc: "Receive prioritized, jargon-free field actions in English, Hindi, Marathi, Gujarati, Kannada, Telugu, Tamil, or Punjabi.",
              },
            ].map((item) => (
              <div key={item.step} className="agri-card p-7 bg-white">
                <div className="text-xs font-mono font-semibold text-[#1B4332] bg-[#EAF3EC] w-9 h-9 rounded-xl flex items-center justify-center mb-5">
                  {item.step}
                </div>
                <h3 className="font-serif text-2xl text-[#0A0F0D] mb-2.5">
                  {item.title}
                </h3>
                <p className="text-sm text-[#646864] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================================================
          SECTION 5: SUGARCANE CULTIVARS
          ================================================== */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6 md:px-10">
          <div className="max-w-2xl mb-12">
            <span className="agri-eyebrow block mb-3">
              Dedicated to Saccharum officinarum
            </span>
            <h2 className="font-serif text-4xl sm:text-5xl font-normal tracking-[-0.025em] text-[#0A0F0D]">
              Calibrated for India&apos;s premier sugarcane varieties.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {varieties.map((v) => (
              <div
                key={v.code}
                className="agri-card-interactive p-6 flex flex-col justify-between"
              >
                <div>
                  <span className="text-[11px] font-mono font-semibold text-[#1B4332] bg-[#EAF3EC] px-2.5 py-1 rounded-full inline-block mb-4">
                    {v.tag}
                  </span>
                  <h3 className="font-serif text-2xl text-[#0A0F0D]">
                    {v.code}
                  </h3>
                  <div className="text-xs font-medium text-[#646864] mb-3">
                    {v.alias}
                  </div>
                  <p className="text-xs text-[#646864] leading-relaxed">
                    {v.note}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================================================
          SECTION 6: FLAGSHIP CLOSING CTA BANNER
          ================================================== */}
      <section className="px-6 md:px-10 pb-8">
        <div className="max-w-7xl mx-auto rounded-3xl bg-[#111111] text-white p-10 sm:p-16 border border-[#222220] shadow-brand-lg">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-neutral-400 mb-4">
              Ready to Inspect Your Twin
            </span>
            <h2 className="font-serif text-4xl sm:text-5xl md:text-6xl font-normal tracking-tight leading-[1.02] mb-5">
              Precision intelligence for every acre of cane.
            </h2>
            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed mb-8">
              Launch the pre-loaded Kasba Bawada, Kolhapur demonstration farm or
              create your own farmer profile in under 60 seconds.
            </p>
            <div className="flex flex-wrap items-center gap-3.5">
              <Link
                to="/farm"
                className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 bg-white text-[#0A0F0D] hover:bg-emerald-50 text-sm font-semibold transition-all shadow-brand-md"
              >
                <span>Open Demo Farm</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 bg-white/10 hover:bg-white/15 border border-white/20 text-white text-sm font-medium transition-all"
              >
                <span>Create Farmer Account</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};
