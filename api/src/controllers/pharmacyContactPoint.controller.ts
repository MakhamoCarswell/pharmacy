import { Request, Response } from "express";
import * as PharmacyContactPointModel from "../models/pharmacyContactPoint.model";

export const createPharmacyContactPoint = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { pharmacyId, contactSystem, contactValue, contactUse, createdBy } =
      req.body;

    if (
      !pharmacyId ||
      !contactSystem ||
      !contactValue ||
      !contactUse ||
      !createdBy
    ) {
      res.status(400).json({ message: "All fields are required" });
      return;
    }

    const result = await PharmacyContactPointModel.createPharmacyContactPoint({
      pharmacyId,
      contactSystem,
      contactValue,
      contactUse,
      createdBy,
      isActive: false,
    });

    res.status(201).json({
      message: result.message,
      contactId: result.contactId,
      pharmacyId: result.pharmacyId,
    });
  } catch (error) {
    console.error("Error creating contact point:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};
export const getPharmacyContactPointById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const contactPoint =
      await PharmacyContactPointModel.getPharmacyContactPointById(id);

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

export const updatePharmacyContactPoint = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { contactSystem, contactValue, contactUse, isActive, updatedBy } =
      req.body;

    const result = await PharmacyContactPointModel.updatePharmacyContactPoint(
      id,
      {
        contactSystem,
        contactValue,
        contactUse,
        isActive,
        updatedBy,
      }
    );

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

export const deletePharmacyContactPoint = async (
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

    const result = await PharmacyContactPointModel.deletePharmacyContactPoint(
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

export const getPharmacyContactPoints = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const contactPoints =
      await PharmacyContactPointModel.getAllPharmacyContactPoint();
    res.status(200).json(contactPoints);
  } catch (error) {
    console.error("Error fetching contact points:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};
export const getPharmacyContactPointsByPharmacyId = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { pharmacyId } = req.params;
    const contactPoints = await PharmacyContactPointModel.getPharmacyContactPointsByPharmacyId(pharmacyId);
    
    if (!contactPoints || contactPoints.length === 0) {
      res.status(404).json({ message: "No contact points found for this pharmacy" });
      return;
    }

    res.status(200).json(contactPoints);
  } catch (error) {
    console.error("Error fetching contact points by pharmacyId:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};