import { Router } from "express";
import {
  createStock,
  getStockById,
  updateStock,
  deleteStock,
  getStocks,
  getStocksByMedicationId,
} from "../controllers/stock.controller";

const stockRouters = Router();

stockRouters.post("/", createStock);
stockRouters.get("/:id", getStockById);
stockRouters.put("/:id", updateStock);
stockRouters.delete("/:id", deleteStock);
stockRouters.get("/medication/:medicationId", getStocksByMedicationId);
stockRouters.get("/", getStocks);

export default stockRouters;
