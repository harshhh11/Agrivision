import React from "react";
import { useI18n } from "../i18n";
import { Clock, Sliders } from "lucide-react";
import { Link } from "react-router-dom";

export const HistoryPage: React.FC = () => {
  const { t, formatYield } = useI18n();

  const records = [
    {
      date: "22 Sep",
      title: t("rec1Title"),
      expectedCropQ: 560.5,
      expectedCropT: 138.5,
      note: t("rec1Note"),
    },
    {
      date: "18 Sep",
      title: t("rec2Title"),
      expectedCropQ: 555.0,
      expectedCropT: 137.1,
      note: t("rec2Note"),
    },
    {
      date: "10 Sep",
      title: t("rec3Title"),
      expectedCropQ: 548.0,
      expectedCropT: 135.4,
      note: t("rec3Note"),
    },
    {
      date: "01 Sep",
      title: t("rec4Title"),
      expectedCropQ: 535.0,
      expectedCropT: 132.2,
      note: t("rec4Note"),
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8F8F6] text-[#111111] font-sans px-5 md:px-10 py-9 max-w-[1100px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 pb-6 border-b border-[#E4E4DF] gap-4">
        <div>
          <div className="flex items-center gap-2 mb-3 text-[11px] font-mono text-[#575753]">
            <Clock className="w-3.5 h-3.5 text-[#1C3D2E]" strokeWidth={1.5} />
            <span>{t("demoRecordsNotice")}</span>
          </div>
          <h1 className="font-serif text-4xl md:text-5xl font-normal tracking-[-0.025em] text-[#111111]">
            {t("pastRecordsTitle")}
          </h1>
          <p className="text-[15px] text-[#575753] mt-2">
            {t("pastRecordsSubtitle")}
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

      {/* Unified Timeline Ledger */}
      <div className="bg-white border border-[#E4E4DF] rounded-2xl divide-y divide-[#E4E4DF] overflow-hidden mb-10">
        {records.map((rec, idx) => {
          const yFmt = formatYield(rec.expectedCropT, rec.expectedCropQ);
          return (
            <div
              key={idx}
              className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FBFBF9] transition-colors"
            >
              <div className="flex items-start gap-4">
                <div className="px-3 py-2 rounded-lg bg-[#F3F3F0] border border-[#E4E4DF] text-[#111111] text-xs font-mono font-medium text-center shrink-0 w-20">
                  {rec.date}
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#111111] mb-1">
                    {rec.title}
                  </h3>
                  <p className="text-xs text-[#575753]">{rec.note}</p>
                </div>
              </div>

              <div className="sm:text-right shrink-0 pt-2 sm:pt-0 border-t sm:border-0 border-[#F0F0EC]">
                <span className="text-[10px] font-mono text-[#8C8C86] uppercase block">
                  {t("cardExpectedCrop")}
                </span>
                <span className="text-xl font-mono font-semibold text-[#111111] tabular-nums">
                  {yFmt.primary}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
