import axios from "axios";

export interface StacSceneSummary {
  sceneId: string;
  provider: string;
  satelliteId: string;
  acquisitionDate: string;
  cloudCoverPct: number;
  spatialResolutionM: number;
  bands: string[];
  thumbnailUrl?: string;
  stacItemUrl?: string;
}

interface StacCacheEntry {
  fetchedAt: number;
  scenes: StacSceneSummary[];
  sourceStatus: "live_stac_ok" | "stac_unreachable";
  errorNote?: string;
}

const stacCache = new Map<string, StacCacheEntry>();
const STAC_CACHE_TTL_MS = 15 * 60 * 1000;

export function hasLiveBandCredentials(): boolean {
  return Boolean(process.env.CDSE_CLIENT_ID && process.env.CDSE_CLIENT_SECRET);
}

/**
 * Pure NDVI calculation from Sentinel-2 B8 (NIR) and B4 (Red) reflectance values.
 * Handles invalid/zero-sum pixels and cloud contamination.
 */
export function calculateNdviFromBands(
  b8Nir: number,
  b4Red: number,
  cloudCoverPct: number = 0
): {
  valid: boolean;
  ndvi: number | null;
  dataAvailability: "available" | "cloud_obstructed";
  reason?: string;
} {
  if (!Number.isFinite(b8Nir) || !Number.isFinite(b4Red) || b8Nir < 0 || b4Red < 0) {
    return {
      valid: false,
      ndvi: null,
      dataAvailability: "cloud_obstructed",
      reason: "Invalid negative or non-numeric band reflectance.",
    };
  }

  if (cloudCoverPct > 40) {
    return {
      valid: false,
      ndvi: null,
      dataAvailability: "cloud_obstructed",
      reason: `Cloud cover (${cloudCoverPct}%) exceeds 40% threshold; NDVI suppressed to avoid cloud contamination.`,
    };
  }

  const denom = b8Nir + b4Red;
  if (denom <= 1e-6) {
    return {
      valid: false,
      ndvi: null,
      dataAvailability: "cloud_obstructed",
      reason: "Zero reflectance sum (B8 + B4 = 0); invalid pixel.",
    };
  }

  const rawNdvi = (b8Nir - b4Red) / denom;
  const clamped = Math.max(-1.0, Math.min(1.0, rawNdvi));
  return {
    valid: true,
    ndvi: Number(clamped.toFixed(3)),
    dataAvailability: "available",
  };
}

/**
 * Query real public Sentinel-2 L2A STAC catalog (Element84 Earth Search)
 * for actual satellite acquisitions over the farm's coordinates.
 */
export async function fetchSentinel2Scenes(
  latitude: number,
  longitude: number
): Promise<{
  scenes: StacSceneSummary[];
  sourceStatus: "live_stac_ok" | "stac_unreachable";
  errorNote?: string;
}> {
  const key = `${latitude.toFixed(3)},${longitude.toFixed(3)}`;
  const cached = stacCache.get(key);
  if (cached && Date.now() - cached.fetchedAt < STAC_CACHE_TTL_MS) {
    return {
      scenes: cached.scenes,
      sourceStatus: cached.sourceStatus,
      errorNote: cached.errorNote,
    };
  }

  const bbox = [
    Number((longitude - 0.015).toFixed(4)),
    Number((latitude - 0.015).toFixed(4)),
    Number((longitude + 0.015).toFixed(4)),
    Number((latitude + 0.015).toFixed(4)),
  ];

  try {
    const res = await axios.post(
      "https://earth-search.aws.element84.com/v1/search",
      {
        collections: ["sentinel-2-l2a"],
        bbox,
        limit: 6,
        query: {
          "eo:cloud_cover": { lt: 50 },
        },
      },
      { timeout: 6000 }
    );

    const features = Array.isArray(res.data?.features) ? res.data.features : [];
    const scenes: StacSceneSummary[] = features.map((f: any) => ({
      sceneId: f.id,
      provider: "Copernicus Sentinel-2 L2A (Earth Search STAC)",
      satelliteId: f.properties?.platform || "sentinel-2",
      acquisitionDate: f.properties?.datetime || f.properties?.created || new Date().toISOString(),
      cloudCoverPct: Number((f.properties?.["eo:cloud_cover"] ?? 0).toFixed(1)),
      spatialResolutionM: 10,
      bands: ["B08 (NIR - 10m)", "B04 (Red - 10m)", "SCL (Scene Classification)"],
      thumbnailUrl: f.assets?.thumbnail?.href,
      stacItemUrl: f.links?.find((l: any) => l.rel === "self")?.href,
    }));

    stacCache.set(key, { fetchedAt: Date.now(), scenes, sourceStatus: "live_stac_ok" });
    return { scenes, sourceStatus: "live_stac_ok" };
  } catch (err: any) {
    const entry: StacCacheEntry = {
      fetchedAt: Date.now(),
      scenes: [],
      sourceStatus: "stac_unreachable",
      errorNote: err?.message || "STAC catalog request failed",
    };
    stacCache.set(key, entry);
    return {
      scenes: [],
      sourceStatus: "stac_unreachable",
      errorNote: entry.errorNote,
    };
  }
}

