import { Router } from "express";
import {
  createLocation,
  getLocationById,
  updateLocation,
  deleteLocation,
  getLocations,
  getLocationsByPharmacyId
} from "../controllers/pharmacyLocation.controller";

const locationsRouters = Router();

locationsRouters.post("/", createLocation);
locationsRouters.get("/:id", getLocationById);
locationsRouters.put("/:id", updateLocation);
locationsRouters.delete("/:id", deleteLocation);
locationsRouters.get("/", getLocations);
locationsRouters.get("/pharmacy/:pharmacyId", getLocationsByPharmacyId);

export default locationsRouters;
