import { Router } from "express";
import {
  createMedicationRequest,
  getAllMedicationRequests,
  getMedicationRequestById,
  getMedicationRequestsByPatient,
  getMedicationRequestsByRequester,
  deleteMedicationRequest,
  updateMedicationRequest,
  getMedicationRequestsByPharmacy
} from "../controllers/medicationRequest.controller";

const medicationRequestRouters = Router();

medicationRequestRouters.post("/", createMedicationRequest);
medicationRequestRouters.get("/:id", getMedicationRequestById);
medicationRequestRouters.get("/p/:id", getMedicationRequestsByPatient);
medicationRequestRouters.get("/r/:id", getMedicationRequestsByRequester);
medicationRequestRouters.get("/pharmacy/:id", getMedicationRequestsByRequester);
medicationRequestRouters.delete("/:id", deleteMedicationRequest);
medicationRequestRouters.put("/:id", updateMedicationRequest);
medicationRequestRouters.get("/", getAllMedicationRequests);

export default medicationRequestRouters;