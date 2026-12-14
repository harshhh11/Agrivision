import { Response } from "express";
import { AuthRequest } from "../middleware/auth";
import { Farm, Field, ActualHarvestRecord, FarmEvent } from "../models";
import { buildParcelHarvestAssessment } from "../services/harvestService";
import { QUINTALS_PER_ACRE_TO_TONNES_PER_HA } from "../services/mlService";

export async function getHarvestOptimization(req: AuthRequest, res: Response) {
  try {
    const { farmId } = req.params;
    let targetFarm = null;
    if (farmId && farmId !== "default" && farmId.match(/^[0-9a-fA-F]{16,24}$/)) {
      targetFarm = await Farm.findById(farmId);
    }
    if (!targetFarm) targetFarm = await Farm.findOne();
    if (!targetFarm) return res.status(404).json({ message: "Farm not found" });

    const fields = await Field.find({ farmId: targetFarm._id });
    const assessments = await Promise.all(fields.map((f: any) => buildParcelHarvestAssessment(f)));

    // Prioritize parcels by readinessScore descending, then expectedProductionQ descending
    const prioritizedQueue = [...assessments].sort((a, b) => {
      if (b.readinessScore !== a.readinessScore) return b.readinessScore - a.readinessScore;
      return b.expectedProductionQ - a.expectedProductionQ;
    });

    const actualRecords = await ActualHarvestRecord.find({ farmId: targetFarm._id }).sort({
      actualHarvestDate: -1,
    });

    const totalEstimatedQ = Number(
      assessments.reduce((acc, a) => acc + a.expectedProductionQ, 0).toFixed(1)
    );
    const totalEstimatedTonnes = Number((totalEstimatedQ * 0.1).toFixed(1));

    return res.json({
      status: "success",
      farmId: targetFarm._id,
      summary: {
        totalParcels: assessments.length,
        readyOrApproaching: assessments.filter(
          (a) =>
            a.maturityStatus === "Potentially harvest-ready" ||
            a.maturityStatus === "Approaching maturity"
        ).length,
        totalEstimatedProductionQ: totalEstimatedQ,
        totalEstimatedProductionTonnes: totalEstimatedTonnes,
        recordedHarvestsCount: actualRecords.length,
      },
      assessments,
      prioritizedQueue,
      actualRecords,
    });
  } catch (err: any) {
    return res
      .status(500)
      .json({ message: "Failed to generate harvest optimization", error: err.message });
  }
}

export async function recordActualHarvest(req: AuthRequest, res: Response) {
  try {
    const {
      farmId,
      fieldId,
      actualHarvestDate,
      actualQuantityQ,
      harvestingExpensesInr = 0,
      notes = "",
    } = req.body;

    if (!fieldId || actualQuantityQ === undefined || Number(actualQuantityQ) <= 0) {
      return res
        .status(400)
        .json({ message: "fieldId and positive actualQuantityQ (quintals) are required." });
    }

    const field = await Field.findById(fieldId);
    if (!field) return res.status(404).json({ message: "Parcel not found" });

    const targetFarmId = farmId || field.farmId;
    const areaAcres = Number(field.areaAcres || (field.areaHa ? field.areaHa * 2.47105 : 1));
    const qtyQ = Number(actualQuantityQ);
    const actualYieldQAcre = Number((qtyQ / Math.max(0.1, areaAcres)).toFixed(1));
    const actualYieldTonnesHa = Number(
      (actualYieldQAcre * QUINTALS_PER_ACRE_TO_TONNES_PER_HA).toFixed(1)
    );

    const assessment = await buildParcelHarvestAssessment(field);
    const predictedYieldQAcre = assessment.predictedYieldQAcre;
    const predictedQuantityQ = assessment.expectedProductionQ;
    const predictionErrorQ = Number((qtyQ - predictedQuantityQ).toFixed(1));
    const predictionErrorPct =
      predictedQuantityQ > 0
        ? Number(((predictionErrorQ / predictedQuantityQ) * 100).toFixed(1))
        : 0;

    const record = await ActualHarvestRecord.create({
      farmerId: req.user?._id || targetFarmId,
      farmId: targetFarmId,
      fieldId: field._id,
      fieldCode: field.code,
      fieldName: field.name,
      cropVariety: field.cropVariety || "Co 86032",
      actualHarvestDate: actualHarvestDate ? new Date(actualHarvestDate) : new Date(),
      actualQuantityQ: qtyQ,
      actualYieldQAcre,
      actualYieldTonnesHa,
      harvestingExpensesInr: Number(harvestingExpensesInr) || 0,
      notes,
      predictedYieldQAcre,
      predictedQuantityQ,
      predictionErrorQ,
      predictionErrorPct,
      verifiedForTraining: false,
    });

    await FarmEvent.create({
      farmId: targetFarmId,
      fieldId: field._id,
      fieldName: field.name,
      eventType: "Actual Harvest Recorded",
      title: `${field.code}: Harvested ${qtyQ} Q (${actualYieldQAcre} Q/acre)`,
      description: `Predicted: ${predictedQuantityQ} Q vs Actual: ${qtyQ} Q (Error: ${predictionErrorQ >= 0 ? "+" : ""}${predictionErrorQ} Q / ${predictionErrorPct}%).`,
      timestamp: new Date(),
    });

    return res.status(201).json({ status: "success", record });
  } catch (err: any) {
    return res
      .status(500)
      .json({ message: "Failed to record actual harvest", error: err.message });
  }
}
