import { Router } from "express";
import {
  createAudit,
  getAuditById,
  updateAudit,
  deleteAudit,
  getAudits,
} from "../controllers/auditTrail.controller";

const auditRouters = Router();

auditRouters.post("/", createAudit);
auditRouters.get("/:id", getAuditById);
auditRouters.put("/:id", updateAudit);
auditRouters.delete("/:id", deleteAudit);
auditRouters.get("/", getAudits);

export default auditRouters;
