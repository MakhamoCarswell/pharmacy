import { Router } from "express";
import {
  createPractitionerContactPoint,
  getPractitionerContactPointById,
  updatePractitionerContactPoint,
  deletePractitionerContactPoint,
  getPractitionerContactPoints,
  getPractitionerContactPointsByPractitionerId,
} from "../controllers/practitionerContactPoint.controller";

const practitionerContactPointRouters = Router();

practitionerContactPointRouters.post("/", createPractitionerContactPoint);
practitionerContactPointRouters.get("/:id", getPractitionerContactPointById);
practitionerContactPointRouters.put("/:id", updatePractitionerContactPoint);
practitionerContactPointRouters.delete("/:id", deletePractitionerContactPoint);
practitionerContactPointRouters.get("/", getPractitionerContactPoints);
practitionerContactPointRouters.get("/practitioner/:practitionerId", getPractitionerContactPointsByPractitionerId);

export default practitionerContactPointRouters;