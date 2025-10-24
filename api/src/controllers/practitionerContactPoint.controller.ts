import { Request, Response } from "express";
import * as PractitionerContactPointModel from "../models/practitionerContactPoint.model";

export const createPractitionerContactPoint = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const {
      practitionerId,
      contactSystem,
      contactValue,
      contactUse,
      createdBy,
    } = req.body;

    if (
      !practitionerId ||
      !contactSystem ||
      !contactValue ||
      !contactUse ||
      !createdBy
    ) {
      res.status(400).json({ message: "All fields are required" });
      return;
    }

    const result =
      await PractitionerContactPointModel.createPractitionerContactPoint({
          practitionerId,
          contactSystem,
          contactValue,
          contactUse,
          createdBy,
          isActive: false
      });

    res.status(201).json({
      message: result.message,
      contactId: result.contactId,
      practitionerId: result.practitionerId,
    });
  } catch (error) {
    console.error("Error creating contact point:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};
export const getPractitionerContactPointById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const contactPoint =
      await PractitionerContactPointModel.getPractitionerContactPointById(id);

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

export const updatePractitionerContactPoint = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { contactSystem, contactValue, contactUse, isActive, updatedBy } =
      req.body;

    const result =
      await PractitionerContactPointModel.updatePractitionerContactPoint(id, {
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

export const deletePractitionerContactPoint = async (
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
      await PractitionerContactPointModel.deletePractitionerContactPoint(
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

export const getPractitionerContactPoints = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const contactPoints =
      await PractitionerContactPointModel.getAllPractitionerContactPoint();
    res.status(200).json(contactPoints);
  } catch (error) {
    console.error("Error fetching contact points:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};
export const getPractitionerContactPointsByPractitionerId = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { practitionerId } = req.params;
    const contactPoints =
      await PractitionerContactPointModel.getPractitionerContactPointsByPractitionerId(practitionerId);

    res.status(200).json(contactPoints);
  } catch (error) {
    console.error("Error fetching contact points by practitionerId:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};