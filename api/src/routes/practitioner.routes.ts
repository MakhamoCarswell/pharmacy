import { Router } from "express";
import {
  createPractitioner,
  getPractitionerById,
  updatePractitioner,
  deletePractitioner,
  getPractitioners,
  getPractitionerWithContactsById,
  createPractitionerWithContactsController,
  getPractitionerByIdentifier,
} from "../controllers/practitioner.controller";

const practitionerRouters = Router();


practitionerRouters.post("/", createPractitioner);
practitionerRouters.get("/:id", getPractitionerById);
practitionerRouters.get("/id/:identifier", getPractitionerByIdentifier);
practitionerRouters.put("/:id", updatePractitioner);
practitionerRouters.delete("/:id", deletePractitioner);
practitionerRouters.get("/", getPractitioners);
practitionerRouters.get("/:id/with-contacts", getPractitionerWithContactsById);
practitionerRouters.post(
  "/with-contacts",
  createPractitionerWithContactsController
);

export default practitionerRouters;
