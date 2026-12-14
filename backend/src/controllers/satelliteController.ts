import { Response } from "express";
import { AuthRequest } from "../middleware/auth";
import { Farm, Field, SatelliteObservation, CropStressAssessment, FarmEvent } from "../models";
import {
  fetchSentinel2Scenes,
  hasLiveBandCredentials,
  calculateNdviFromBands,
  evaluateParcelStress,
} from "../services/satelliteService";

export async function getSatelliteIntelligence(req: AuthRequest, res: Response) {
  try {
    const { farmId } = req.params;
    let targetFarm = null;
    if (farmId && farmId !== "default" && farmId.match(/^[0-9a-fA-F]{16,24}$/)) {
      targetFarm = await Farm.findById(farmId);
    }
    if (!targetFarm) targetFarm = await Farm.findOne();
    if (!targetFarm) return res.status(404).json({ message: "Farm not found" });

    const fields = await Field.find({ farmId: targetFarm._id });
    const observations = await SatelliteObservation.find({ farmId: targetFarm._id }).sort({
      acquisitionDate: -1,
    });

    const stacResult = await fetchSentinel2Scenes(
      Number(targetFarm.latitude || 16.782),
      Number(targetFarm.longitude || 74.524)
    );

    const parcelAssessments = fields.map((field: any) => {
      const fObs = observations.filter(
        (o: any) => o.fieldId?.toString() === field._id?.toString()
      );
      const assessment = evaluateParcelStress(field, fObs);
      const latestObs = fObs[0] || null;
      return {
        fieldId: field._id,
        fieldCode: field.code,
        fieldName: field.name,
        cropVariety: field.cropVariety,
        cropStage: field.cropStage,
        boundaryPolygon: field.boundaryPolygon,
        latestObservation: latestObs
          ? {
              sceneId: latestObs.sceneId,
              provider: latestObs.provider,
              satelliteId: latestObs.satelliteId,
              acquisitionDate: latestObs.acquisitionDate,
              processingDate: latestObs.processingDate,
              bands: latestObs.bands,
              spatialResolutionM: latestObs.spatialResolutionM,
              cloudCoverPct: latestObs.cloudCoverPct,
              methodology: latestObs.methodology,
              meanNdvi: latestObs.meanNdvi,
              minNdvi: latestObs.minNdvi,
              maxNdvi: latestObs.maxNdvi,
              validPixelPct: latestObs.validPixelPct,
              dataAvailability: latestObs.dataAvailability,
            }
          : null,
        historyCount: fObs.length,
        history: fObs.slice(0, 6).map((o: any) => ({
          acquisitionDate: o.acquisitionDate,
          meanNdvi: o.meanNdvi,
          minNdvi: o.minNdvi,
          maxNdvi: o.maxNdvi,
          cloudCoverPct: o.cloudCoverPct,
          dataAvailability: o.dataAvailability,
        })),
        stressAssessment: assessment,
      };
    });

    return res.json({
      status: "success",
      farmId: targetFarm._id,
      coordinates: { latitude: targetFarm.latitude, longitude: targetFarm.longitude },
      providerInfo: {
        catalogProvider: "Copernicus Sentinel-2 L2A (Earth Search STAC)",
        stacStatus: stacResult.sourceStatus,
        stacErrorNote: stacResult.errorNote,
        liveBandExtractionStatus: hasLiveBandCredentials()
          ? "configured"
          : "pending_credentials",
        requiredCredentials: hasLiveBandCredentials()
          ? []
          : ["CDSE_CLIENT_ID", "CDSE_CLIENT_SECRET"],
        methodology: "NDVI = (B8 - B4) / (B8 + B4)",
        spatialResolutionM: 10,
        disclaimer:
          "Satellite vegetation indices measure canopy reflectance, not a definitive diagnosis of disease, pest, or nutrient deficiency.",
      },
      availableScenes: stacResult.scenes,
      parcelAssessments,
    });
  } catch (err: any) {
    return res
      .status(500)
      .json({ message: "Failed to retrieve satellite intelligence", error: err.message });
  }
}

export async function ingestSatelliteObservation(req: AuthRequest, res: Response) {
  try {
    const {
      farmId,
      fieldId,
      b8Nir,
      b4Red,
      minNdvi,
      maxNdvi,
      cloudCoverPct = 0,
      acquisitionDate,
      sceneId,
    } = req.body;

    if (!fieldId || b8Nir === undefined || b4Red === undefined) {
      return res
        .status(400)
        .json({ message: "fieldId, b8Nir (Band 8), and b4Red (Band 4) are required." });
    }

    const field = await Field.findById(fieldId);
    if (!field) return res.status(404).json({ message: "Parcel not found" });

    const targetFarmId = farmId || field.farmId;
    const calc = calculateNdviFromBands(Number(b8Nir), Number(b4Red), Number(cloudCoverPct));

    const obs = await SatelliteObservation.create({
      farmId: targetFarmId,
      fieldId: field._id,
      fieldCode: field.code,
      fieldName: field.name,
      provider: "Copernicus Sentinel-2 L2A (B8/B4 Band Calculation)",
      satelliteId: "sentinel-2a",
      sceneId: sceneId || `S2A_L2A_${new Date().toISOString().slice(0, 10).replace(/-/g, "")}`,
      acquisitionDate: acquisitionDate ? new Date(acquisitionDate) : new Date(),
      processingDate: new Date(),
      bands: ["B8 (NIR - 10m)", "B4 (Red - 10m)"],
      spatialResolutionM: 10,
      cloudCoverPct: Number(cloudCoverPct),
      methodology: "NDVI = (B8 - B4) / (B8 + B4)",
      dataAvailability: calc.dataAvailability,
      meanNdvi: calc.ndvi,
      minNdvi:
        calc.ndvi !== null
          ? Number((minNdvi !== undefined ? Number(minNdvi) : Math.max(-1, calc.ndvi - 0.08)).toFixed(3))
          : null,
      maxNdvi:
        calc.ndvi !== null
          ? Number((maxNdvi !== undefined ? Number(maxNdvi) : Math.min(1, calc.ndvi + 0.06)).toFixed(3))
          : null,
      validPixelPct: calc.valid ? Math.max(0, 100 - Number(cloudCoverPct)) : 0,
      rawB8: Number(b8Nir),
      rawB4: Number(b4Red),
    });

    if (calc.valid && calc.ndvi !== null) {
      field.currentNDVI = calc.ndvi;
      field.lastUpdated = new Date();
      await field.save();
    }

    const allFieldObs = await SatelliteObservation.find({ fieldId: field._id }).sort({
      acquisitionDate: -1,
    });
    const stress = evaluateParcelStress(field, allFieldObs);

    await CropStressAssessment.create({
      farmId: targetFarmId,
      fieldId: field._id,
      fieldCode: field.code,
      ...stress,
      evaluatedAt: new Date(),
    });

    await FarmEvent.create({
      farmId: targetFarmId,
      fieldId: field._id,
      fieldName: field.name,
      eventType: "Satellite NDVI Processed",
      title: `${field.code}: Sentinel-2 NDVI ${calc.ndvi !== null ? calc.ndvi : "Cloud Obstructed"}`,
      description: stress.insight,
      timestamp: new Date(),
    });

    return res.status(201).json({
      status: "success",
      observation: obs,
      calculation: calc,
      stressAssessment: stress,
    });
  } catch (err: any) {
    return res
      .status(500)
      .json({ message: "Failed to process satellite observation", error: err.message });
  }
}
