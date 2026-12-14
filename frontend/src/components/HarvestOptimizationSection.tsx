import React, { useEffect, useState } from "react";
import { useFarm } from "../context/FarmContext";
import { useI18n } from "../i18n";
import { api } from "../services/api";
import { Calendar, CheckCircle2, AlertCircle, Info, Scissors } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";

export const HarvestOptimizationSection: React.FC = () => {
  const { farm, fields, selectedField, setSelectedField } = useFarm();
  const { unit } = useI18n();
  const activePlot = selectedField || fields[0] || null;

  const [harvestData, setHarvestData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Actual harvest recording state
  const [showRecordForm, setShowRecordForm] = useState(false);
  const [actualDate, setActualDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [actualQtyQ, setActualQtyQ] = useState("");
  const [expensesInr, setExpensesInr] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const loadHarvestData = async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await api.getHarvestOptimization(farm?._id || "default");
      setHarvestData(res.data);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || "Failed to load harvest optimization.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHarvestData();
  }, [farm?._id]);

  const handleRecordHarvest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlot?._id || !actualQtyQ) return;
    try {
      setSaving(true);
      setErrorMsg(null);
      await api.recordActualHarvest({
        farmId: farm?._id,
        fieldId: activePlot._id,
        actualHarvestDate: actualDate,
        actualQuantityQ: Number(actualQtyQ),
        harvestingExpensesInr: Number(expensesInr) || 0,
        notes,
      });
      setShowRecordForm(false);
      setActualQtyQ("");
      setExpensesInr("");
      setNotes("");
      await loadHarvestData();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || "Failed to save actual harvest record.");
    } finally {
      setSaving(false);
    }
  };

  const assessments: any[] = harvestData?.assessments || [];
  const prioritized: any[] = harvestData?.prioritizedQueue || [];
  const actualRecords: any[] = harvestData?.actualRecords || [];
  const activeAssessment =
    assessments.find((a) => a.fieldId === activePlot?._id || a.fieldCode === activePlot?.code) ||
    assessments[0];

  const chartData = assessments.map((a) => ({
    name: a.fieldCode,
    estimated: unit === "tonnes_ha" ? a.expectedProductionTonnes : a.expectedProductionQ,
    readiness: a.readinessScore,
  }));

  const getStatusBadge = (status: string) => {
    if (status === "Potentially harvest-ready") {
      return "bg-[#E9F3EC] text-[#1C3D2E] border-[#C5DEC9]";
    }
    if (status === "Approaching maturity") {
      return "bg-[#FBF5E8] text-[#8A5A19] border-[#EAD6B0]";
    }
    if (status === "Requires further assessment") {
      return "bg-[#FCECE9] text-[#9A342D] border-[#F0C7C2]";
    }
    return "bg-[#F3F3F0] text-[#575753] border-[#E4E4DF]";
  };

  return (
    <div className="bg-white p-6 sm:p-8 rounded-2xl border border-[#E4E4DF] mt-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-[#E4E4DF]">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86] mb-1">
            <Scissors className="w-3.5 h-3.5 text-[#1C3D2E]" />
            <span>SMART SUGARCANE HARVEST OPTIMIZATION</span>
          </div>
          <h2 className="font-serif text-2xl text-[#111111]">
            Maturity Readiness, Harvest Window & Production
          </h2>
        </div>

        <button
          onClick={() => setShowRecordForm(!showRecordForm)}
          className="h-9 px-4 rounded-full bg-[#111111] hover:bg-[#1C3D2E] text-white text-xs font-medium transition-colors self-start sm:self-center"
        >
          {showRecordForm ? "Close Form" : "+ Record Actual Harvest"}
        </button>
      </div>

      {errorMsg && (
        <div className="mb-4 p-3.5 rounded-xl bg-[#FCECE9] border border-[#F0C7C2] text-xs text-[#9A342D] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Actual Harvest Recording Form */}
      {showRecordForm && activePlot && (
        <form onSubmit={handleRecordHarvest} className="mb-6 p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF] space-y-3">
          <div className="text-xs font-semibold text-[#111111]">
            Recording Actual Harvest for {activePlot.code} ({activePlot.areaAcres} acres · {activePlot.cropVariety})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#575753] mb-1">
                Actual Harvest Date
              </label>
              <input
                type="date"
                required
                value={actualDate}
                onChange={(e) => setActualDate(e.target.value)}
                className="w-full bg-white border border-[#E4E4DF] rounded-xl px-3 py-2 text-xs text-[#111111]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#575753] mb-1">
                Actual Quantity (Quintals)
              </label>
              <input
                type="number"
                step="0.1"
                min="1"
                required
                placeholder="e.g. 5800"
                value={actualQtyQ}
                onChange={(e) => setActualQtyQ(e.target.value)}
                className="w-full bg-white border border-[#E4E4DF] rounded-xl px-3 py-2 text-xs text-[#111111]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#575753] mb-1">
                Harvesting Expenses (₹)
              </label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 42000"
                value={expensesInr}
                onChange={(e) => setExpensesInr(e.target.value)}
                className="w-full bg-white border border-[#E4E4DF] rounded-xl px-3 py-2 text-xs text-[#111111]"
              />
            </div>
          </div>
          <input
            type="text"
            placeholder="Optional harvest notes (e.g. mill Brix 19.4%, cane recovery)..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full bg-white border border-[#E4E4DF] rounded-xl px-3 py-2 text-xs text-[#111111]"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-full bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-semibold disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Actual Harvest"}
            </button>
          </div>
        </form>
      )}

      {loading || !activeAssessment ? (
        <div className="py-8 text-center text-xs text-[#575753]">
          Calculating variety-specific maturity and parcel production estimates...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Selected Parcel Harvest Readiness Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF]">
              <span className="text-[10px] font-mono uppercase text-[#8C8C86] block mb-1">
                {activeAssessment.fieldCode} · Crop Age & Maturity
              </span>
              <div className="text-xl font-mono font-semibold text-[#111111]">
                {activeAssessment.cropAgeMonths ?? "—"} months
              </div>
              <span
                className={`inline-block mt-2 text-[10px] font-mono px-2.5 py-0.5 rounded-full border ${getStatusBadge(
                  activeAssessment.maturityStatus
                )}`}
              >
                {activeAssessment.maturityStatus}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF]">
              <span className="text-[10px] font-mono uppercase text-[#8C8C86] block mb-1">
                Recommended Harvest Window
              </span>
              <div className="text-sm font-mono font-semibold text-[#111111] flex items-center gap-1.5 mt-1">
                <Calendar className="w-3.5 h-3.5 text-[#1C3D2E]" />
                {activeAssessment.harvestingWindow
                  ? `${activeAssessment.harvestingWindow.recommendedStart} → ${activeAssessment.harvestingWindow.recommendedEnd}`
                  : "Planting date required"}
              </div>
              {activeAssessment.harvestingWindow && (
                <p className="text-[11px] font-mono text-[#575753] mt-1">
                  Earliest: {activeAssessment.harvestingWindow.earliestDate} · Latest:{" "}
                  {activeAssessment.harvestingWindow.latestDate}
                </p>
              )}
            </div>

            <div className="p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF]">
              <span className="text-[10px] font-mono uppercase text-[#8C8C86] block mb-1">
                Expected Production ({activeAssessment.areaAcres} ac)
              </span>
              <div className="text-xl font-mono font-semibold text-[#1C3D2E] tabular-nums">
                {unit === "tonnes_ha"
                  ? `${activeAssessment.expectedProductionTonnes} tonnes`
                  : `${activeAssessment.expectedProductionQ} Q`}
              </div>
              <p className="text-[11px] font-mono text-[#575753] mt-1">
                Range: {activeAssessment.uncertainty.totalProductionRangeQ.min}–
                {activeAssessment.uncertainty.totalProductionRangeQ.max} Q
              </p>
            </div>
          </div>

          {/* Parcel Prioritization & Production Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="border border-[#E4E4DF] rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-[#F8F8F6] border-b border-[#E4E4DF] text-[11px] font-mono uppercase tracking-[0.09em] text-[#575753]">
                Harvest Prioritization Order
              </div>
              <div className="divide-y divide-[#F0F0EC]">
                {prioritized.map((p, idx) => (
                  <button
                    key={p.fieldId}
                    onClick={() => {
                      const match = fields.find((f) => f._id === p.fieldId);
                      if (match) setSelectedField(match);
                    }}
                    className={`w-full text-left p-3.5 flex items-center justify-between gap-2 hover:bg-[#FBFBF9] transition-colors ${
                      p.fieldId === activeAssessment.fieldId ? "bg-[#F8F8F6]" : "bg-white"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs font-mono">
                        <span className="text-[#8C8C86]">0{idx + 1}</span>
                        <span className="font-semibold text-[#111111]">{p.fieldCode}</span>
                        <span className="text-[#575753]">({p.cropAgeMonths ?? "—"} mo)</span>
                      </div>
                      <p className="text-[11px] text-[#575753] mt-0.5">{p.cropVariety}</p>
                    </div>
                    <span className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full border ${getStatusBadge(p.maturityStatus)}`}>
                      {p.maturityStatus}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[#E4E4DF] bg-[#F8F8F6]">
              <span className="text-[11px] font-mono uppercase tracking-[0.09em] text-[#575753] block mb-3">
                Estimated Parcel Production ({unit === "tonnes_ha" ? "Tonnes" : "Quintals"})
              </span>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#575753" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#575753" }} />
                    <Tooltip />
                    <Bar dataKey="estimated" fill="#1C3D2E" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Recorded Actual Harvests (Predicted vs Actual) */}
          {actualRecords.length > 0 && (
            <div className="border border-[#E4E4DF] rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-[#F8F8F6] border-b border-[#E4E4DF] text-[11px] font-mono uppercase tracking-[0.09em] text-[#575753]">
                Actual Harvest Records (Predicted vs Actual)
              </div>
              <div className="divide-y divide-[#F0F0EC]">
                {actualRecords.map((rec) => (
                  <div key={rec._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="flex items-center gap-2 font-mono">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#1C3D2E]" />
                        <span className="font-semibold text-[#111111]">{rec.fieldCode}</span>
                        <span className="text-[#575753]">
                          {new Date(rec.actualHarvestDate).toLocaleDateString("en-IN")}
                        </span>
                      </div>
                      <p className="text-[#575753] mt-0.5">
                        Actual: <strong className="text-[#111111]">{rec.actualQuantityQ} Q</strong> ({rec.actualYieldQAcre} Q/ac) · Predicted: {rec.predictedQuantityQ} Q
                      </p>
                    </div>
                    <span className="font-mono px-3 py-1 rounded-full bg-[#F3F3F0] border border-[#E4E4DF] text-[#111111] self-start sm:self-center">
                      Error: {rec.predictionErrorQ >= 0 ? "+" : ""}
                      {rec.predictionErrorQ} Q ({rec.predictionErrorPct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-start gap-2 text-[11px] text-[#575753]">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#8C8C86]" />
            <span>{activeAssessment.verificationNote}</span>
          </div>
        </div>
      )}
    </div>
  );
};
