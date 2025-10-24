import { Request, Response } from "express";
import * as AdminModel from "../models/admin.model";

export const createAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, role, createdBy } = req.body;

    if (!name || !role || !createdBy) {
      res.status(400).json({ message: "Required fields: name, role, createdBy" });
      return;
    }

    const result = await AdminModel.createAdmin({
        name,
        role,
        createdBy,
        isActive: false
    });

    res.status(201).json({
      message: result.message,
      adminId: result.adminId,
    });
  } catch (error) {
    console.error("Error creating admin:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getAdminById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const admin = await AdminModel.getAdminById(id);

    res.status(200).json(admin);
  } catch (error) {
    console.error("Error fetching admin:", error);
    if ((error as Error).message.includes("not found")) {
      res.status(404).json({ message: (error as Error).message });
      return;
    }
    res.status(500).json({ message: (error as Error).message });
  }
};

export const updateAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, role, updatedBy } = req.body;

    if (!updatedBy) {
      res.status(400).json({ message: "updatedBy is required" });
      return;
    }

    const result = await AdminModel.updateAdmin(id, {
      name,
      role,
      updatedBy,
    });

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error updating admin:", error);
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

export const deleteAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { deletedBy } = req.body;

    if (!deletedBy) {
      res.status(400).json({ message: "deletedBy is required" });
      return;
    }

    const result = await AdminModel.deleteAdmin(id, deletedBy);

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error deleting admin:", error);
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

export const getAdmins = async (req: Request, res: Response): Promise<void> => {
  try {
    const admins = await AdminModel.getAdmins();
    res.status(200).json(admins);
  } catch (error) {
    console.error("Error fetching admins:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};