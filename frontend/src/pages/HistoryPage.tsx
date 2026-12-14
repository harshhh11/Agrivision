import React, { useEffect, useState } from "react";
import { useFarm } from "../context/FarmContext";
import { useI18n } from "../i18n";
import { api } from "../services/api";
import { Clock, Sliders, CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";

export const HistoryPage: React.FC = () => {
  const { farm } = useFarm();
  const { t, formatYield } = useI18n();
  const [events, setEvents] = useState<any[]>([]);
  const [interventions, setInterventions] = useState<any[]>([]);
  const [actualHarvests, setActualHarvests] = useState<any[]>([]);
  const [predictions, setPredictions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadHistory = async () => {
      try {
        setLoading(true);
        const res = await api.getHistory(farm?._id || "default");
        if (!mounted) return;
        setEvents(res.data?.events || []);
        setInterventions(res.data?.interventions || []);
        setActualHarvests(res.data?.actualHarvestRecords || []);
        setPredictions(res.data?.yieldRecords || []);
      } catch {
        // Graceful empty state if offline
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadHistory();
    return () => {
      mounted = false;
    };
  }, [farm?._id]);

  const formatDateLabel = (iso?: string) => {
    if (!iso) return "Recent";
    const d = new Date(iso);
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
  };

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

      {/* Closed-Loop Intervention Outcomes Summary */}
      {interventions.length > 0 && (
        <div className="bg-white border border-[#E4E4DF] rounded-2xl overflow-hidden mb-8">
          <div className="px-6 py-4 border-b border-[#E4E4DF] flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-[0.09em] text-[#575753]">
              Tracked Interventions & Outcomes ({interventions.length})
            </span>
            <Link to="/recommendations" className="text-xs font-semibold text-[#1B4332] hover:underline">
              Manage Actions →
            </Link>
          </div>
          <div className="divide-y divide-[#E4E4DF]">
            {interventions.map((iv) => (
              <div key={iv._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono text-[#575753] mb-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1C3D2E]" />
                    <span className="font-semibold text-[#111111]">{iv.fieldCode}</span>
                    <span>·</span>
                    <span className="uppercase">{iv.status.replace("_", " ")}</span>
                    {iv.quantityUsed && (
                      <>
                        <span>·</span>
                        <span>{iv.quantityUsed}</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-[#111111]">{iv.recommendedAction}</p>
                  <p className="text-xs text-[#575753] mt-0.5">
                    {iv.outcome?.summary || "Outcome pending — additional observations required."}
                  </p>
                </div>
                <span className="text-[11px] font-mono px-3 py-1 rounded-full bg-[#F3F3F0] border border-[#E4E4DF] text-[#111111] self-start sm:self-center shrink-0">
                  {iv.outcome?.status ? iv.outcome.status.replace(/_/g, " ") : iv.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actual Harvest Records (Predicted vs Actual) */}
      {actualHarvests.length > 0 && (
        <div className="bg-white border border-[#E4E4DF] rounded-2xl overflow-hidden mb-8">
          <div className="px-6 py-4 border-b border-[#E4E4DF] flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-[0.09em] text-[#575753]">
              Recorded Actual Harvests ({actualHarvests.length})
            </span>
            <Link to="/predictions" className="text-xs font-semibold text-[#1B4332] hover:underline">
              Harvest Planner →
            </Link>
          </div>
          <div className="divide-y divide-[#E4E4DF]">
            {actualHarvests.map((hr) => (
              <div key={hr._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono text-[#575753] mb-1">
                    <span className="font-semibold text-[#111111]">{hr.fieldCode}</span>
                    <span>·</span>
                    <span>{formatDateLabel(hr.actualHarvestDate)}</span>
                  </div>
                  <p className="text-sm font-semibold text-[#111111]">
                    Actual: {hr.actualQuantityQ} Q ({hr.actualYieldQAcre} Q/ac)
                  </p>
                  <p className="text-xs text-[#575753] mt-0.5">
                    Predicted: {hr.predictedQuantityQ} Q ({hr.predictedYieldQAcre} Q/ac)
                  </p>
                </div>
                <span className="text-[11px] font-mono px-3 py-1 rounded-full bg-[#F3F3F0] border border-[#E4E4DF] text-[#111111] self-start sm:self-center shrink-0">
                  Error: {hr.predictionErrorQ >= 0 ? "+" : ""}{hr.predictionErrorQ} Q ({hr.predictionErrorPct}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Unified Timeline Ledger */}
      <div className="bg-white border border-[#E4E4DF] rounded-2xl divide-y divide-[#E4E4DF] overflow-hidden mb-10">
        {loading ? (
          <div className="p-8 text-center text-xs text-[#575753]">Loading farm records...</div>
        ) : events.length === 0 && predictions.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#575753]">
            No farm events recorded yet. Actions and yield recalculations will appear here automatically.
          </div>
        ) : (
          <>
            {events.map((ev, idx) => (
              <div
                key={ev._id || idx}
                className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FBFBF9] transition-colors"
              >
                <div className="flex items-start gap-4">
                  <div className="px-3 py-2 rounded-lg bg-[#F3F3F0] border border-[#E4E4DF] text-[#111111] text-xs font-mono font-medium text-center shrink-0 w-20">
                    {formatDateLabel(ev.timestamp || ev.createdAt)}
                  </div>
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-[0.09em] text-[#8C8C86] block mb-0.5">
                      {ev.eventType} {ev.fieldName ? `· ${ev.fieldName}` : ""}
                    </span>
                    <h3 className="text-base font-semibold text-[#111111] mb-1">{ev.title}</h3>
                    <p className="text-xs text-[#575753]">{ev.description}</p>
                  </div>
                </div>
              </div>
            ))}

            {predictions.slice(0, 5).map((pred, idx) => {
              const yFmt = formatYield(pred.predictedYieldTonnesHa || 138.5, pred.predictedYieldQAcre || 560.5);
              return (
                <div
                  key={pred._id || `pred-${idx}`}
                  className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FBFBF9] transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <div className="px-3 py-2 rounded-lg bg-[#F3F3F0] border border-[#E4E4DF] text-[#111111] text-xs font-mono font-medium text-center shrink-0 w-20">
                      {formatDateLabel(pred.timestamp || pred.createdAt)}
                    </div>
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-[0.09em] text-[#8C8C86] block mb-0.5">
                        Model Forecast · {pred.modelVersion || "v2.0.0"}
                      </span>
                      <h3 className="text-base font-semibold text-[#111111] mb-1">
                        Sugarcane Yield Estimate ({pred.seedVariety || "Co 86032"})
                      </h3>
                      <p className="text-xs text-[#575753]">
                        Parcel yield forecast recorded from live agronomic parameters.
                      </p>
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
          </>
        )}
      </div>
    </div>
  );
};
