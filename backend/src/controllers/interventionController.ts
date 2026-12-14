import { Response } from "express";
import { AuthRequest } from "../middleware/auth";
import { Farm, Field, FarmIntervention, FarmEvent, CropStressAssessment } from "../models";

function evaluateInterventionOutcome(intervention: any) {
  const obsList = Array.isArray(intervention.observations) ? intervention.observations : [];
  const init = intervention.initialSnapshot || {};

  if (obsList.length === 0) {
    return {
      status: "insufficient_data",
      summary: "Outcome pending — additional observations required.",
      moistureDeltaPct: null,
      ndviDelta: null,
      nitrogenDelta: null,
      intendedOutcomeAchieved: false,
      dataAvailability: "0 post-intervention observations",
      reliabilityNote: "Insufficient post-intervention measurements to evaluate change.",
      evaluatedAt: new Date(),
    };
  }

  const latest = obsList[obsList.length - 1];
  const moistureDelta =
    latest.soilMoisturePct !== undefined && init.soilMoisturePct !== undefined
      ? Number((Number(latest.soilMoisturePct) - Number(init.soilMoisturePct)).toFixed(1))
      : null;
  const ndviDelta =
    latest.ndvi !== undefined && init.ndvi !== undefined
      ? Number((Number(latest.ndvi) - Number(init.ndvi)).toFixed(3))
      : null;
  const nitrogenDelta =
    latest.nitrogen !== undefined && init.nitrogen !== undefined
      ? Number((Number(latest.nitrogen) - Number(init.nitrogen)).toFixed(1))
      : null;

  let status: "measured_improvement" | "no_significant_change" | "deterioration" | "insufficient_data" =
    "insufficient_data";
  let summary = "Outcome pending — additional observations required.";
  let intendedOutcomeAchieved = false;

  if (intervention.category === "water") {
    if (moistureDelta === null) {
      status = "insufficient_data";
    } else if (moistureDelta >= 2.0) {
      status = "measured_improvement";
      intendedOutcomeAchieved = true;
      summary = `Measured soil moisture rose by +${moistureDelta}% (${init.soilMoisturePct}% → ${latest.soilMoisturePct}%) across ${obsList.length} observation(s).`;
    } else if (moistureDelta <= -2.0) {
      status = "deterioration";
      summary = `Measured soil moisture declined by ${moistureDelta}% (${init.soilMoisturePct}% → ${latest.soilMoisturePct}%). Follow-up check advised.`;
    } else {
      status = "no_significant_change";
      summary = `Soil moisture change (${moistureDelta >= 0 ? "+" : ""}${moistureDelta}%) is within normal daily variation.`;
    }
  } else if (intervention.category === "soil") {
    if (nitrogenDelta === null) {
      status = "insufficient_data";
    } else if (nitrogenDelta >= 15) {
      status = "measured_improvement";
      intendedOutcomeAchieved = true;
      summary = `Measured available Nitrogen increased by +${nitrogenDelta} kg/ha (${init.nitrogen} → ${latest.nitrogen} kg/ha).`;
    } else if (nitrogenDelta <= -15) {
      status = "deterioration";
      summary = `Measured available Nitrogen decreased by ${nitrogenDelta} kg/ha (${init.nitrogen} → ${latest.nitrogen} kg/ha).`;
    } else {
      status = "no_significant_change";
      summary = `Nitrogen change (${nitrogenDelta >= 0 ? "+" : ""}${nitrogenDelta} kg/ha) shows no significant shift yet.`;
    }
  } else {
    if (ndviDelta === null) {
      status = "insufficient_data";
    } else if (ndviDelta >= 0.03) {
      status = "measured_improvement";
      intendedOutcomeAchieved = true;
      summary = `Measured canopy vigor (NDVI) increased by +${ndviDelta} (${init.ndvi} → ${latest.ndvi}).`;
    } else if (ndviDelta <= -0.03) {
      status = "deterioration";
      summary = `Measured canopy vigor (NDVI) declined by ${ndviDelta} (${init.ndvi} → ${latest.ndvi}).`;
    } else {
      status = "no_significant_change";
      summary = `Canopy vigor change (${ndviDelta >= 0 ? "+" : ""}${ndviDelta} NDVI) is within baseline range.`;
    }
  }

  return {
    status,
    summary,
    moistureDeltaPct: moistureDelta,
    ndviDelta,
    nitrogenDelta,
    intendedOutcomeAchieved,
    dataAvailability: `${obsList.length} post-intervention observation(s)`,
    reliabilityNote:
      obsList.length >= 2
        ? "Observational comparison across multiple post-intervention readings; weather and field variability may also contribute."
        : "Single post-intervention observation; record additional follow-up readings to confirm trend (observational, not proven causal).",
    evaluatedAt: new Date(),
  };
}

