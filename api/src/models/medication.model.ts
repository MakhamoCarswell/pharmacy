import { v4 as uuidv4 } from "uuid";
import mysqlPool from "../utils/db";
import { Medication } from "../types/type";
import { logAuditTrail } from "../utils/logger.model";

/**
 * Create a new Medication record in the database.
 * @param data - The medication data excluding auto-generated fields.
 * @returns An object containing a success message and the newly created medicationId.
 */
export const createMedication = async (
  data: Omit<
    Medication,
    "medicationId" | "createdDate" | "updatedDate" | "deletedDate"
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    const medicationId = uuidv4();
    const now = new Date();

    const sql = `
    INSERT INTO Medication (
        medicationId, code, status, manufacturer, form,
        ingredient, isActive, createdBy, createdDate
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      medicationId,
      data.code,
      data.status,
      data.manufacturer ?? null,
      data.form ?? null,
      data.ingredient ?? null,
      true,
      data.createdBy,
      now,
    ];

    await connection.execute(sql, params);

    await logAuditTrail({
      entityType: "Medication",
      entityId: medicationId,
      action: "create",
      performedBy: data.createdBy,
      description: `Created medication with code ${data.code}`,
    });

    return { message: "Medication created.", medicationId };
  } catch (error) {
    throw new Error(`Error creating medication: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Retrieve all active medication records from the database.
 * @returns An array of Medication records.
 */
export const getMedications = async () => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM Medication WHERE isActive = 1 AND deletedDate IS NULL"
    );

    return rows;
  } catch (error) {
    throw new Error(`Failed to fetch medications: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Retrieve a single medication record by its ID.
 * @param id - The medicationId of the medication.
 * @returns The corresponding Medication record.
 */
export const getMedicationById = async (id: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM Medication WHERE medicationId = ? AND deletedDate IS NULL",
      [id]
    );

    if (rows.length === 0) {
      throw new Error(`Medication with ID ${id} not found.`);
    }

    return rows[0];
  } finally {
    connection.release();
  }
};

/**
 * Update an existing medication record.
 * @param id - The medicationId of the record to be updated.
 * @param data - The fields to update (code, status, manufacturer, form, ingredient).
 * @returns A success message if the update was successful.
 */
export const updateMedication = async (
  id: string,
  data: Partial<
    Omit<
      Medication,
      "medicationId" | "createdDate" | "deletedDate" | "deletedBy"
    >
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    if (!data.updatedBy) {
      throw new Error("Missing required field: updatedBy");
    }

    const sql = `
      UPDATE Medication
      SET 
        code = ?, 
        status = ?, 
        manufacturer = ?, 
        form = ?, 
        ingredient = ?, 
        updatedBy = ?, 
        updatedDate = ?
      WHERE medicationId = ? AND deletedDate IS NULL
    `;

    const params = [
      data.code ?? null,
      data.status ?? null,
      data.manufacturer ?? null,
      data.form ?? null,
      data.ingredient ?? null,
      data.updatedBy,
      new Date(),
      id,
    ];

    const [result]: any = await connection.execute(sql, params);

    if (result.affectedRows === 0) {
      throw new Error(`No update performed for Medication ID ${id}.`);
    }

    await logAuditTrail({
      entityType: "Medication",
      entityId: id,
      action: "update",
      performedBy: data.updatedBy,
      description: `Updated medication with ID ${id}`,
    });

    return { message: "Medication updated." };
  } finally {
    connection.release();
  }
};

/**
 * Soft-delete a medication record.
 * Marks the record as inactive and sets the deleted metadata.
 * @param id - The medicationId of the record to be deleted.
 * @param deletedBy - The user ID of the person deleting the record.
 * @returns A success message if deletion was successful.
 */
export const deleteMedication = async (id: string, deletedBy: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const sql = `
      UPDATE Medication
      SET isActive = 0, deletedBy = ?, deletedDate = ?
      WHERE medicationId = ? AND deletedDate IS NULL
    `;
    const [result]: any = await connection.execute(sql, [
      deletedBy,
      new Date(),
      id,
    ]);

    if (result.affectedRows === 0) {
      throw new Error(`Medication with ID ${id} not found or already deleted.`);
    }

    await logAuditTrail({
      entityType: "Medication",
      entityId: id,
      action: "delete",
      performedBy: deletedBy,
      description: `Deleted medication with ID ${id}`,
    });

    return { message: "Medication deleted." };
  } finally {
    connection.release();
  }
};
