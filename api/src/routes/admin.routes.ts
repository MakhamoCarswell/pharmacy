import { Router } from "express";
import {
  createAdmin,
  getAdmins,
  getAdminById,
  deleteAdmin,
  updateAdmin,
} from "../controllers/admin.controller";

const adminRouters = Router();

adminRouters.post("/", createAdmin);
adminRouters.get("/", getAdmins);
adminRouters.get("/:id", getAdminById);
adminRouters.put("/:id", updateAdmin);
adminRouters.delete("/:id", deleteAdmin);

export default adminRouters;