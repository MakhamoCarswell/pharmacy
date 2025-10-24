import { Router } from "express";
import {
  createMedicationDispense,
  getMedicationDispense,
  getMedicationDispenseById,
  deleteMedicationDispense,
  updateMedicationDispense,
  getMedicationRequestsByPatient,
  getMedicationDispenseByPrescription
} from "../controllers/medicationDispense.controller";

const medicationDispenseRouters = Router();

medicationDispenseRouters.post("/", createMedicationDispense);
medicationDispenseRouters.get("/:id", getMedicationDispenseById);
medicationDispenseRouters.put("/:id", updateMedicationDispense);
medicationDispenseRouters.delete("/:id", deleteMedicationDispense);
medicationDispenseRouters.get("/", getMedicationDispense);
medicationDispenseRouters.get("/p/:id", getMedicationRequestsByPatient);
medicationDispenseRouters.get("/prescription/:id", getMedicationDispenseByPrescription);

export default medicationDispenseRouters;