function buildDynamicRecommendations(fields: any[], historicalInterventions: any[], stressAssessments: any[] = []) {
  const recs: any[] = [];

  // Only completed & evaluated interventions with non-insufficient data can inform future context
  const verifiedHistory = historicalInterventions.filter(
    (h) => h.status === "completed" && h.outcome && h.outcome.status !== "insufficient_data"
  );

  for (const field of fields) {
    const fieldIdStr = field._id?.toString();
    const moisture = Number(field.currentSoilMoisture ?? 34);
    const nitrogen = Number(field.nitrogen ?? 240);
    const potassium = Number(field.potassium ?? 160);
    const stage = field.cropStage || "Grand Growth";
    const irr = field.irrigationFrequency || "2 times/week";
    const pest = field.pestControl || "Integrated";

    const findHistoricalSupport = (category: string) => {
      const match = verifiedHistory.find(
        (h) => h.fieldId?.toString() === fieldIdStr && h.category === category
      ) || verifiedHistory.find((h) => h.category === category);
      if (!match) return null;
      return `Historical observation (${match.fieldCode}, ${match.cropStage}): "${match.recommendedAction}" → ${match.outcome.summary}`;
    };

    // 1. Water / Irrigation check
    if (moisture < 33 || irr === "1 time/week" || irr === "Bi-weekly") {
      const hist = findHistoricalSupport("water");
      recs.push({
        key: `${fieldIdStr}-water`,
        fieldId: fieldIdStr,
        fieldCode: field.code,
        fieldName: field.name,
        cropStage: stage,
        category: "water",
        issue: `Sub-optimal root-zone moisture (${moisture.toFixed(1)}%) under ${irr} schedule`,
        whyItMatters: `During ${stage}, sugarcane stalk elongation and sucrose accumulation slow down sharply when soil moisture drops below 33%.`,
        recommendedAction: `Schedule 25 mm drip irrigation on ${field.code} and shift frequency toward 2–3 times/week.`,
        priority: moisture < 30 || irr === "Bi-weekly" ? "high" : "medium",
        timeframe: "Within 24–48 hours",
        expectedOutcome: "Target root-zone moisture recovery of +3% to +5% (34–38%).",
        supportingData:
          hist ||
          `Current telemetry: Moisture ${moisture.toFixed(1)}%, Schedule: ${irr}, Soil: ${field.soilType || "Black Soil"}.`,
        historicalContext: hist,
      });
    }

    // 2. Soil Nutrient (NPK) check
    if (nitrogen < 230 || potassium < 145) {
      const hist = findHistoricalSupport("soil");
      recs.push({
        key: `${fieldIdStr}-soil`,
        fieldId: fieldIdStr,
        fieldCode: field.code,
        fieldName: field.name,
        cropStage: stage,
        category: "soil",
        issue: `Nutrient gap on ${field.code} (N: ${nitrogen} kg/ha, K: ${potassium} kg/ha)`,
        whyItMatters: `Sugarcane in ${stage} has high Nitrogen and Potassium uptake for cane girth, tillering, and sugar recovery.`,
        recommendedAction:
          nitrogen < 230
            ? `Apply split top-dressing of 45 kg/ha Urea (or fertigation equivalent) on ${field.code}.`
            : `Supplement 30 kg/ha Muriate of Potash (MOP) on ${field.code}.`,
        priority: nitrogen < 200 ? "high" : "medium",
        timeframe: "Within 3–5 days",
        expectedOutcome: "Restore available Nitrogen toward 240–260 kg/ha for balanced stalk growth.",
        supportingData:
          hist ||
          `Soil record: N ${nitrogen} kg/ha, P ${field.phosphorus ?? 80} kg/ha, K ${potassium} kg/ha (${field.soilType || "Black Soil"}).`,
        historicalContext: hist,
      });
    }

    // 3. Pest & Canopy Health check
    if (pest === "None" || pest === "Chemical" || field.riskLevel === "Moderate" || field.riskLevel === "High") {
      const hist = findHistoricalSupport("pest");
      recs.push({
        key: `${fieldIdStr}-pest`,
        fieldId: fieldIdStr,
        fieldCode: field.code,
        fieldName: field.name,
        cropStage: stage,
        category: "pest",
        issue: `Pest & borer watch on ${field.code} (${pest} management, Risk: ${field.riskLevel || "Low"})`,
        whyItMatters: `Top shoot borer and internode borer during ${stage} reduce millable cane weight and sucrose recovery.`,
        recommendedAction: `Inspect lower internodes on ${field.code} and maintain pheromone traps / Trichogramma biological control.`,
        priority: field.riskLevel === "High" || pest === "None" ? "high" : "low",
        timeframe: "Within 5–7 days",
        expectedOutcome: "Maintain canopy NDVI ≥ 0.80 and prevent stalk borer damage.",
        supportingData:
          hist ||
          `Canopy NDVI: ${field.currentNDVI ?? 0.82}, Pest Control: ${pest}, Variety: ${field.cropVariety || "Co 86032"}.`,
        historicalContext: hist,
      });
    }

    // 4. Satellite-Detected Stress Check (only when backed by stored SatelliteObservation / CropStressAssessment)
    const latestStress = stressAssessments.find((s: any) => s.fieldId?.toString() === fieldIdStr);
    if (latestStress && (latestStress.stressLevel === "Moderate" || latestStress.stressLevel === "High" || latestStress.stressLevel === "Low")) {
      recs.push({
        key: `${fieldIdStr}-satellite`,
        fieldId: fieldIdStr,
        fieldCode: field.code,
        fieldName: field.name,
        cropStage: stage,
        category: "crop_health",
        issue: `Satellite vegetation stress signal (${latestStress.stressLevel}) on ${field.code}`,
        whyItMatters:
          "Sentinel-2 NDVI change indicates localized canopy reflectance shift. Satellite imagery alone is not a definitive diagnosis—ground inspection is required.",
        recommendedAction: `Walk ${field.code} to inspect irrigation uniformity, drainage, and leaf/stalk symptoms in the lower-NDVI zone.`,
        priority: latestStress.stressLevel === "High" ? "high" : "medium",
        timeframe: "Within 48 hours",
        expectedOutcome: "Verify cause of canopy reflectance shift before scheduling corrective input.",
        supportingData: `${latestStress.insight}${latestStress.contributingFactors?.length ? ` Possible context: ${latestStress.contributingFactors.join(", ")}.` : ""}`,
        historicalContext: findHistoricalSupport("crop_health"),
      });
    }
  }

  return recs;
}

