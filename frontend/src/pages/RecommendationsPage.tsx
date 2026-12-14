import React from "react";
import { useFarm } from "../context/FarmContext";
import { useI18n } from "../i18n";
import { Droplets, Sprout, Bug, Sliders, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

export const RecommendationsPage: React.FC = () => {
  const { fields, selectedField } = useFarm();
  const { t } = useI18n();

  const activePlot = selectedField || fields[0] || null;

  const actions = [
    {
      id: "water",
      icon: Droplets,
      category: t("cardWaterStatus"),
      title: t("actionWaterTitle"),
      why: t("actionWaterWhy"),
      whatToCheck: t("actionWaterCheck"),
      link: "/water",
      linkText: t("actionWaterLink"),
    },
    {
      id: "soil",
      icon: Sprout,
      category: t("cardSoilStatus"),
      title: t("actionSoilTitle"),
      why: t("actionSoilWhy"),
      whatToCheck: t("actionSoilCheck"),
      link: "/soil",
      linkText: t("actionSoilLink"),
    },
    {
      id: "pest",
      icon: Bug,
      category: t("factorPest"),
      title: t("actionPestTitle"),
      why: t("actionPestWhy"),
      whatToCheck: t("actionPestCheck"),
      link: "/crop-health",
      linkText: t("actionPestLink"),
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8F8F6] text-[#111111] font-sans px-5 md:px-10 py-9 max-w-[1200px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 pb-6 border-b border-[#E4E4DF] gap-4">
        <div>
          <div className="flex items-center gap-2 mb-3 text-[11px] font-mono text-[#575753]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#1C3D2E]" />
            <span>
              {t("demoBadge")} / {activePlot?.name}
            </span>
          </div>
          <h1 className="font-serif text-4xl md:text-5xl font-normal tracking-[-0.025em] text-[#111111]">
            {t("whatShouldIDoTitle")}
          </h1>
          <p className="text-[15px] text-[#575753] mt-2">
            {t("whatShouldIDoSubtitle")}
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

      {/* Action Cards List */}
      <div className="space-y-4 mb-10">
        {actions.map((act, idx) => {
          const Icon = act.icon;
          return (
            <div
              key={act.id}
              className="p-6 sm:p-8 rounded-2xl bg-white border border-[#E4E4DF] hover:border-[#BDBDB7] transition-colors"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.09em] text-[#575753]">
                  <Icon className="w-4 h-4 text-[#111111]" strokeWidth={1.5} />
                  <span>{act.category}</span>
                </div>
                <span className="text-xs font-mono text-[#8C8C86]">
                  0{idx + 1}
                </span>
              </div>

              <h2 className="font-serif text-2xl text-[#111111] mb-4">
                {act.title}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#F0F0EC]">
                <div className="p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF]">
                  <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[#8C8C86] block mb-1.5">
                    {t("actionWhyLabel")}
                  </span>
                  <p className="text-xs text-[#575753] leading-relaxed">
                    {act.why}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF]">
                  <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[#8C8C86] block mb-1.5">
                    {t("actionCheckLabel")}
                  </span>
                  <p className="text-xs text-[#575753] leading-relaxed">
                    {act.whatToCheck}
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-3 flex items-center justify-end">
                <Link
                  to={act.link}
                  className="text-xs font-semibold text-[#111111] hover:underline inline-flex items-center gap-1"
                >
                  <span>
                    {t("btnCheck")} {act.linkText}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
