import { Request, Response } from "express";
import * as PractitionerModel from "../models/practitioner.model";
import { createPractitionerWithContacts } from "../models/practitioner.model";

export const createPractitioner = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { identifier, name, role, createdBy, picURL } = req.body;

    if (!identifier || !name || !role || !createdBy) {
      res.status(400).json({ message: "All fields are required" });
      return;
    }

    const result = await PractitionerModel.createPractitioner({
      identifier,
      name,
      role,
      createdBy,
      picURL,
      isActive: false,
    });

    res.status(201).json({
      message: result.message,
      practitionerId: result.practitionerId,
    });
  } catch (error) {
    console.error("Error creating practitioner:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getPractitionerById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const practitioner = await PractitionerModel.getPractitionerById(id);

    if (!practitioner) {
      res.status(404).json({ message: "Practitioner not found" });
      return;
    }

    res.status(200).json(practitioner);
  } catch (error) {
    console.error("Error fetching practitioner:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const updatePractitioner = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, role, isActive, updatedBy, picURL } = req.body;

    const result = await PractitionerModel.updatePractitioner(id, {
      name,
      role,
      isActive,
      updatedBy,
      picURL,
    });

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error updating practitioner:", error);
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

export const deletePractitioner = async (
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

    const result = await PractitionerModel.deletePractitioner(id, deletedBy);

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error deleting practitioner:", error);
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

export const getPractitioners = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const practitioners = await PractitionerModel.getPractitioners();
    res.status(200).json(practitioners);
  } catch (error) {
    console.error("Error fetching practitioners:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getPractitionerWithContactsById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    const result = await PractitionerModel.getPractitionerWithContactsById(id);

    if (!result) {
      res.status(404).json({ message: "Practitioner not found" });
      return;
    }

    res.status(200).json(result);
  } catch (error) {
    console.error("Error fetching practitioner with contacts:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const createPractitionerWithContactsController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { name, identifier, role, createdBy, contactPoints, picURL } = req.body;

    if (
      !name ||
      !identifier ||
      !role ||
      !createdBy ||
      !Array.isArray(contactPoints)
    ) {
      res.status(400).json({ message: "All fields are required." });
    }

    const result = await createPractitionerWithContacts({
      name,
      identifier,
      role,
      createdBy,
      picURL,
      contactPoints,
    });

    res.status(201).json({
      message: "Practitioner and contact points created successfully.",
      practitionerId: result.practitionerId,
    });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};
export const getPractitionerByIdentifier = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { identifier } = req.params;
    const practitioner = await PractitionerModel.getPractitionerByIdentifier(identifier);

    if (!practitioner) {
      res.status(404).json({ message: "Practitioner not found" });
      return;
    }

    res.status(200).json(practitioner);
  } catch (error) {
    console.error("Error fetching practitioner:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};