import React, { useEffect, useState } from "react";
import { useFarm } from "../context/FarmContext";
import { useI18n } from "../i18n";
import { api } from "../services/api";
import { Satellite, AlertCircle, CheckCircle2, Info, Calendar } from "lucide-react";

export const SatelliteStressSection: React.FC = () => {
  const { farm, fields, selectedField, setSelectedField, refreshFarmData } = useFarm();
  const { t } = useI18n();
  const activePlot = selectedField || fields[0] || null;

  const [satData, setSatData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sentinel-2 B8 / B4 Band Calculation Form
  const [showIngest, setShowIngest] = useState(false);
  const [b8Nir, setB8Nir] = useState("0.42");
  const [b4Red, setB4Red] = useState("0.05");
  const [cloudPct, setCloudPct] = useState("8");
  const [acqDate, setAcqDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  const loadSatelliteData = async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await api.getSatelliteIntelligence(farm?._id || "default");
      setSatData(res.data);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || "Unable to load satellite intelligence.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSatelliteData();
  }, [farm?._id]);

  const handleIngestBands = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlot?._id) return;
    try {
      setSaving(true);
      setErrorMsg(null);
      await api.ingestSatelliteObservation({
        farmId: farm?._id,
        fieldId: activePlot._id,
        b8Nir: Number(b8Nir),
        b4Red: Number(b4Red),
        cloudCoverPct: Number(cloudPct),
        acquisitionDate: acqDate,
      });
      setShowIngest(false);
      await loadSatelliteData();
      if (refreshFarmData) await refreshFarmData();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || "Failed to process Sentinel-2 bands.");
    } finally {
      setSaving(false);
    }
  };

  const parcelAssessment = satData?.parcelAssessments?.find(
    (p: any) => p.fieldId === activePlot?._id || p.fieldCode === activePlot?.code
  );
  const stress = parcelAssessment?.stressAssessment;
  const latestObs = parcelAssessment?.latestObservation;
  const scenes = satData?.availableScenes || [];
  const providerInfo = satData?.providerInfo;

  return (
    <div className="bg-white p-6 sm:p-8 rounded-2xl border border-[#E4E4DF] mt-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-[#E4E4DF]">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.11em] text-[#8C8C86] mb-1">
            <Satellite className="w-3.5 h-3.5 text-[#1C3D2E]" />
            <span>SENTINEL-2 MULTISPECTRAL · 10M RESOLUTION</span>
          </div>
          <h2 className="font-serif text-2xl text-[#111111]">
            {t("satTitle")}
          </h2>
        </div>

        <button
          onClick={() => setShowIngest(!showIngest)}
          className="h-9 px-4 rounded-full bg-[#111111] hover:bg-[#1C3D2E] text-white text-xs font-medium transition-colors self-start sm:self-center"
        >
          {showIngest ? "×" : t("satComputeBtn")}
        </button>
      </div>

      {/* Parcel Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-5">
        {fields.map((f) => (
          <button
            key={f._id}
            onClick={() => setSelectedField(f)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-mono transition-colors shrink-0 border ${
              activePlot?._id === f._id
                ? "bg-[#111111] text-white border-[#111111]"
                : "bg-[#F8F8F6] text-[#575753] border-[#E4E4DF] hover:border-[#111111]"
            }`}
          >
            {f.code} · {f.cropStage}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="mb-4 p-3.5 rounded-xl bg-[#FCECE9] border border-[#F0C7C2] text-xs text-[#9A342D] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Credential & Methodology Notice */}
      {providerInfo && (
        <div className="mb-5 p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF] text-xs text-[#575753] space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[#111111]">
              Catalog: {providerInfo.catalogProvider} ({providerInfo.stacStatus === "live_stac_ok" ? "Connected" : "Offline"})
            </span>
            <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-white border border-[#E4E4DF]">
              {providerInfo.methodology}
            </span>
          </div>
          {providerInfo.liveBandExtractionStatus === "pending_credentials" && (
            <p className="text-[11px] text-[#8A5A19]">
              Automated pixel-level band extraction awaits Copernicus credentials ({providerInfo.requiredCredentials?.join(", ")}). Real STAC scene metadata is shown below; NDVI statistics are computed strictly from recorded B8/B4 observations without fabrication.
            </p>
          )}
        </div>
      )}

      {/* B8 / B4 Band Ingestion Form */}
      {showIngest && (
        <form onSubmit={handleIngestBands} className="mb-6 p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF] space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#575753] mb-1">
                Band 8 (NIR Reflectance)
              </label>
              <input
                type="number"
                step="0.001"
                min="0"
                max="1"
                required
                value={b8Nir}
                onChange={(e) => setB8Nir(e.target.value)}
                className="w-full bg-white border border-[#E4E4DF] rounded-xl px-3 py-2 text-xs text-[#111111]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#575753] mb-1">
                Band 4 (Red Reflectance)
              </label>
              <input
                type="number"
                step="0.001"
                min="0"
                max="1"
                required
                value={b4Red}
                onChange={(e) => setB4Red(e.target.value)}
                className="w-full bg-white border border-[#E4E4DF] rounded-xl px-3 py-2 text-xs text-[#111111]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#575753] mb-1">
                Cloud Cover (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                required
                value={cloudPct}
                onChange={(e) => setCloudPct(e.target.value)}
                className="w-full bg-white border border-[#E4E4DF] rounded-xl px-3 py-2 text-xs text-[#111111]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#575753] mb-1">
                Acquisition Date
              </label>
              <input
                type="date"
                required
                value={acqDate}
                onChange={(e) => setAcqDate(e.target.value)}
                className="w-full bg-white border border-[#E4E4DF] rounded-xl px-3 py-2 text-xs text-[#111111]"
              />
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-mono text-[#575753]">
              Preview NDVI = (B8 - B4) / (B8 + B4):{" "}
              <strong className="text-[#111111]">
                {Number(cloudPct) > 40
                  ? "Cloud Obstructed (>40%)"
                  : Number(b8Nir) + Number(b4Red) > 0
                  ? ((Number(b8Nir) - Number(b4Red)) / (Number(b8Nir) + Number(b4Red))).toFixed(3)
                  : "Invalid"}
              </strong>
            </span>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-full bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-semibold disabled:opacity-50"
            >
              {saving ? "Computing..." : "Record & Evaluate Stress"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="py-8 text-center text-xs text-[#575753]">
          Querying Sentinel-2 STAC catalog and parcel NDVI records...
        </div>
      ) : (
        <div className="space-y-5">
          {/* Parcel NDVI Stats & Stress Card */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF]">
              <span className="text-[10px] font-mono uppercase text-[#8C8C86] block mb-1">
                {activePlot?.code} · {t("satNdviStats")}
              </span>
              <div className="text-2xl font-mono font-semibold text-[#111111]">
                {stress?.currentNdvi !== null && stress?.currentNdvi !== undefined
                  ? `Mean ${stress.currentNdvi}`
                  : t("satUnavailable")}
              </div>
              <p className="text-[11px] font-mono text-[#575753] mt-1">
                {latestObs && latestObs.minNdvi !== null
                  ? `Min ${latestObs.minNdvi} · Max ${latestObs.maxNdvi}`
                  : stress?.dataAvailability || "No stored band observation"}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF]">
              <span className="text-[10px] font-mono uppercase text-[#8C8C86] block mb-1">
                {t("satTemporalChange")}
              </span>
              <div className="text-2xl font-mono font-semibold text-[#111111]">
                {stress?.absoluteChange !== null && stress?.absoluteChange !== undefined
                  ? `${stress.absoluteChange >= 0 ? "+" : ""}${stress.absoluteChange}`
                  : "—"}
              </div>
              <p className="text-[11px] font-mono text-[#575753] mt-1">
                {stress?.previousNdvi !== null && stress?.previousNdvi !== undefined
                  ? `Prev ${stress.previousNdvi} → Curr ${stress.currentNdvi} (${stress.percentageChange ?? 0}%)`
                  : "Requires ≥2 valid observation dates"}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF]">
              <span className="text-[10px] font-mono uppercase text-[#8C8C86] block mb-1">
                {t("satStressAssessment")}
              </span>
              <div className="flex items-center gap-2 mt-0.5">
                {stress?.stressLevel === "None" ? (
                  <CheckCircle2 className="w-4 h-4 text-[#1C3D2E]" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-[#8A5A19]" />
                )}
                <span className="text-lg font-semibold text-[#111111]">
                  {stress?.stressLevel || "Insufficient Data"}
                </span>
              </div>
              <p className="text-[11px] text-[#575753] mt-1">
                {stress?.observationQuality}
              </p>
            </div>
          </div>

          {stress?.insight && (
            <div className="p-4 rounded-xl bg-white border border-[#E4E4DF] text-xs text-[#111111]">
              <p className="font-medium">{stress.insight}</p>
              {stress.contributingFactors?.length > 0 && (
                <p className="text-[#575753] mt-1">
                  Supporting farm context: {stress.contributingFactors.join(" · ")}
                </p>
              )}
            </div>
          )}

          {/* Real Sentinel-2 L2A STAC Acquisitions */}
          <div>
            <h3 className="text-xs font-mono uppercase tracking-[0.09em] text-[#575753] mb-3">
              {t("satRecentScenes")} ({satData?.coordinates?.latitude?.toFixed(3)}, {satData?.coordinates?.longitude?.toFixed(3)})
            </h3>
            {scenes.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF] text-xs text-[#575753]">
                No live STAC scenes returned (catalog unreachable or all scenes above cloud threshold).
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {scenes.slice(0, 3).map((sc: any) => (
                  <div key={sc.sceneId} className="p-3.5 rounded-xl bg-[#F8F8F6] border border-[#E4E4DF] text-xs">
                    <div className="flex items-center justify-between font-mono text-[11px] text-[#111111] mb-1">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Calendar className="w-3 h-3 text-[#1C3D2E]" />
                        {new Date(sc.acquisitionDate).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-[#E4E4DF]">
                        {sc.cloudCoverPct}% cloud
                      </span>
                    </div>
                    <p className="font-mono text-[10px] text-[#575753] truncate" title={sc.sceneId}>
                      {sc.sceneId}
                    </p>
                    <p className="text-[10px] text-[#8C8C86] mt-1">
                      {sc.satelliteId} · {sc.spatialResolutionM}m · B08/B04
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-start gap-2 text-[11px] text-[#575753]">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#8C8C86]" />
            <span>
              {providerInfo?.disclaimer ||
                "Satellite vegetation indices measure canopy reflectance, not a definitive diagnosis of disease, pest, or nutrient deficiency."}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
