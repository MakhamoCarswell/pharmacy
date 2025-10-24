import { Request, Response } from "express";
import * as PatientContactPointModel from "../models/patientContactPoint.model";

export const createPatientContactPoint = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const {
      patientId,
      contactSystem,
      contactValue,
      contactUse,
      createdBy,
    } = req.body;

    if (
      !patientId ||
      !contactSystem ||
      !contactValue ||
      !contactUse ||
      !createdBy
    ) {
      res.status(400).json({ message: "All fields are required" });
      return;
    }

    const result = await PatientContactPointModel.createPatientContactPoint({
      patientId,
      contactSystem,
      contactValue,
      contactUse,
      createdBy,
      isActive: false,
    });

    res.status(201).json({
      message: result.message,
      contactId: result.contactId,
      patientId: result.patientId,
    });
  } catch (error) {
    console.error("Error creating contact point:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};
export const getPatientContactPointById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const contactPoint =
      await PatientContactPointModel.getPatientContactPointById(id);

    if (!contactPoint) {
      res.status(404).json({ message: "Contact point not found" });
      return;
    }

    res.status(200).json(contactPoint);
  } catch (error) {
    console.error("Error fetching contact point:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const updatePatientContactPoint = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { contactSystem, contactValue, contactUse, isActive, updatedBy } =
      req.body;

    const result =
      await PatientContactPointModel.updatePatientContactPoint(id, {
        contactSystem,
        contactValue,
        contactUse,
        isActive,
        updatedBy,
      });

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error updating contact point:", error);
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

export const deletePatientContactPoint = async (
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

    const result =
      await PatientContactPointModel.deletePatientContactPoint(
        id,
        deletedBy
      );

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error deleting contact point:", error);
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

export const getPatientContactPoints = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const contactPoints =
      await PatientContactPointModel.getAllPatientContactPoint();
    res.status(200).json(contactPoints);
  } catch (error) {
    console.error("Error fetching contact points:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};
export const getPatientContactPointsByPatientId = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { patientId } = req.params;
    const contactPoints =
      await PatientContactPointModel.getPatientContactPointsByPatientId(patientId);

    res.status(200).json(contactPoints);
  } catch (error) {
    console.error("Error fetching contact points by patientId:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};