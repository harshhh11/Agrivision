import { requestYieldPrediction, QUINTALS_PER_ACRE_TO_TONNES_PER_HA } from "./mlService";

interface VarietyMaturityProfile {
  minMaturityMonths: number;
  optimalMaturityMonths: number;
  maxWindowMonths: number;
  note: string;
}

const VARIETY_MATURITY_MAP: Record<string, VarietyMaturityProfile> = {
  "Co 86032": {
    minMaturityMonths: 11.5,
    optimalMaturityMonths: 13.0,
    maxWindowMonths: 15.0,
    note: "Mid-late high-sucrose cultivar; peaks in sugar recovery between 12.5–14 months (Suru) or 15–17 months (Adsali).",
  },
  "CoM 0265": {
    minMaturityMonths: 12.0,
    optimalMaturityMonths: 13.5,
    maxWindowMonths: 15.5,
    note: "High-biomass Phule 265 cultivar; requires full moisture withdrawal 2–3 weeks prior to harvest.",
  },
  "Co 0238": {
    minMaturityMonths: 10.5,
    optimalMaturityMonths: 12.0,
    maxWindowMonths: 13.5,
    note: "Early-mid high-weight cultivar; avoid delayed harvest past 14 months to prevent pithiness.",
  },
  "VSI 434": {
    minMaturityMonths: 9.5,
    optimalMaturityMonths: 10.5,
    maxWindowMonths: 12.0,
    note: "Early-maturing VSI cultivar; reaches peak Brix earlier than standard Maharashtra varieties.",
  },
  "Co 8014": {
    minMaturityMonths: 11.5,
    optimalMaturityMonths: 12.5,
    maxWindowMonths: 14.0,
    note: "Standard regional cultivar with balanced sucrose accumulation.",
  },
  "Co 92005": {
    minMaturityMonths: 11.0,
    optimalMaturityMonths: 12.5,
    maxWindowMonths: 14.0,
    note: "Moderate-duration cultivar suitable for Pre-seasonal and Suru cycles.",
  },
};

function resolveVarietyProfile(varietyName: string = "Co 86032", plannedDurationMonths: number = 12): VarietyMaturityProfile {
  const key = Object.keys(VARIETY_MATURITY_MAP).find((k) =>
    varietyName.toLowerCase().includes(k.toLowerCase())
  );
  const base = key ? VARIETY_MATURITY_MAP[key] : VARIETY_MATURITY_MAP["Co 86032"];

  // Adjust maturity window if planted under Adsali (15-18m) or Pre-seasonal (14m) cycle
  const cycleOffset = plannedDurationMonths >= 15 ? 2.5 : plannedDurationMonths >= 14 ? 1.0 : 0;
  return {
    minMaturityMonths: Number((base.minMaturityMonths + cycleOffset).toFixed(1)),
    optimalMaturityMonths: Number((base.optimalMaturityMonths + cycleOffset).toFixed(1)),
    maxWindowMonths: Number((base.maxWindowMonths + cycleOffset).toFixed(1)),
    note: base.note,
  };
}

function addMonths(date: Date, months: number): string {
  const d = new Date(date.getTime());
  const whole = Math.floor(months);
  const extraDays = Math.round((months - whole) * 30.4);
  d.setMonth(d.getMonth() + whole);
  d.setDate(d.getDate() + extraDays);
  return d.toISOString().slice(0, 10);
}

