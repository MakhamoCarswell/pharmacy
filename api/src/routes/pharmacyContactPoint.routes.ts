import { Router } from "express";
import {
  createPharmacyContactPoint,
  getPharmacyContactPointById,
  updatePharmacyContactPoint,
  deletePharmacyContactPoint,
  getPharmacyContactPoints,
  getPharmacyContactPointsByPharmacyId
} from "../controllers/pharmacyContactPoint.controller";

const pharmacyContactPointRouters = Router();

pharmacyContactPointRouters.post("/", createPharmacyContactPoint);
pharmacyContactPointRouters.get("/:id", getPharmacyContactPointById);
pharmacyContactPointRouters.put("/:id", updatePharmacyContactPoint);
pharmacyContactPointRouters.delete("/:id", deletePharmacyContactPoint);
pharmacyContactPointRouters.get("/", getPharmacyContactPoints);
pharmacyContactPointRouters.get("/pharmacy/:pharmacyId", getPharmacyContactPointsByPharmacyId);


export default pharmacyContactPointRouters;
