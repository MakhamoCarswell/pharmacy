import { Router } from "express";
import {
  createPatient,
  getPatientById,
  updatePatient,
  deletePatient,
  getpatients,
  getPatientWithContactsById,
  createPatientWithContactsController,
} from "../controllers/patient.controller";

const patientRouters = Router();


patientRouters.post("/", createPatient);
patientRouters.get("/:id", getPatientById);
patientRouters.put("/:id", updatePatient);
patientRouters.delete("/:id", deletePatient);
patientRouters.get("/", getpatients);
patientRouters.get("/:id/with-contacts", getPatientWithContactsById);
patientRouters.post("/with-contacts", createPatientWithContactsController);

export default patientRouters;
