import React, { useEffect, useState } from "react";
import { useFarm } from "../context/FarmContext";
import { useI18n } from "../i18n";
import { api } from "../services/api";
import {
  Droplets,
  Sprout,
  Bug,
  Sliders,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  History,
  PlusCircle,
} from "lucide-react";
import { Link } from "react-router-dom";

interface RecommendationItem {
  key: string;
  fieldId: string;
  fieldCode: string;
  fieldName: string;
  cropStage: string;
  category: "water" | "soil" | "pest" | "crop_health" | "general";
  issue: string;
  whyItMatters: string;
  recommendedAction: string;
  priority: "high" | "medium" | "low";
  timeframe: string;
  expectedOutcome: string;
  supportingData: string;
  historicalContext?: string | null;
}

interface InterventionRecord {
  _id: string;
  fieldId: string;
  fieldCode: string;
  fieldName: string;
  cropStage: string;
  category: string;
  issue: string;
  recommendedAction: string;
  status: "planned" | "in_progress" | "completed" | "skipped";
  implementedDate?: string;
  quantityUsed?: string;
  farmerObservation?: string;
  initialSnapshot?: {
    soilMoisturePct?: number;
    ndvi?: number;
    nitrogen?: number;
  };
  observations?: Array<{
    soilMoisturePct?: number;
    ndvi?: number;
    nitrogen?: number;
    note?: string;
    recordedAt: string;
  }>;
  outcome?: {
    status: "measured_improvement" | "no_significant_change" | "deterioration" | "insufficient_data";
    summary: string;
    dataAvailability: string;
    reliabilityNote: string;
  };
}

