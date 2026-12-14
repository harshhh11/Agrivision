import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { useI18n, Language, languageList } from "../i18n";
import { useAuth } from "../context/AuthContext";
import { ProfileDropdown } from "./ProfileDropdown";
import { BrandLogo } from "./BrandLogo";
import {
  Globe,
  ChevronDown,
  Menu,
  X,
  Layers,
  ArrowUpRight,
} from "lucide-react";

export const Navbar: React.FC = () => {
  const location = useLocation();
  const { language, setLanguage, unit, setUnit, t } = useI18n();
  const { farmerProfile } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const langDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        langDropdownRef.current &&
        !langDropdownRef.current.contains(event.target as Node)
      ) {
        setLangDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setLangDropdownOpen(false);
  }, [location.pathname]);

  const navLinks = [
    {
      name: t("navMyFarm"),
      path: "/farm",
      isActive:
        location.pathname === "/dashboard" ||
        location.pathname === "/farm",
    },
    {
      name: language === "en" ? "Crop & Satellite" : t("navMyCrop"),
      path: "/crop-health",
      isActive:
        location.pathname === "/crop-health" ||
        location.pathname === "/water" ||
        location.pathname === "/soil" ||
        location.pathname === "/insights",
    },
    {
      name: language === "en" ? "Yield & Harvest" : t("cardExpectedCrop"),
      path: "/predictions",
      isActive: location.pathname === "/predictions",
    },
    {
      name: t("navWhatIf"),
      path: "/simulation",
      isActive:
        location.pathname === "/simulation" ||
        location.pathname === "/what-if",
    },
    {
      name: t("navWhatShouldIDo"),
      path: "/recommendations",
      isActive:
        location.pathname === "/recommendations" ||
        location.pathname === "/what-should-i-do",
    },
    {
      name: t("navPastRecords"),
      path: "/history",
      isActive: location.pathname === "/history",
    },
  ];

  const languageLabels: Record<Language, string> = {
    en: "English",
    hi: "हिंदी",
    mr: "मराठी",
    gu: "ગુજરાતી",
    kn: "ಕನ್ನಡ",
    te: "తెలుగు",
    ta: "தமிழ்",
    pa: "ਪੰਜਾਬੀ",
  };

  return (
    <header className="sticky top-0 z-[1000] w-full bg-white/85 backdrop-blur-xl border-b border-[#E6E6E1] transition-all">
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 h-16 flex items-center justify-between gap-4">
        {/* LEFT: Brand Mark */}
        <Link
          to="/"
          className="group flex items-center shrink-0 transition-opacity hover:opacity-90"
        >
          <BrandLogo variant="dark" size="sm" />
        </Link>

        {/* CENTER: Floating Pill Navigation */}
        <nav className="hidden lg:flex items-center gap-1 bg-[#F3F3F0] p-1 rounded-full border border-[#E6E6E1]/80">
          {navLinks.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`relative text-[13px] px-4 py-1.5 rounded-full transition-all duration-200 whitespace-nowrap ${
                item.isActive
                  ? "bg-white text-[#0A0F0D] font-semibold shadow-[0_1px_3px_rgba(10,15,13,0.08)]"
                  : "text-[#646864] font-medium hover:text-[#0A0F0D]"
              }`}
            >
              {item.name}
            </Link>
          ))}
        </nav>

        {/* RIGHT: Controls & 3D Twin CTA */}
        <div className="hidden sm:flex items-center gap-2.5 shrink-0">
          {/* Unit Toggle */}
          <div className="flex items-center bg-[#F3F3F0] rounded-full p-0.5 border border-[#E6E6E1] text-[11px] font-medium h-9">
            <button
              onClick={() => setUnit("quintals_acre")}
              className={`px-3 py-1 rounded-full transition-all duration-150 ${
                unit === "quintals_acre"
                  ? "bg-white text-[#0A0F0D] shadow-brand-sm font-semibold"
                  : "text-[#646864] hover:text-[#0A0F0D]"
              }`}
              title="Quintals/acre"
            >
              Q/acre
            </button>
            <button
              onClick={() => setUnit("tonnes_ha")}
              className={`px-3 py-1 rounded-full transition-all duration-150 ${
                unit === "tonnes_ha"
                  ? "bg-white text-[#0A0F0D] shadow-brand-sm font-semibold"
                  : "text-[#646864] hover:text-[#0A0F0D]"
              }`}
              title="Tonnes/ha"
            >
              t/ha
            </button>
          </div>

          {/* Language Selector */}
          <div className="relative" ref={langDropdownRef}>
            <button
              onClick={() => setLangDropdownOpen(!langDropdownOpen)}
              className="h-9 px-3.5 rounded-full bg-white border border-[#E6E6E1] hover:border-[#C2C6C0] text-[12px] text-[#3A3E3A] hover:text-[#0A0F0D] flex items-center gap-1.5 transition-all"
              aria-expanded={langDropdownOpen}
              aria-label="Select Language"
            >
              <Globe className="w-3.5 h-3.5 text-[#646864]" strokeWidth={1.75} />
              <span className="font-medium tracking-tight">
                {languageLabels[language]}
              </span>
              <ChevronDown className="w-3 h-3 text-[#8E928E]" />
            </button>

            {langDropdownOpen && (
              <div className="absolute right-0 mt-2 w-44 max-h-80 overflow-y-auto bg-white rounded-2xl shadow-brand-lg border border-[#E6E6E1] py-1.5 z-50 animate-fade-in divide-y divide-neutral-100">
                {languageList.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => {
                      setLanguage(lang.code);
                      setLangDropdownOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2 text-[13px] transition-colors hover:bg-[#F7F7F5] flex items-center justify-between ${
                      language === lang.code
                        ? "font-semibold text-[#0A0F0D] bg-[#F7F7F5]"
                        : "text-[#646864]"
                    }`}
                  >
                    <span className="font-medium">{lang.nativeName}</span>
                    <span className="text-[11px] text-[#9E9E96] font-normal">
                      {lang.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Profile Dropdown */}
          <ProfileDropdown />

          {/* Primary CTA: Digital Twin */}
          <Link
            to="/twin"
            className="h-9 px-4 rounded-full bg-[#1B4332] hover:bg-[#143326] text-white text-[12.5px] font-medium flex items-center gap-1.5 transition-colors active:scale-95"
          >
            <Layers className="w-3.5 h-3.5 text-white/85" />
            <span>{t("navOpenMyFarm")}</span>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-75" />
          </Link>
        </div>

        {/* MOBILE MENU TOGGLE */}
        <div className="flex lg:hidden items-center gap-2">
          <Link
            to="/twin"
            className="h-8.5 px-3.5 py-1.5 rounded-full bg-[#111111] text-white text-[12px] font-medium flex items-center gap-1 sm:hidden"
          >
            <Layers className="w-3 h-3 text-white/80" />
            <span>{t("navOpenMyFarm")}</span>
          </Link>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="w-9 h-9 rounded-full border border-[#E6E6E1] bg-white flex items-center justify-center text-[#0A0F0D] hover:bg-[#F3F3F0] transition-colors"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <Menu className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* MOBILE DROPDOWN DRAWER */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-t border-[#E6E6E1] px-6 py-5 space-y-4 animate-fade-in shadow-brand-lg max-h-[80vh] overflow-y-auto">
          <Link
            to="/profile"
            onClick={() => setMobileMenuOpen(false)}
            className="w-full p-3.5 rounded-2xl bg-[#F7F7F5] hover:bg-[#EFEFEA] border border-[#E6E6E1] flex items-center justify-between text-left transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#0B120E] text-white font-serif text-sm font-bold flex items-center justify-center">
                {farmerProfile?.name
                  ? farmerProfile.name
                      .split(" ")
                      .map((n: string) => n[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()
                  : "FP"}
              </div>
              <div>
                <span className="text-xs font-semibold text-[#0A0F0D] block">
                  {farmerProfile?.name || "Farmer Profile"}
                </span>
                <span className="text-[11px] text-[#646864]">
                  {farmerProfile?.totalAreaAcres || 10.4} Acres •{" "}
                  {farmerProfile?.district || "Maharashtra"}
                </span>
              </div>
            </div>
            <span className="text-xs text-[#1B4332] font-semibold">
              {t("myProfile")} →
            </span>
          </Link>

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

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-[#E6E6E1]">
            <div className="flex flex-col gap-1.5 text-xs">
              <span className="text-[#646864] font-medium">Language:</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {languageList.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => setLanguage(lang.code)}
                    className={`px-2.5 py-1 rounded-full text-xs transition-colors ${
                      language === lang.code
                        ? "bg-[#0B120E] text-white font-medium"
                        : "text-[#646864] bg-[#F3F3F0] hover:bg-[#E6E6E1]"
                    }`}
                  >
                    {lang.nativeName}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-start gap-2 text-xs">
              <span className="text-[#646864] font-medium">Unit:</span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setUnit("quintals_acre")}
                  className={`px-2.5 py-1 rounded-full text-xs ${
                    unit === "quintals_acre"
                      ? "bg-[#0B120E] text-white font-medium"
                      : "text-[#646864] bg-[#F3F3F0]"
                  }`}
                >
                  Q/acre
                </button>
                <button
                  onClick={() => setUnit("tonnes_ha")}
                  className={`px-2.5 py-1 rounded-full text-xs ${
                    unit === "tonnes_ha"
                      ? "bg-[#0B120E] text-white font-medium"
                      : "text-[#646864] bg-[#F3F3F0]"
                  }`}
                >
                  t/ha
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