export async function getClosedLoopRecommendations(req: AuthRequest, res: Response) {
  try {
    const { farmId } = req.params;
    let targetFarm = null;
    if (farmId && farmId !== "default" && farmId.match(/^[0-9a-fA-F]{24}$/)) {
      targetFarm = await Farm.findById(farmId);
    }
    if (!targetFarm) targetFarm = await Farm.findOne();
    if (!targetFarm) return res.status(404).json({ message: "Farm not found" });

    const fields = await Field.find({ farmId: targetFarm._id });
    const interventions = await FarmIntervention.find({ farmId: targetFarm._id }).sort({ createdAt: -1 });
    const stressAssessments = await CropStressAssessment.find({ farmId: targetFarm._id }).sort({ evaluatedAt: -1 });
    const recommendations = buildDynamicRecommendations(fields, interventions, stressAssessments);

    return res.json({
      status: "success",
      farmId: targetFarm._id,
      recommendations,
      interventions,
      summary: {
        totalRecommendations: recommendations.length,
        totalInterventions: interventions.length,
        completedCount: interventions.filter((i: any) => i.status === "completed").length,
        measuredImprovements: interventions.filter((i: any) => i.outcome?.status === "measured_improvement").length,
        pendingOutcomes: interventions.filter(
          (i: any) => i.status === "completed" && (!i.outcome || i.outcome.status === "insufficient_data")
        ).length,
      },
    });
  } catch (err: any) {
    return res.status(500).json({ message: "Failed to analyze farm interventions", error: err.message });
  }
}