export const RecommendationsPage: React.FC = () => {
  const { farm, fields, selectedField, setSelectedField, refreshFarmData } = useFarm();
  const { t } = useI18n();

  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [interventions, setInterventions] = useState<InterventionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [parcelFilter, setParcelFilter] = useState<string>("all");

  // Action tracking form state per recommendation key
  const [trackingKey, setTrackingKey] = useState<string | null>(null);
  const [actionStatus, setActionStatus] = useState<"planned" | "in_progress" | "completed" | "skipped">("completed");
  const [implementedDate, setImplementedDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [quantityUsed, setQuantityUsed] = useState<string>("");
  const [farmerObservation, setFarmerObservation] = useState<string>("");
  const [savingAction, setSavingAction] = useState(false);

  // Follow-up observation form state per intervention ID
  const [obsInterventionId, setObsInterventionId] = useState<string | null>(null);
  const [obsMoisture, setObsMoisture] = useState<string>("");
  const [obsNdvi, setObsNdvi] = useState<string>("");
  const [obsNitrogen, setObsNitrogen] = useState<string>("");
  const [obsNote, setObsNote] = useState<string>("");
  const [savingObs, setSavingObs] = useState(false);

  const activePlot = selectedField || fields[0] || null;

  const loadClosedLoopData = async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await api.getInterventions(farm?._id || "default");
      setRecommendations(res.data?.recommendations || []);
      setInterventions(res.data?.interventions || []);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || "Unable to load parcel recommendations.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClosedLoopData();
  }, [farm?._id]);

  const handleSaveIntervention = async (rec: RecommendationItem) => {
    try {
      setSavingAction(true);
      setErrorMsg(null);
      await api.createIntervention({
        farmId: farm?._id,
        fieldId: rec.fieldId,
        recommendationId: rec.key,
        category: rec.category,
        issue: rec.issue,
        whyItMatters: rec.whyItMatters,
        recommendedAction: rec.recommendedAction,
        priority: rec.priority,
        timeframe: rec.timeframe,
        expectedOutcome: rec.expectedOutcome,
        supportingData: rec.supportingData,
        status: actionStatus,
        implementedDate,
        quantityUsed,
        farmerObservation,
      });
      setTrackingKey(null);
      setQuantityUsed("");
      setFarmerObservation("");
      await loadClosedLoopData();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || "Failed to record intervention.");
    } finally {
      setSavingAction(false);
    }
  };

  const handleStatusChange = async (id: string, status: "planned" | "in_progress" | "completed" | "skipped") => {
    try {
      setErrorMsg(null);
      await api.updateIntervention(id, { status });
      await loadClosedLoopData();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || "Failed to update intervention status.");
    }
  };

  const handleSubmitObservation = async (id: string) => {
    try {
      setSavingObs(true);
      setErrorMsg(null);
      await api.recordObservation(id, {
        soilMoisturePct: obsMoisture !== "" ? Number(obsMoisture) : undefined,
        ndvi: obsNdvi !== "" ? Number(obsNdvi) : undefined,
        nitrogen: obsNitrogen !== "" ? Number(obsNitrogen) : undefined,
        note: obsNote,
      });
      setObsInterventionId(null);
      setObsMoisture("");
      setObsNdvi("");
      setObsNitrogen("");
      setObsNote("");
      await loadClosedLoopData();
      if (refreshFarmData) await refreshFarmData();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || "Failed to save post-intervention observation.");
    } finally {
      setSavingObs(false);
    }
  };

  const getCategoryMeta = (cat: string) => {
    if (cat === "water") return { icon: Droplets, label: t("cardWaterStatus"), link: "/water", linkText: t("actionWaterLink") };
    if (cat === "soil") return { icon: Sprout, label: t("cardSoilStatus"), link: "/soil", linkText: t("actionSoilLink") };
    return { icon: Bug, label: t("factorPest"), link: "/crop-health", linkText: t("actionPestLink") };
  };

  const getOutcomeBadge = (status?: string) => {
    switch (status) {
      case "measured_improvement":
        return { text: "Measured Improvement", cls: "bg-[#E9F3EC] text-[#1C3D2E] border-[#C5DEC9]" };
      case "deterioration":
        return { text: "Deterioration Detected", cls: "bg-[#FCECE9] text-[#9A342D] border-[#F0C7C2]" };
      case "no_significant_change":
        return { text: "No Significant Change", cls: "bg-[#F3F3F0] text-[#575753] border-[#E4E4DF]" };
      default:
        return { text: "Outcome Pending", cls: "bg-[#FBF5E8] text-[#8A5A19] border-[#EAD6B0]" };
    }
  };

  const visibleRecs =
    parcelFilter === "all"
      ? recommendations
      : recommendations.filter((r) => r.fieldId === parcelFilter);

  const visibleInterventions =
    parcelFilter === "all"
      ? interventions
      : interventions.filter((i) => i.fieldId === parcelFilter);

  return (
    <div className="min-h-screen bg-[#F8F8F6] text-[#111111] font-sans px-5 md:px-10 py-9 max-w-[1200px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 pb-6 border-b border-[#E4E4DF] gap-4">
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

      {/* Parcel Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6">
        <button
          onClick={() => setParcelFilter("all")}
          className={`px-3.5 py-1.5 rounded-full text-xs font-mono transition-colors shrink-0 border ${
            parcelFilter === "all"
              ? "bg-[#111111] text-white border-[#111111]"
              : "bg-white text-[#575753] border-[#E4E4DF] hover:border-[#111111]"
          }`}
        >
          All Parcels ({recommendations.length})
        </button>
        {fields.map((f) => (
          <button
            key={f._id}
            onClick={() => {
              setParcelFilter(f._id);
              setSelectedField(f);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-mono transition-colors shrink-0 border ${
              parcelFilter === f._id
                ? "bg-[#111111] text-white border-[#111111]"
                : "bg-white text-[#575753] border-[#E4E4DF] hover:border-[#111111]"
            }`}
          >
            {f.code}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 rounded-xl bg-[#FCECE9] border border-[#F0C7C2] text-xs text-[#9A342D] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Actionable Parcel-Level Recommendations */}
      {loading ? (
        <div className="p-10 rounded-2xl bg-white border border-[#E4E4DF] text-center text-xs text-[#575753] mb-10">
          Analyzing parcel telemetry, crop stage, and historical outcomes...
        </div>
      ) : visibleRecs.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white border border-[#E4E4DF] text-center text-xs text-[#575753] mb-10">
          All monitored indicators for the selected parcel are within target operating range.
        </div>
      ) : (
        <div className="space-y-4 mb-10">
          {visibleRecs.map((rec, idx) => {
            const meta = getCategoryMeta(rec.category);
            const Icon = meta.icon;
            const isTracking = trackingKey === rec.key;
            const existingForRec = interventions.find(
              (i) => i.fieldId === rec.fieldId && i.recommendedAction === rec.recommendedAction
            );

            return (
              <div
                key={rec.key}
                className="p-6 sm:p-8 rounded-2xl bg-white border border-[#E4E4DF] hover:border-[#BDBDB7] transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.09em] text-[#575753]">
                    <Icon className="w-4 h-4 text-[#111111]" strokeWidth={1.5} />
                    <span>{meta.label}</span>
                    <span className="text-[#D4D4CE]">·</span>
                    <span className="text-[#111111] font-semibold">{rec.fieldCode}</span>
                    <span className="text-[#D4D4CE]">·</span>
                    <span>{rec.cropStage}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full border ${
                        rec.priority === "high"
                          ? "bg-[#FCECE9] text-[#9A342D] border-[#F0C7C2]"
                          : rec.priority === "medium"
                          ? "bg-[#FBF5E8] text-[#8A5A19] border-[#EAD6B0]"
                          : "bg-[#F3F3F0] text-[#575753] border-[#E4E4DF]"
                      }`}
                    >
                      {rec.priority} priority
                    </span>
                    <span className="text-xs font-mono text-[#8C8C86]">0{idx + 1}</span>
                  </div>
                </div>

                <h2 className="font-serif text-2xl text-[#111111] mb-1">
                  {rec.recommendedAction}
                </h2>
                <p className="text-xs text-[#575753] mb-4">
                  Issue: {rec.issue} · Timeframe: <strong className="text-[#111111]">{rec.timeframe}</strong>
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#F0F0EC]">
                  <div className="p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF]">
                    <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[#8C8C86] block mb-1.5">
                      {t("actionWhyLabel")}
                    </span>
                    <p className="text-xs text-[#575753] leading-relaxed">{rec.whyItMatters}</p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF]">
                    <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[#8C8C86] block mb-1.5">
                      Expected Outcome & Supporting Data
                    </span>
                    <p className="text-xs text-[#111111] font-medium mb-1">{rec.expectedOutcome}</p>
                    <p className="text-[11px] text-[#575753] leading-relaxed">{rec.supportingData}</p>
                  </div>
                </div>

                {rec.historicalContext && (
                  <div className="mt-3 p-3.5 rounded-xl bg-[#F3F3F0] border border-[#E4E4DF] flex items-start gap-2 text-xs text-[#1C3D2E]">
                    <History className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{rec.historicalContext}</span>
                  </div>
                )}

                {/* Action Tracking Bar */}
                <div className="mt-4 pt-4 border-t border-[#F0F0EC] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {existingForRec ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 rounded-full bg-[#E9F3EC] text-[#1C3D2E] border border-[#C5DEC9]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Tracked: {existingForRec.status.replace("_", " ")}
                      </span>
                    ) : (
                      <button
                        onClick={() => setTrackingKey(isTracking ? null : rec.key)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#111111] hover:bg-[#1C3D2E] text-white px-4 py-2 rounded-full transition-colors"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>{isTracking ? "Cancel" : "Log Farmer Action"}</span>
                      </button>
                    )}
                  </div>

                  <Link
                    to={meta.link}
                    className="text-xs font-semibold text-[#111111] hover:underline inline-flex items-center gap-1"
                  >
                    <span>
                      {t("btnCheck")} {meta.linkText}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {/* Inline Action Logging Form */}
                {isTracking && (
                  <div className="mt-4 p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF] space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-mono uppercase text-[#575753] mb-1">
                          Action Status
                        </label>
                        <select
                          value={actionStatus}
                          onChange={(e) => setActionStatus(e.target.value as any)}
                          className="w-full bg-white border border-[#E4E4DF] rounded-xl px-3 py-2 text-xs text-[#111111]"
                        >
                          <option value="planned">Planned</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                          <option value="skipped">Skipped</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono uppercase text-[#575753] mb-1">
                          Implementation Date
                        </label>
                        <input
                          type="date"
                          value={implementedDate}
                          onChange={(e) => setImplementedDate(e.target.value)}
                          className="w-full bg-white border border-[#E4E4DF] rounded-xl px-3 py-2 text-xs text-[#111111]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono uppercase text-[#575753] mb-1">
                          Quantity Used (Water / Input)
                        </label>
                        <input
                          type="text"
                          placeholder={rec.category === "water" ? "e.g. 25 mm drip" : "e.g. 45 kg/ha Urea"}
                          value={quantityUsed}
                          onChange={(e) => setQuantityUsed(e.target.value)}
                          className="w-full bg-white border border-[#E4E4DF] rounded-xl px-3 py-2 text-xs text-[#111111]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono uppercase text-[#575753] mb-1">
                        Field Observation (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="Notes on soil condition, application timing, or crop response..."
                        value={farmerObservation}
                        onChange={(e) => setFarmerObservation(e.target.value)}
                        className="w-full bg-white border border-[#E4E4DF] rounded-xl px-3 py-2 text-xs text-[#111111]"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        disabled={savingAction}
                        onClick={() => handleSaveIntervention(rec)}
                        className="px-5 py-2 rounded-full bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-semibold disabled:opacity-50"
                      >
                        {savingAction ? "Saving..." : "Save Intervention"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Closed-Loop Post-Intervention Monitoring & Outcome Evaluation */}
      <div className="bg-white rounded-2xl border border-[#E4E4DF] p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 pb-4 border-b border-[#E4E4DF]">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86] block mb-1">
              CLOSED-LOOP FARM INTELLIGENCE
            </span>
            <h2 className="font-serif text-2xl text-[#111111]">
              Tracked Interventions & Measured Outcomes
            </h2>
          </div>
          <Link
            to="/history"
            className="text-xs font-semibold text-[#111111] hover:underline inline-flex items-center gap-1"
          >
            <span>View Full Past Records</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {visibleInterventions.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#575753]">
            No interventions logged yet. Log a farmer action above to begin post-intervention outcome tracking.
          </div>
        ) : (
          <div className="space-y-4">
            {visibleInterventions.map((item) => {
              const badge = getOutcomeBadge(item.outcome?.status);
              const isRecordingObs = obsInterventionId === item._id;
              const latestObs =
                item.observations && item.observations.length > 0
                  ? item.observations[item.observations.length - 1]
                  : null;

              return (
                <div key={item._id} className="p-5 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF]">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <span className="font-semibold text-[#111111]">{item.fieldCode}</span>
                      <span className="text-[#8C8C86]">·</span>
                      <span className="text-[#575753]">{item.cropStage}</span>
                      {item.quantityUsed && (
                        <>
                          <span className="text-[#8C8C86]">·</span>
                          <span className="text-[#111111]">{item.quantityUsed}</span>
                        </>
                      )}
                    </div>
                    <span className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full border ${badge.cls}`}>
                      {badge.text}
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-[#111111] mb-2">{item.recommendedAction}</p>

                  {/* Status Controls */}
                  <div className="flex flex-wrap items-center gap-1.5 mb-3">
                    {(["planned", "in_progress", "completed", "skipped"] as const).map((st) => (
                      <button
                        key={st}
                        onClick={() => handleStatusChange(item._id, st)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-mono border transition-colors ${
                          item.status === st
                            ? "bg-[#111111] text-white border-[#111111]"
                            : "bg-white text-[#575753] border-[#E4E4DF] hover:border-[#111111]"
                        }`}
                      >
                        {st.replace("_", " ")}
                      </button>
                    ))}
                  </div>

                  {/* Baseline vs Post-Intervention Snapshot */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white p-3.5 rounded-xl border border-[#E4E4DF]">
                    <div>
                      <span className="text-[10px] font-mono uppercase text-[#8C8C86] block">Initial Condition</span>
                      <span className="text-[#111111] font-mono">
                        H₂O {item.initialSnapshot?.soilMoisturePct ?? "—"}% · N {item.initialSnapshot?.nitrogen ?? "—"} · NDVI {item.initialSnapshot?.ndvi ?? "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-mono uppercase text-[#8C8C86] block">Post-Intervention</span>
                      <span className="text-[#111111] font-mono">
                        {latestObs
                          ? `H₂O ${latestObs.soilMoisturePct ?? "—"}% · N ${latestObs.nitrogen ?? "—"} · NDVI ${latestObs.ndvi ?? "—"}`
                          : "No follow-up recorded"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-mono uppercase text-[#8C8C86] block">Evaluation</span>
                      <span className="text-[#575753]">
                        {item.outcome?.summary || "Outcome pending — additional observations required."}
                      </span>
                    </div>
                  </div>

                  {item.outcome?.reliabilityNote && (
                    <p className="text-[11px] text-[#575753] mt-2 flex items-center gap-1.5">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>
                        {item.outcome.dataAvailability}: {item.outcome.reliabilityNote}
                      </span>
                    </p>
                  )}

                  <div className="mt-3 flex justify-end">
                    <button
                      onClick={() => setObsInterventionId(isRecordingObs ? null : item._id)}
                      className="text-xs font-semibold text-[#1B4332] hover:underline"
                    >
                      {isRecordingObs ? "Close Observation Form" : "+ Record Post-Intervention Observation"}
                    </button>
                  </div>

                  {isRecordingObs && (
                    <div className="mt-3 p-4 rounded-xl bg-white border border-[#E4E4DF] space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[10px] font-mono uppercase text-[#575753] mb-1">
                            Observed Soil Moisture (%)
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            placeholder="e.g. 36.5"
                            value={obsMoisture}
                            onChange={(e) => setObsMoisture(e.target.value)}
                            className="w-full bg-[#F8F8F6] border border-[#E4E4DF] rounded-xl px-3 py-2 text-xs text-[#111111]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-mono uppercase text-[#575753] mb-1">
                            Observed Nitrogen (kg/ha)
                          </label>
                          <input
                            type="number"
                            placeholder="e.g. 255"
                            value={obsNitrogen}
                            onChange={(e) => setObsNitrogen(e.target.value)}
                            className="w-full bg-[#F8F8F6] border border-[#E4E4DF] rounded-xl px-3 py-2 text-xs text-[#111111]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-mono uppercase text-[#575753] mb-1">
                            Observed Canopy NDVI
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            placeholder="e.g. 0.85"
                            value={obsNdvi}
                            onChange={(e) => setObsNdvi(e.target.value)}
                            className="w-full bg-[#F8F8F6] border border-[#E4E4DF] rounded-xl px-3 py-2 text-xs text-[#111111]"
                          />
                        </div>
                      </div>
                      <input
                        type="text"
                        placeholder="Observation note (e.g. soil probe check 48h after drip cycle)..."
                        value={obsNote}
                        onChange={(e) => setObsNote(e.target.value)}
                        className="w-full bg-[#F8F8F6] border border-[#E4E4DF] rounded-xl px-3 py-2 text-xs text-[#111111]"
                      />
                      <div className="flex justify-end">
                        <button
                          disabled={savingObs}
                          onClick={() => handleSubmitObservation(item._id)}
                          className="px-4 py-2 rounded-full bg-[#111111] hover:bg-[#1C3D2E] text-white text-xs font-semibold disabled:opacity-50"
                        >
                          {savingObs ? "Evaluating..." : "Save & Evaluate Outcome"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
