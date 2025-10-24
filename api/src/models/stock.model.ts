import { v4 as uuidv4 } from "uuid";
import mysqlPool from "../utils/db";
import { Stock } from "../types/type";
import { logAuditTrail } from "../utils/logger.model";

/**
 * Creates a new stock record in the database.
 * @param data - stock data excluding auto-managed fields.
 * @returns Success message and the newly created stock's ID.
 */

export const createStock = async (
  data: Omit<Stock, "stockId" | "createdDate" | "updatedDate" | "deletedDate">
) => {
  const connection = await mysqlPool.getConnection();
  try {
    const stockId = uuidv4();

    const sql = `
      INSERT INTO \`Stock\` (
        stockId, pharmacyId, medicationId, status, quantity,
        batchNumber, expiryDate, isActive, createdBy, createdDate
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      stockId,
      data.pharmacyId,
      data.medicationId,
      data.status,
      data.quantity,
      data.batchNumber,
      data.expiryDate,
      true,
      data.createdBy,
      new Date(),
    ];

    await connection.execute(sql, params);

    await logAuditTrail({
      entityType: "Stock",
      entityId: stockId,
      action: "create",
      performedBy: data.createdBy,
      description: `Created stock for medication ${data.medicationId} at pharmacy ${data.pharmacyId}`,
    });

    return { message: "Stock created successfully.", stockId };
  } catch (error) {
    throw new Error(`Error creating stock: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Fetches a single stock by ID.
 * @param id - stock ID
 * @returns stock data or throws if not found.
 */
export const getStockById = async (id: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM `Stock` WHERE stockId = ? AND (deletedDate IS NULL)",
      [id]
    );

    if (rows.length === 0) {
      throw new Error(`Stock with ID ${id} not found.`);
    }

    return rows[0];
  } catch (error) {
    throw new Error(`Error fetching stock: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};
/**
 * Fetches stocks by medication ID.
 * @param medicationId - medication ID
 * @returns array of stock data or empty array if none found
 */
export const getStocksByMedicationId = async (medicationId: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows] = await connection.execute(
      "SELECT * FROM `Stock` WHERE medicationId = ? AND isActive = 1 AND (deletedDate IS NULL)",
      [medicationId]
    );
    return rows;
  } catch (error) {
    throw new Error(`Error fetching stocks by medication: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};
/**
 * Updates a stock's details.
 * Requires `updatedBy` field to be present.
 * @param id - Stock ID
 * @param data - Fields to update
 * @returns Success message
 */
export const updateStock = async (
  id: string,
  data: Partial<
    Omit<Stock, "stockId" | "createdDate" | "deletedDate" | "deletedBy">
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    if (!data.updatedBy) {
      throw new Error("Missing required field: updatedBy");
    }

    const sql = `
      UPDATE \`Stock\`
      SET status = ?, quantity = ?, batchNumber = ?, expiryDate = ?,
      isActive = ?, updatedBy = ?, updatedDate = ?
      WHERE stockId = ? AND (deletedDate IS NULL)
    `;

    const params = [
      data.status ?? null,
      data.quantity ?? null,
      data.batchNumber ?? null,
      data.expiryDate ?? null,
      data.isActive ?? true,
      data.updatedBy ?? null,
      new Date(),
      id,
    ];

    const [result]: any = await connection.execute(sql, params);

    if (result.affectedRows === 0) {
      throw new Error(`Stock with ID ${id} not found or not updated.`);
    }

    await logAuditTrail({
      entityType: "Stock",
      entityId: id,
      action: "update",
      performedBy: data.updatedBy,
      description: `Updated stock ${id} with fields: ${Object.keys(data).join(", ")}`,
    });

    return { message: `Stock with ID ${id} updated successfully.` };
  } catch (error) {
    throw new Error(`Error updating stock: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Soft deletes a practitioner by marking deletedDate and deletedBy.
 * Also sets isActive to false.
 * @param id - Practitioner ID
 * @param deletedBy - User ID performing the deletion
 * @returns Success message
 */
export const deleteStock = async (id: string, deletedBy: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const sql = `
      UPDATE \`Stock\`
      SET deletedBy = ?, deletedDate = ?, isActive = 0
      WHERE stockId = ? AND (deletedDate IS NULL)
    `;

    const params = [deletedBy, new Date(), id];

    const [result]: any = await connection.execute(sql, params);

    if (result.affectedRows === 0) {
      throw new Error(
        `Stock with ID ${id} not found or already deleted.`
      );
    }

    await logAuditTrail({
      entityType: "Stock",
      entityId: id,
      action: "delete",
      performedBy: deletedBy,
      description: `Soft deleted stock record ${id}`,
    });

    return { message: `Stock with ID ${id} deleted successfully.` };
  } catch (error) {
    throw new Error(`Error deleting stock: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Retrieves all active stocks.
 * Filters out soft-deleted records.
 * @returns Array of stocks
 */
export const getStock = async () => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows] = await connection.execute(
      "SELECT * FROM `Stock` WHERE isActive = 1 AND (deletedDate IS NULL)"
    );
    return rows;
  } catch (error) {
    throw new Error(
      `Error fetching stock: ${(error as Error).message}`
    );
  } finally {
    connection.release();
  }
};

