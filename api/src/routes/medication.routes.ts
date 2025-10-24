import { Router } from "express";
import {
  createMedication,
  getMedications,
  getMedicationById,
  deleteMedication,
  updateMedication,
} from "../controllers/medication.controller";

const medicationRouters = Router();

medicationRouters.post("/", createMedication);
medicationRouters.get("/", getMedications);
medicationRouters.get("/:id", getMedicationById);
medicationRouters.put("/:id", updateMedication);
medicationRouters.delete("/:id", deleteMedication);

export default medicationRouters;