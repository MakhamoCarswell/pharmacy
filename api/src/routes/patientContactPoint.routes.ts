import { Router } from "express";
import {
  createPatientContactPoint,
  getPatientContactPointById,
  updatePatientContactPoint,
  deletePatientContactPoint,
  getPatientContactPoints,
  getPatientContactPointsByPatientId,
} from "../controllers/patientContactPoint.controller";

const patientContactPointRouters = Router();

patientContactPointRouters.post("/", createPatientContactPoint);
patientContactPointRouters.get("/:id", getPatientContactPointById);
patientContactPointRouters.put("/:id", updatePatientContactPoint);
patientContactPointRouters.delete("/:id", deletePatientContactPoint);
patientContactPointRouters.get("/", getPatientContactPoints);
patientContactPointRouters.get("/patient/:patientId", getPatientContactPointsByPatientId);

export default patientContactPointRouters;