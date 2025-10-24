import { Request, Response } from "express";
import * as AuditModel from "../models/auditTrail.model";

export const createAudit = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const {
      entityType,
      entityId,
      action,
      performedBy,
      performedAt,
      description,
      medium,
    } = req.body;

    if (
      !entityType ||
      !entityId ||
      !action ||
      !performedBy ||
      !performedAt ||
      !description ||
      !medium
    ) {
      res.status(400).json({ message: "All fields are required" });
      return;
    }

    const result = await AuditModel.createAudit({
      entityType,
      entityId,
      action,
      performedBy,
      performedAt,
      description,
      medium,
      isActive: true,
      createdBy: "Admin",
    });

    res.status(201).json({
      message: result.message,
      auditId: result.auditId,
    });
  } catch (error) {
    console.error("Error creating audit:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getAuditById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const audit = await AuditModel.getAuditById(id);

    if (!audit) {
      res.status(404).json({ message: "audit not found" });
      return;
    }

    res.status(200).json(audit);
  } catch (error) {
    console.error("Error fetching audit:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const updateAudit = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const {
      action,
      description,
      medium,
      isActive,
      updatedBy,
      updatedDate,
    } = req.body;

    const result = await AuditModel.updateAudit(id, {
      action,
      description,
      medium,
      isActive,
      updatedBy,
      updatedDate,
    });

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error updating audit:", error);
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

export const deleteAudit = async (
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

    const result = await AuditModel.deleteAudit(id, deletedBy);

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error deleting audit:", error);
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

export const getAudits = async (req: Request, res: Response): Promise<void> => {
  try {
    const practitioners = await AuditModel.getAudit();
    res.status(200).json(practitioners);
  } catch (error) {
    console.error("Error fetching audits:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};
