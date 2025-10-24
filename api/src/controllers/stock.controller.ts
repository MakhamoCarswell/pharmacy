import { Request, Response } from "express";
import * as StockModel from "../models/stock.model";

export const createStock = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const {
      pharmacyId,
      medicationId,
      status,
      quantity,
      batchNumber,
      expiryDate,
    } = req.body;

    if (
      !pharmacyId ||
      !medicationId ||
      !status ||
      !quantity ||
      !batchNumber ||
      !expiryDate
    ) {
      res.status(400).json({ message: "All fields are required" });
      return;
    }

    const result = await StockModel.createStock({
      pharmacyId,
      medicationId,
      status,
      quantity,
      batchNumber,
      expiryDate,
      isActive: true,
      createdBy: "Admin",
    });

    res.status(201).json({
      message: result.message,
      practitionerId: result.stockId,
    });
  } catch (error) {
    console.error("Error creating stock:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getStockById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const stock = await StockModel.getStockById(id);

    if (!stock) {
      res.status(404).json({ message: "stock not found" });
      return;
    }

    res.status(200).json(stock);
  } catch (error) {
    console.error("Error fetching stock:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};

export const updateStock = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const {
      status,
      quantity,
      batchNumber,
      expiryDate,
      isActive,
      updatedBy,
      updatedDate,
    } = req.body;

    const result = await StockModel.updateStock(id, {
      status,
      quantity,
      batchNumber,
      expiryDate,
      isActive,
      updatedBy,
      updatedDate,
    });

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error updating stock:", error);
    if (
      (error as Error).message.includes("not found") ||
      (error as Error).message.includes("not updated")
    ) {
      res.status(404).json({ message: (error as Error).message });
      return;
    }
    res.status(500).json({ message: (error as Error).message });
  }
};

export const deleteStock = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { deletedBy } = req.body;

    if (!deletedBy) {
      res.status(400).json({ message: "deletedBy is required" });
      return;
    }

    const result = await StockModel.deleteStock(id, deletedBy);

    res.status(200).json({ message: result.message });
  } catch (error) {
    console.error("Error deleting stock:", error);
    if (
      (error as Error).message.includes("not found") ||
      (error as Error).message.includes("already deleted")
    ) {
      res.status(404).json({ message: (error as Error).message });
      return;
    }
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getStocks = async (req: Request, res: Response): Promise<void> => {
  try {
    const practitioners = await StockModel.getStock();
    res.status(200).json(practitioners);
  } catch (error) {
    console.error("Error fetching stocks:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};
export const getStocksByMedicationId = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { medicationId } = req.params;
    const stocks = await StockModel.getStocksByMedicationId(medicationId);

    res.status(200).json(stocks);
  } catch (error) {
    console.error("Error fetching stocks by medication:", error);
    res.status(500).json({ message: (error as Error).message });
  }
};