export async function createIntervention(req: AuthRequest, res: Response) {
  try {
    const {
      farmId,
      fieldId,
      recommendationId,
      category,
      issue,
      whyItMatters,
      recommendedAction,
      priority,
      timeframe,
      expectedOutcome,
      supportingData,
      status = "planned",
      implementedDate,
      quantityUsed = "",
      farmerObservation = "",
    } = req.body;

    if (!fieldId || !recommendedAction) {
      return res.status(400).json({ message: "fieldId and recommendedAction are required" });
    }
    if (!["planned", "in_progress", "completed", "skipped"].includes(status)) {
      return res.status(400).json({ message: "Invalid intervention status" });
    }

    const field = await Field.findById(fieldId);
    if (!field) return res.status(404).json({ message: "Parcel not found" });

    const targetFarmId = farmId || field.farmId;

    // Prevent duplicate active intervention for same parcel & action
    const existing = await FarmIntervention.findOne({
      fieldId: field._id,
      recommendedAction,
    });
    if (existing && ["planned", "in_progress"].includes(existing.status)) {
      return res.status(409).json({
        message: "An active intervention for this action on this parcel already exists.",
        intervention: existing,
      });
    }

    const initialSnapshot = {
      soilMoisturePct: Number(field.currentSoilMoisture ?? 34.0),
      ndvi: Number(field.currentNDVI ?? 0.82),
      nitrogen: Number(field.nitrogen ?? 240),
      phosphorus: Number(field.phosphorus ?? 80),
      potassium: Number(field.potassium ?? 160),
      irrigationFrequency: field.irrigationFrequency || "2 times/week",
      riskLevel: field.riskLevel || "Low",
      capturedAt: new Date(),
    };

    const doc = await FarmIntervention.create({
      farmerId: req.user?._id || targetFarmId,
      farmId: targetFarmId,
      fieldId: field._id,
      fieldCode: field.code,
      fieldName: field.name,
      recommendationId: recommendationId || undefined,
      category: category || "water",
      issue: issue || "Parcel agronomic adjustment",
      whyItMatters: whyItMatters || "Supports sugarcane growth and yield stability.",
      recommendedAction,
      priority: priority || "medium",
      timeframe: timeframe || "Within 48 hours",
      expectedOutcome: expectedOutcome || "Stabilize target parcel indicator.",
      supportingData: supportingData || "",
      cropStage: field.cropStage || "Grand Growth",
      status,
      implementedDate: implementedDate ? new Date(implementedDate) : status === "completed" ? new Date() : undefined,
      quantityUsed,
      farmerObservation,
      initialSnapshot,
      observations: [],
      outcome:
        status === "completed"
          ? {
              status: "insufficient_data",
              summary: "Outcome pending — additional observations required.",
              moistureDeltaPct: null,
              ndviDelta: null,
              nitrogenDelta: null,
              intendedOutcomeAchieved: false,
              dataAvailability: "0 post-intervention observations",
              reliabilityNote: "Record post-intervention measurements to evaluate outcome.",
              evaluatedAt: new Date(),
            }
          : undefined,
    });

    await FarmEvent.create({
      farmId: targetFarmId,
      fieldId: field._id,
      fieldName: field.name,
      eventType: "Intervention Logged",
      title: `${field.code}: ${recommendedAction} (${status.replace("_", " ")})`,
      description: farmerObservation || `Quantity: ${quantityUsed || "Not specified"}. Baseline moisture ${initialSnapshot.soilMoisturePct}%, N ${initialSnapshot.nitrogen} kg/ha.`,
      timestamp: new Date(),
    });

    return res.status(201).json({ status: "success", intervention: doc });
  } catch (err: any) {
    return res.status(500).json({ message: "Failed to create intervention", error: err.message });
  }
}

