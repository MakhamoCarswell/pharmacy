import { Request, Response } from "express";
import * as MedicationRequestModel from "../models/medicationRequest.model";

export const createMedicationRequest = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const {
      identifier,
      patientId,
      requesterId,
      pharmacyId,
      authoredOn,
      dosageInstruction,
      dispenseRequestQuantity,
      status,
      intent,
      createdBy,
    } = req.body;

    if (
      !identifier ||
      !patientId ||
      !requesterId ||
      !pharmacyId ||
      !authoredOn ||
      !dosageInstruction ||
      !dispenseRequestQuantity ||
      !status ||
      !intent ||
      !createdBy
    ) {
      res.status(400).json({ message: "All fields are required" });
      return;
    }

    const result = await MedicationRequestModel.createMedicationRequest({
      identifier,
      patientId,
      requesterId,
      pharmacyId,
      authoredOn,
      dosageInstruction,
      dispenseRequestQuantity,
      status,
      intent,
      createdBy,
      isActive: false,
    });

    res.status(201).json({
      message: result.message,
      medicationRequestId: result.requestId,
    });
  } catch (error) {
    console.error("Error creating medication request:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getAllMedicationRequests = async (req: Request, res: Response) => {
  try {
    const medications = await MedicationRequestModel.getMedicationRequests();
    res.status(200).json(medications);
  } catch (error) {
    console.error("Error in getAllMedicationRequests:", error);

    if (error instanceof Error) {
      res
        .status(500)
        .json({ message: "Internal Server Error", details: error.message });
    } else {
      res
        .status(500)
        .json({ message: "Internal Server Error", details: String(error) });
    }
  }
};

export const getMedicationRequestById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const medicationRequest =
      await MedicationRequestModel.getMedicationRequestById(id);

    if (!medicationRequest) {
      res.status(404).json({ message: "Medication Request not found" });
      return;
    }

    res.status(200).json(medicationRequest);
  } catch (error) {
    console.error("Error fetching medication request:", error);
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
      await MedicationRequestModel.getMedicationRequestsByPatient(id);
    res.status(200).json(requests);
  } catch (error) {
    console.error("Error fetching medication requests by patient:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const updateMedicationRequest = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const {
      dispenseRequestQuantity,
      dosageInstruction,
      status,
      intent,
      isActive,
      updatedBy,
      pharmacyId,
    } = req.body;

    if (!updatedBy) {
      res.status(400).json({ message: "updatedBy is required" });
      return;
    }

    const result = await MedicationRequestModel.updateMedicationRequest(id, {
      dispenseRequestQuantity,
      dosageInstruction,
      status,
      intent,
      isActive,
      updatedBy,
      pharmacyId,
    });

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error updating medication request:", error);
    if (
      (error as Error).message.includes("not found") ||
      (error as Error).message.includes("No update performed")
    ) {
      res.status(404).json({ message: (error as Error).message });
      return;
    }
    res.status(500).json({ message: (error as Error).message });
  }
};

export const deleteMedicationRequest = async (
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

    const result = await MedicationRequestModel.deleteMedicationRequest(
      id,
      deletedBy
    );
    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error deleting medication request:", error);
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

export const getMedicationRequestsByRequester = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const requests =
      await MedicationRequestModel.getMedicationRequestsByRequester(id);
    res.status(200).json(requests);
  } catch (error) {
    console.error("Error fetching medication requests by requester:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getMedicationRequestsByPharmacy = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const requests =
      await MedicationRequestModel.getMedicationRequestsByPharmacy(id);
    res.status(200).json(requests);
  } catch (error) {
    console.error("Error fetching medication requests by pharmacy:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};