export async function buildParcelHarvestAssessment(field: any) {
  const now = new Date();
  const plantingDate = field.plantingDate ? new Date(field.plantingDate) : null;
  const cropAgeMonths = plantingDate
    ? Number(Math.max(0.5, (now.getTime() - plantingDate.getTime()) / (1000 * 60 * 60 * 24 * 30.4375)).toFixed(1))
    : null;

  const missingInputs: string[] = [];
  if (!plantingDate) missingInputs.push("plantingDate");
  if (!field.cropVariety) missingInputs.push("cropVariety");
  if (!field.areaAcres && !field.areaHa) missingInputs.push("areaAcres");
  if (field.currentSoilMoisture === undefined) missingInputs.push("currentSoilMoisture");

  const plannedDuration = Number(field.cropDurationMonths || 12);
  const profile = resolveVarietyProfile(field.cropVariety || "Co 86032", plannedDuration);

  // Parcel-specific yield prediction from v2.0.0 ML engine
  const mlRes = await requestYieldPrediction({
    rainfall: Number(field.rainfallMm ?? 1240),
    temperature: Number(field.temperatureC ?? 29.2),
    sunlight: Number(field.dailySunlightHours ?? 8.2),
    nitrogen: Number(field.nitrogen ?? 240),
    phosphorus: Number(field.phosphorus ?? 80),
    potassium: Number(field.potassium ?? 160),
    soil_type: field.soilType || "Black Soil",
    crop_duration: plannedDuration,
    irrigation_frequency: field.irrigationFrequency || "2 times/week",
    pest_control: field.pestControl || "Integrated",
    seed_variety: (field.cropVariety || "Co 86032").split(" (")[0],
    farm_id: field.farmId?.toString(),
    field_id: field._id?.toString(),
  });

  const pred = mlRes.prediction;
  const predictedYieldQAcre = Number(pred.expected_yield_q_acre);
  const predictedYieldTonnesHa = Number(pred.expected_yield_tonnes_ha);
  const areaAcres = Number(field.areaAcres || (field.areaHa ? field.areaHa * 2.47105 : 0));
  const areaHa = Number(field.areaHa || areaAcres * 0.404686);

  const expectedProductionQ = Number((predictedYieldQAcre * areaAcres).toFixed(1));
  const expectedProductionTonnes = Number((expectedProductionQ * 0.1).toFixed(1));
  const marginQPerAcre = Number(pred.uncertainty?.margin_q_acre ?? 41.4);
  const totalMarginQ = Number((marginQPerAcre * areaAcres).toFixed(1));

  const moisture = Number(field.currentSoilMoisture ?? 34);
  const risk = field.riskLevel || "Low";

  let maturityStatus:
    | "Developing"
    | "Approaching maturity"
    | "Potentially harvest-ready"
    | "Requires further assessment" = "Requires further assessment";

  const factors: string[] = [profile.note];

  if (cropAgeMonths === null || areaAcres <= 0) {
    maturityStatus = "Requires further assessment";
    factors.push("Missing planting date or parcel area prevents reliable maturity classification.");
  } else if (risk === "High" || moisture > 42) {
    maturityStatus = "Requires further assessment";
    factors.push(
      moisture > 42
        ? `High soil moisture (${moisture}%) may delay field entry and dilute Brix concentration.`
        : `Elevated parcel risk (${risk}) requires field inspection prior to harvest scheduling.`
    );
  } else if (cropAgeMonths >= profile.minMaturityMonths) {
    maturityStatus = "Potentially harvest-ready";
    factors.push(
      `Crop age (${cropAgeMonths} months) has reached the cultivar maturity threshold (${profile.minMaturityMonths}+ months).`
    );
  } else if (cropAgeMonths >= profile.minMaturityMonths - 2.0) {
    maturityStatus = "Approaching maturity";
    factors.push(
      `Crop age (${cropAgeMonths} months) is within 2 months of target maturity (${profile.optimalMaturityMonths} months).`
    );
  } else {
    maturityStatus = "Developing";
    factors.push(
      `Crop age (${cropAgeMonths} months) is still in active vegetative/elongation phase (target ${profile.optimalMaturityMonths} months).`
    );
  }

  const harvestingWindow = plantingDate
    ? {
        earliestDate: addMonths(plantingDate, profile.minMaturityMonths),
        recommendedStart: addMonths(plantingDate, profile.optimalMaturityMonths - 0.5),
        recommendedEnd: addMonths(plantingDate, profile.optimalMaturityMonths + 0.5),
        latestDate: addMonths(plantingDate, profile.maxWindowMonths),
      }
    : null;

  const readinessScore =
    maturityStatus === "Potentially harvest-ready"
      ? 90
      : maturityStatus === "Approaching maturity"
      ? 68
      : maturityStatus === "Requires further assessment"
      ? 45
      : 25;

  return {
    fieldId: field._id,
    fieldCode: field.code,
    fieldName: field.name,
    cropVariety: field.cropVariety,
    cropStage: field.cropStage,
    plantingDate: field.plantingDate,
    cropAgeMonths,
    plannedDurationMonths: plannedDuration,
    maturityStatus,
    readinessScore,
    harvestingWindow,
    areaAcres: Number(areaAcres.toFixed(2)),
    areaHa: Number(areaHa.toFixed(2)),
    predictedYieldQAcre,
    predictedYieldTonnesHa,
    expectedProductionQ,
    expectedProductionTonnes,
    uncertainty: {
      marginQPerAcre,
      totalProductionRangeQ: {
        min: Number(Math.max(0, expectedProductionQ - totalMarginQ).toFixed(1)),
        max: Number((expectedProductionQ + totalMarginQ).toFixed(1)),
      },
      method: pred.uncertainty?.method || "5-Fold CV Out-of-Fold Conformal Quantile",
    },
    modelVersion: pred.model_info?.version || "v2.0.0-sugarcane",
    predictionDate: new Date().toISOString(),
    missingInputs,
    factors,
    verificationNote:
      "Maturity and harvest windows are estimates. Verify hand-refractometer Brix (target 18–20%+) or mill laboratory sucrose test before harvesting.",
  };
}