export async function updateInterventionStatus(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const { status, implementedDate, quantityUsed, farmerObservation } = req.body;

    if (status && !["planned", "in_progress", "completed", "skipped"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const intervention = await FarmIntervention.findById(id);
    if (!intervention) return res.status(404).json({ message: "Intervention not found" });

    if (status) intervention.status = status;
    if (implementedDate) intervention.implementedDate = new Date(implementedDate);
    else if (status === "completed" && !intervention.implementedDate) intervention.implementedDate = new Date();
    if (quantityUsed !== undefined) intervention.quantityUsed = quantityUsed;
    if (farmerObservation !== undefined) intervention.farmerObservation = farmerObservation;

    if (intervention.status === "completed") {
      intervention.outcome = evaluateInterventionOutcome(intervention);
    }

    await intervention.save();

    await FarmEvent.create({
      farmId: intervention.farmId,
      fieldId: intervention.fieldId,
      fieldName: intervention.fieldName,
      eventType: "Intervention Updated",
      title: `${intervention.fieldCode}: Marked ${intervention.status.replace("_", " ")}`,
      description: intervention.farmerObservation || intervention.recommendedAction,
      timestamp: new Date(),
    });

    return res.json({ status: "success", intervention });
  } catch (err: any) {
    return res.status(500).json({ message: "Failed to update intervention", error: err.message });
  }
}

export async function recordInterventionObservation(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const { soilMoisturePct, ndvi, nitrogen, phosphorus, potassium, note = "" } = req.body;

    if (
      soilMoisturePct === undefined &&
      ndvi === undefined &&
      nitrogen === undefined &&
      phosphorus === undefined &&
      potassium === undefined
    ) {
      return res.status(400).json({ message: "At least one post-intervention measurement is required." });
    }

    const intervention = await FarmIntervention.findById(id);
    if (!intervention) return res.status(404).json({ message: "Intervention not found" });

    const obs = {
      soilMoisturePct: soilMoisturePct !== undefined && soilMoisturePct !== "" ? Number(soilMoisturePct) : undefined,
      ndvi: ndvi !== undefined && ndvi !== "" ? Number(ndvi) : undefined,
      nitrogen: nitrogen !== undefined && nitrogen !== "" ? Number(nitrogen) : undefined,
      phosphorus: phosphorus !== undefined && phosphorus !== "" ? Number(phosphorus) : undefined,
      potassium: potassium !== undefined && potassium !== "" ? Number(potassium) : undefined,
      note,
      recordedAt: new Date(),
    };

    const observations = Array.isArray(intervention.observations) ? [...intervention.observations, obs] : [obs];
    intervention.observations = observations;
    if (intervention.status !== "completed") {
      intervention.status = "completed";
      if (!intervention.implementedDate) intervention.implementedDate = new Date();
    }
    intervention.outcome = evaluateInterventionOutcome(intervention);
    await intervention.save();

    // Update parcel telemetry strictly with the actual recorded values
    const field = await Field.findById(intervention.fieldId);
    if (field) {
      if (obs.soilMoisturePct !== undefined) field.currentSoilMoisture = obs.soilMoisturePct;
      if (obs.ndvi !== undefined) field.currentNDVI = obs.ndvi;
      if (obs.nitrogen !== undefined) field.nitrogen = obs.nitrogen;
      if (obs.phosphorus !== undefined) field.phosphorus = obs.phosphorus;
      if (obs.potassium !== undefined) field.potassium = obs.potassium;
      field.lastUpdated = new Date();
      await field.save();
    }

    await FarmEvent.create({
      farmId: intervention.farmId,
      fieldId: intervention.fieldId,
      fieldName: intervention.fieldName,
      eventType: "Outcome Evaluated",
      title: `${intervention.fieldCode}: ${intervention.outcome.status.replace(/_/g, " ")}`,
      description: intervention.outcome.summary,
      timestamp: new Date(),
    });

    return res.json({ status: "success", intervention, outcome: intervention.outcome });
  } catch (err: any) {
    return res.status(500).json({ message: "Failed to record observation", error: err.message });
  }
}
