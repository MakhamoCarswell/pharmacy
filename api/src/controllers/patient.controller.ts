import { Request, Response } from "express";
import * as PatientModel from "../models/patient.model";
import { createPatientWithContacts } from "../models/patient.model";

export const createPatient = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { identifier, name, birthDate, gender, createdBy } = req.body;

    if (!identifier || !name || !birthDate || !gender || !createdBy) {
      res.status(400).json({ message: "All fields are required" });
      return;
    }

    const result = await PatientModel.createPatient({
      identifier,
      name,
      birthDate,
      gender,
      createdBy,
      isActive: false,
    });

    res.status(201).json({
      message: result.message,
      patientId: result.patientId,
    });
  } catch (error) {
    console.error("Error creating patient:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getPatientById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const patient = await PatientModel.getPatientById(id);

    if (!patient) {
      res.status(404).json({ message: "patient not found" });
      return;
    }

    res.status(200).json(patient);
  } catch (error) {
    console.error("Error fetching patient:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const updatePatient = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, birthDate, gender, isActive, updatedBy } = req.body;

    const result = await PatientModel.updatePatient(id, {
      name,
      birthDate,
      gender,
      isActive,
      updatedBy,
    });

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error updating patient:", error);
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

export const deletePatient = async (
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

    const result = await PatientModel.deletePatient(id, deletedBy);

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error deleting patient:", error);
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

export const getpatients = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const patients = await PatientModel.getPatients();
    res.status(200).json(patients);
  } catch (error) {
    console.error("Error fetching patients:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getPatientWithContactsById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    const result = await PatientModel.getPatientWithContactsById(id);

    if (!result) {
      res.status(404).json({ message: "Patient not found" });
      return;
    }

    res.status(200).json(result);
  } catch (error) {
    console.error("Error fetching patient with contacts:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const createPatientWithContactsController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { name, identifier, birthDate, gender, createdBy, contactPoints } =
      req.body;

    if (
      !name ||
      !identifier ||
      !birthDate ||
      !gender ||
      !createdBy ||
      !Array.isArray(contactPoints)
    ) {
      res.status(400).json({ message: "All fields are required." });
    }

    const result = await createPatientWithContacts({
      name,
      identifier,
      birthDate,
      gender,
      createdBy,
      contactPoints,
    });

    res.status(201).json({
      message: "Patient and contact points created successfully.",
      patient: result.patientId,
    });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};
