import React from "react";
import { Link } from "react-router-dom";
import { useI18n } from "../i18n";
import { BrandLogo } from "./BrandLogo";

export const Footer: React.FC = () => {
  const { t } = useI18n();

  return (
    <footer className="bg-white border-t border-[#E6E6E1] py-16 mt-20 text-[#646864] font-sans relative z-10">
      <div className="max-w-7xl mx-auto px-6 md:px-10 grid grid-cols-1 md:grid-cols-4 gap-12">
        <div className="md:col-span-2">
          <div className="mb-4">
            <BrandLogo variant="dark" size="md" showTagline />
          </div>
          <p className="text-sm max-w-md leading-relaxed text-[#646864]">
            {t("footerDesc")}
          </p>
          <div className="mt-6 inline-flex items-center gap-3 px-3.5 py-1.5 rounded-full bg-[#F7F7F5] border border-[#E6E6E1] text-[11px] font-mono text-[#0A0F0D]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>16.7820° N · 74.5240° E</span>
            <span className="text-[#C2C6C0]">|</span>
            <span className="text-[#1B4332] font-semibold">{t("demoBadge")}</span>
          </div>
        </div>

        <div>
          <h4 className="text-[11px] uppercase tracking-[0.12em] text-[#0A0F0D] font-semibold mb-4">
            {t("footerPlatform")}
          </h4>
          <ul className="space-y-2.5 text-[13px]">
            <li>
              <Link to="/twin" className="hover:text-[#0A0F0D] transition-colors">
                {t("navMyFarm")}
              </Link>
            </li>
            <li>
              <Link
                to="/recommendations"
                className="hover:text-[#0A0F0D] transition-colors"
              >
                {t("navWhatShouldIDo")}
              </Link>
            </li>
            <li>
              <Link
                to="/simulation"
                className="hover:text-[#0A0F0D] transition-colors"
              >
                {t("navWhatIf")}
              </Link>
            </li>
            <li>
              <Link
                to="/crop-health"
                className="hover:text-[#0A0F0D] transition-colors"
              >
                {t("footerSatelliteBiomass")}
              </Link>
            </li>
            <li>
              <Link
                to="/history"
                className="hover:text-[#0A0F0D] transition-colors"
              >
                {t("navPastRecords")}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-[11px] uppercase tracking-[0.12em] text-[#0A0F0D] font-semibold mb-4">
            {t("footerGovernance")}
          </h4>
          <ul className="space-y-2.5 text-[13px]">
            <li>
              <Link
                to="/data-quality"
                className="hover:text-[#0A0F0D] transition-colors"
              >
                {t("footerDataQuality")}
              </Link>
            </li>
            <li>
              <Link
                to="/data-quality"
                className="hover:text-[#0A0F0D] transition-colors"
              >
                {t("footerFarmerOwnership")}
              </Link>
            </li>
            <li>
              <span className="text-[#8E928E]">Copernicus Sentinel-2 MSI</span>
            </li>
            <li>
              <span className="text-[#8E928E]">IMD & Agro-Climatic Grid</span>
            </li>
            <li>
              <span className="text-[#8E928E]">ICAR / VSI Soil Survey</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 md:px-10 mt-12 pt-8 border-t border-[#E6E6E1] flex flex-col sm:flex-row items-center justify-between text-xs text-[#8E928E]">
        <p>{t("footerCopyright")}</p>
        <p className="mt-2 sm:mt-0 font-mono text-[11px] tracking-wider text-[#646864]">
          AGRIVISION × PRECISION SUGARCANE INTELLIGENCE
        </p>
      </div>
    </footer>
  );
};
