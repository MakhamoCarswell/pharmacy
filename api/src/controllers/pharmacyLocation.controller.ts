import { Request, Response } from "express";
import * as PharmacyLocationModel from "../models/pharmacyLocation.model";

export const createLocation = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { pharmacyId, address, longitude, latitude } = req.body;

    if (!pharmacyId || !address || !longitude || !latitude) {
      res.status(400).json({ message: "All fields are required" });
      return;
    }

    const result = await PharmacyLocationModel.createLocation({
      pharmacyId,
      address,
      longitude,
      latitude,
      isActive: true,
      createdBy: "Admin",
    });

    res.status(201).json({
      message: result.message,
      locationId: result.locationId,
    });
  } catch (error) {
    console.error("Error creating location:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getLocationById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const location = await PharmacyLocationModel.getLocationById(id);

    if (!location) {
      res.status(404).json({ message: "location not found" });
      return;
    }

    res.status(200).json(location);
  } catch (error) {
    console.error("Error fetching location:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const updateLocation = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { address, longitude, latitude, isActive, updatedBy, updatedDate } =
      req.body;

    const result = await PharmacyLocationModel.updateLocation(id, {
      address,
      longitude,
      latitude,
      isActive,
      updatedBy,
      updatedDate,
    });

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error updating location:", error);
    if (
      (error as Error).message.includes("not found") ||
      (error as Error).message.includes("not updated")
    ) {
      res.status(404).json({ message: (error as Error).message });
      return;
    }
    res.status(500).json({ message: (error as Error).message });
  }
};

export const deleteLocation = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { deletedBy } = req.body;

    if (!deletedBy) {
      res.status(400).json({ message: "deletedBy is required" });
      return;
    }

    const result = await PharmacyLocationModel.deleteLocation(id, deletedBy);

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error deleting location:", error);
    if (
      (error as Error).message.includes("not found") ||
      (error as Error).message.includes("already deleted")
    ) {
      res.status(404).json({ message: (error as Error).message });
      return;
    }
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getLocations = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const practitioners = await PharmacyLocationModel.getLocations();
    res.status(200).json(practitioners);
  } catch (error) {
    console.error("Error fetching locations:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};
export const getLocationsByPharmacyId = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { pharmacyId } = req.params;
    const locations = await PharmacyLocationModel.getLocationsByPharmacyId(pharmacyId);
    
    if (!locations || locations.length === 0) {
      res.status(404).json({ message: "No locations found for this pharmacy" });
      return;
    }

    res.status(200).json(locations);
  } catch (error) {
    console.error("Error fetching locations by pharmacyId:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};