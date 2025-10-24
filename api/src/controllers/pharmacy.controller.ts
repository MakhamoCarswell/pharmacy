import { Request, Response } from "express";
import * as PharmacyModel from "../models/pharmacy.model";

export const createPharmacy = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { identifier, name, type, createdBy } = req.body;

    if (!identifier || !name || !type || !createdBy) {
      res.status(400).json({ message: "All fields are required" });
      return;
    }

    const result = await PharmacyModel.createPharmacy({
      identifier,
      name,
      type,
      createdBy,
      isActive: false,
    });

    res.status(201).json({
      message: result.message,
      pharmacyId: result.pharmacyId,
    });
  } catch (error) {
    console.error("Error creating pharmacy:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getPharmacyById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const pharmacy = await PharmacyModel.getPharmacyById(id);

    if (!pharmacy) {
      res.status(404).json({ message: "pharmacy not found" });
      return;
    }

    res.status(200).json(pharmacy);
  } catch (error) {
    console.error("Error fetching pharmacy:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const updatePharmacy = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, type, isActive, updatedBy } = req.body;

    const result = await PharmacyModel.updatePharmacy(id, {
      name,
      type,
      isActive,
      updatedBy,
    });

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error updating pharmacy:", error);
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

export const deletePharmacy = async (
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

    const result = await PharmacyModel.deletePharmacy(id, deletedBy);

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error deleting pharmacy:", error);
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

export const getPharmacies = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const pharmacies = await PharmacyModel.getPharmacies();
    res.status(200).json(pharmacies);
  } catch (error) {
    console.error("Error fetching pharmacies:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getPharmacyWithContactsById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    const result = await PharmacyModel.getPharmacyWithContactsById(id);

    if (!result) {
      res.status(404).json({ message: "Pharmacy not found" });
      return;
    }

    res.status(200).json(result);
  } catch (error) {
    console.error("Error fetching pharmacy with contacts:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const createPharmacyWithContactsAndLocationController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { name, identifier, type, createdBy, contactPoints, location } =
      req.body;

    if (
      !name ||
      !identifier ||
      !type ||
      !createdBy ||
      !Array.isArray(contactPoints) ||
      !location ||
      !location.address
    ) {
      res
        .status(400)
        .json({ message: "All required fields must be provided." });
      return;
    }

    const result = await PharmacyModel.createPharmacyWithContactsAndLocation({
      name,
      identifier,
      type,
      createdBy,
      contactPoints,
      location,
    });

    res.status(201).json({
      message: "Pharmacy, contacts, and location created successfully.",
      pharmacyId: result.pharmacyId,
    });
  } catch (error) {
    console.error("Error creating pharmacy:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};