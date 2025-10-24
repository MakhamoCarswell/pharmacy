import { Request, Response } from "express";
import * as MedicationModel from "../models/medication.model";

export const createMedication = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const {
      code,
      status,
      manufacturer,
      form,
      ingredient,
      createdBy,
    } = req.body;

    if (!code || !status || !createdBy) {
      res.status(400).json({ message: "Required fields: code, status, createdBy" });
      return;
    }

    const result = await MedicationModel.createMedication({
        code,
        status,
        manufacturer,
        form,
        ingredient,
        createdBy,
        isActive: false
    });

    res.status(201).json({
      message: result.message,
      medicationId: result.medicationId,
    });
  } catch (error) {
    console.error("Error creating medication:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getMedicationById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const medication = await MedicationModel.getMedicationById(id);

    res.status(200).json(medication);
  } catch (error) {
    console.error("Error fetching medication:", error);
    if ((error as Error).message.includes("not found")) {
      res.status(404).json({ message: (error as Error).message });
      return;
    }
    res.status(500).json({ message: (error as Error).message });
  }
};

export const updateMedication = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { code, status, manufacturer, form, ingredient, updatedBy } = req.body;

    if (!updatedBy) {
      res.status(400).json({ message: "updatedBy is required" });
      return;
    }

    const result = await MedicationModel.updateMedication(id, {
      code,
      status,
      manufacturer,
      form,
      ingredient,
      updatedBy,
    });

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error updating medication:", error);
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

export const deleteMedication = async (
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

    const result = await MedicationModel.deleteMedication(id, deletedBy);

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error deleting medication:", error);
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

export const getMedications = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const medications = await MedicationModel.getMedications();
    res.status(200).json(medications);
  } catch (error) {
    console.error("Error fetching medications:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};