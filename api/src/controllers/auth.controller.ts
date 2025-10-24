import { Request, Response } from "express";
import * as AuthModel from "../models/auth.model";
import { RegisterData, ChangePasswordData, LoginData, ResetData } from "types/type";

const allowedEntityTypes = ["patient", "practitioner", "admin"] as const;

export const createAuth = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { username, passwordHash, createdBy, entityType } = req.body;

    if (!username || !passwordHash || !createdBy || !entityType) {
      res.status(400).json({
        message:
          "Required fields: username, passwordHash, createdBy, entityType",
      });
      return;
    }

    if (!allowedEntityTypes.includes(entityType)) {
      res.status(400).json({
        message: `Invalid entityType. Allowed values: ${allowedEntityTypes.join(", ")}`,
      });
      return;
    }

    const result = await AuthModel.createAuth({
      username,
      passwordHash,
      createdBy,
      isActive: false,
      entityType,
      entityId: "",
    });

    res.status(201).json({
      message: result.message,
      authId: result.authId,
    });
  } catch (error) {
    console.error("Error creating auth:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getAuthById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const auth = await AuthModel.getAuthById(id);

    res.status(200).json(auth);
  } catch (error) {
    console.error("Error fetching auth:", error);
    if ((error as Error).message.includes("not found")) {
      res.status(404).json({ message: (error as Error).message });
      return;
    }
    res.status(500).json({ message: (error as Error).message });
  }
};

export const updateAuth = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { username, passwordHash, updatedBy } = req.body;

    if (!updatedBy) {
      res.status(400).json({ message: "updatedBy is required" });
      return;
    }

    const result = await AuthModel.updateAuth(id, {
      username,
      passwordHash,
      updatedBy,
    });

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error updating auth:", error);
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

export const deleteAuth = async (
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

    const result = await AuthModel.deleteAuth(id, deletedBy);

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error deleting auth:", error);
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

export const getAuths = async (req: Request, res: Response): Promise<void> => {
  try {
    const auths = await AuthModel.getAuths();
    res.status(200).json(auths);
  } catch (error) {
    console.error("Error fetching auths:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const registerUser = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const data: RegisterData = req.body;
    if (
      !data.username ||
      !data.password ||
      !data.entityType ||
      !data.entityData ||
      !data.createdBy
    ) {
      res.status(400).json({ error: "Missing required fields." });
    }

    const result = await AuthModel.registerUser(data);
    res.status(201).json(result);
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({ error: (error as Error).message });
  }
};

export const login = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const data: LoginData = req.body;
    if (
      !data.username ||
      !data.password 
    ) {
      res.status(400).json({ error: "Missing required fields." });
    }

    const result = await AuthModel.loginWithVerificationCode(data.username, data.password, res);
    res.status(201).json(result);
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: (error as Error).message });
  }
};

export const forgotPassword = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const data = req.body;
    if (
      !data.username 
    ) {
      res.status(400).json({ error: "Missing required fields." });
    }

    const result = await AuthModel.requestAuthPasswordReset(data.username);
    res.status(201).json(result);
  } catch (error) {
    console.error("Reset Password error:", error);
    res.status(500).json({ error: (error as Error).message });
  }
};

export const resetPassword = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const data: ResetData = req.body;
    if (
      !data.token ||
      !data.newPassword 
    ) {
      res.status(400).json({ error: "Missing required fields." });
    }

    const result = await AuthModel.resetAuthPassword(data.token, data.newPassword);
    res.status(201).json(result);
  } catch (error) {
    console.error("Reset Password error:", error);
    res.status(500).json({ error: (error as Error).message });
  }
};


export const changePassword = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const data: ChangePasswordData = req.body;
    if (
      !data.newPassword ||
      !data.authId ||
      !data.currentPassword ||
      !data.updatedBy
    ) {
      res.status(400).json({ error: "Missing required fields." });
    }

    const result = await AuthModel.changeAuthPassword(data.newPassword, data.authId, data.currentPassword, data.updatedBy);
    res.status(201).json(result);
  } catch (error) {
    console.error("Change Password error:", error);
    res.status(500).json({ error: (error as Error).message });
  }
};

export const logout = async (req: Request, res: Response): Promise<void>  => {
  try {
    const { authId } = req.body;

    if (!authId) {
       res.status(400).json({ success: false, message: "authId is required." });
    }

    const result = await AuthModel.logoutAuth(authId);

     res.status(200).json(result);
  } catch (error) {
    console.error("Logout error:", error);
     res.status(500).json({
      success: false,
      message: (error as Error).message || "An error occurred during logout.",
    });
  }
};
