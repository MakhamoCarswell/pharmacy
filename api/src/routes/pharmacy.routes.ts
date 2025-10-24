import { Router } from "express";
import {
  createPharmacy,
  getPharmacyById,
  updatePharmacy,
  deletePharmacy,
  getPharmacies,
  getPharmacyWithContactsById,
  createPharmacyWithContactsAndLocationController,
} from "../controllers/pharmacy.controller";

const pharmacyRouters = Router();

pharmacyRouters.post("/", createPharmacy);
pharmacyRouters.get("/:id", getPharmacyById);
pharmacyRouters.put("/:id", updatePharmacy);
pharmacyRouters.delete("/:id", deletePharmacy);
pharmacyRouters.get("/", getPharmacies);
pharmacyRouters.get("/:id/with-contacts", getPharmacyWithContactsById);
pharmacyRouters.post("/full", createPharmacyWithContactsAndLocationController);

export default pharmacyRouters;