export function evaluateParcelStress(
  field: any,
  observations: any[]
): {
  previousNdvi: number | null;
  currentNdvi: number | null;
  absoluteChange: number | null;
  percentageChange: number | null;
  stressLevel: "None" | "Low" | "Moderate" | "High" | "Insufficient Data";
  insight: string;
  contributingFactors: string[];
  observationQuality: string;
  dataAvailability: string;
} {
  const validObs = observations.filter(
    (o) => o.dataAvailability === "available" && typeof o.meanNdvi === "number"
  );

  if (validObs.length === 0) {
    return {
      previousNdvi: null,
      currentNdvi: null,
      absoluteChange: null,
      percentageChange: null,
      stressLevel: "Insufficient Data",
      insight: `${field.code}: No cloud-free pixel-level NDVI observation recorded yet. Automated Sentinel-2 band extraction awaits CDSE_CLIENT_ID / CDSE_CLIENT_SECRET, or you can ingest B8/B4 reflectance manually.`,
      contributingFactors: [],
      observationQuality: "Pending pixel-level band observation",
      dataAvailability: "Unavailable (no stored band observations)",
    };
  }

  const latest = validObs[0];
  const prev = validObs.length > 1 ? validObs[1] : null;
  const currentNdvi = Number(latest.meanNdvi.toFixed(3));
  const previousNdvi = prev ? Number(prev.meanNdvi.toFixed(3)) : null;

  const absoluteChange =
    previousNdvi !== null ? Number((currentNdvi - previousNdvi).toFixed(3)) : null;
  const percentageChange =
    previousNdvi !== null && Math.abs(previousNdvi) > 0.05
      ? Number((((currentNdvi - previousNdvi) / previousNdvi) * 100).toFixed(1))
      : null;

  const contributingFactors: string[] = [];
  if (Number(field.currentSoilMoisture ?? 35) < 32) {
    contributingFactors.push(`Low measured soil moisture (${field.currentSoilMoisture}%)`);
  }
  if (field.irrigationFrequency === "1 time/week" || field.irrigationFrequency === "Bi-weekly") {
    contributingFactors.push(`Infrequent irrigation schedule (${field.irrigationFrequency})`);
  }
  if (Number(field.nitrogen ?? 240) < 210) {
    contributingFactors.push(`Lower Nitrogen level (${field.nitrogen} kg/ha)`);
  }

  let stressLevel: "None" | "Low" | "Moderate" | "High" = "None";
  let insight = `${field.code} (${field.cropStage || "Grand Growth"}): Mean NDVI is ${currentNdvi}.`;

  if (absoluteChange !== null && absoluteChange <= -0.08) {
    stressLevel = "High";
    insight = `${field.code} shows a notable NDVI decline (${previousNdvi} → ${currentNdvi}, ${absoluteChange}). Field inspection recommended.`;
  } else if (absoluteChange !== null && absoluteChange <= -0.04) {
    stressLevel = "Moderate";
    insight = `${field.code} shows a moderate vegetation index decline compared with the previous observation (${previousNdvi} → ${currentNdvi}).`;
  } else if (
    typeof latest.minNdvi === "number" &&
    currentNdvi - latest.minNdvi >= 0.18
  ) {
    stressLevel = "Low";
    insight = `${field.code} has spatial variation within the parcel (Min ${latest.minNdvi} vs Mean ${currentNdvi}); check localized drainage or edges.`;
  } else {
    stressLevel = "None";
    insight =
      absoluteChange !== null
        ? `${field.code} vegetation index is stable (${previousNdvi} → ${currentNdvi}, ${absoluteChange >= 0 ? "+" : ""}${absoluteChange}) for ${field.cropStage || "current stage"}.`
        : `${field.code} single observation recorded (Mean NDVI ${currentNdvi}); record a second date to track temporal change.`;
  }

  return {
    previousNdvi,
    currentNdvi,
    absoluteChange,
    percentageChange,
    stressLevel,
    insight,
    contributingFactors,
    observationQuality: `${latest.cloudCoverPct ?? 0}% cloud cover · ${latest.validPixelPct ?? 100}% valid pixels`,
    dataAvailability: "Available (Sentinel-2 B8/B4)",
  };
}
