import { Request, Response } from "express";
import * as MedicationDispenseModel from "../models/medicationDispense.model";

export const createMedicationDispense = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const {
      identifier,
      status,
      patientId,
      medicationId,
      performerId,
      quantity,
      authorizingPrescriptionId,
      whenPrepared,
      createdBy,
    } = req.body;

    if (
      !identifier ||
      !status ||
      !patientId ||
      !medicationId ||
      !performerId ||
      !quantity ||
      !authorizingPrescriptionId ||
      !whenPrepared ||
      !createdBy
    ) {
      res.status(400).json({ message: "All fields are required" });
      return;
    }

    const result = await MedicationDispenseModel.createMedicationDispense({
      identifier,
      status,
      patientId,
      medicationId,
      performerId,
      quantity,
      authorizingPrescriptionId,
      whenPrepared,
      isActive: true,
      createdBy,
    });

    res.status(201).json({
      message: result.message,
      dispenseId: result.dispenseId,
    });
  } catch (error) {
    console.error("Error creating medication dispense:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getMedicationDispenseById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const dispense =
      await MedicationDispenseModel.getMedicationDispenseById(id);

    if (!dispense) {
      res.status(404).json({ message: "Medication dispense not found" });
      return;
    }

    res.status(200).json(dispense);
  } catch (error) {
    console.error("Error fetching medication dispense:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const updateMedicationDispense = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, quantity, whenPrepared, updatedBy } = req.body;

    const result = await MedicationDispenseModel.updateMedicationDispense(id, {
      status,
      quantity,
      whenPrepared,
      updatedBy,
    });

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error updating medication dispense:", error);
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

export const deleteMedicationDispense = async (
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

    const result = await MedicationDispenseModel.deleteMedicationRequest(
      id,
      deletedBy
    );

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error deleting medication dispense:", error);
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

export const getMedicationDispense = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const dispenses = await MedicationDispenseModel.getMedicationDispense();
    res.status(200).json(dispenses);
  } catch (error) {
    console.error("Error fetching medication dispenses:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getMedicationRequestsByPatient = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const requests =
      await MedicationDispenseModel.getMedicationDispenseByPatient(id);
    res.status(200).json(requests);
  } catch (error) {
    console.error("Error fetching medication dispense by patient:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getMedicationDispenseByPrescription = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const dispenses = await MedicationDispenseModel.getMedicationDispenseByPrescription(id);
    res.status(200).json(dispenses);
  } catch (error) {
    console.error("Error fetching medication dispense by prescription:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};