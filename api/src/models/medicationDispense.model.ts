import { v4 as uuidv4 } from "uuid";
import mysqlPool from "../utils/db";
import { MedicationDispense } from "../types/type";
import { logAuditTrail } from "../utils/logger.model";

/**
 * Create a new MedicationDispense record in the database.
 * @param data - The medication dispense data excluding auto-generated fields.
 * @returns An object containing a success message and the newly created dispenseId.
 */
export const createMedicationDispense = async (
  data: Omit<
    MedicationDispense,
    "dispenseId" | "createdDate" | "updatedDate" | "deletedDate"
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    const dispenseId = uuidv4();
    const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

    const sql = `
    INSERT INTO MedicationDispense (
        dispenseId, identifier, status, patientId, medicationId, performerId,
        quantity, authorizingPrescriptionId, whenPrepared, isActive, createdBy, createdDate
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      dispenseId,
      data.identifier,
      data.status,
      data.patientId,
      data.medicationId,
      data.performerId,
      data.quantity,
      data.authorizingPrescriptionId,
      new Date(data.whenPrepared).toISOString().slice(0, 19).replace('T', ' '),
      true,
      data.createdBy,
      now,
    ];

    await connection.execute(sql, params);

    await logAuditTrail({
      entityType: "MedicationDispense",
      entityId: dispenseId,
      action: "create",
      performedBy: data.createdBy,
      description: `Created medication dispense record for patient ${data.patientId}`,
    });

    return { message: "Medication Dispense created.", dispenseId };
  } catch (error) {
    throw new Error(
      `Error creating medication dispense: ${(error as Error).message}`
    );
  } finally {
    connection.release();
  }
};

/**
 * Retrieve all medication dispense records for a specific prescription.
 * @param prescriptionId - The authorizing prescription's unique ID.
 * @returns An array of MedicationDispense records linked to the prescription.
 */
export const getMedicationDispenseByPrescription = async (prescriptionId: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows] = await connection.execute(
      "SELECT * FROM MedicationDispense WHERE authorizingPrescriptionId = ? AND isActive = 1 AND deletedDate IS NULL",
      [prescriptionId]
    );

    return rows;
  } finally {
    connection.release();
  }
};

/**
 * Retrieve all active medication dispense records from the database.
 * @returns An array of MedicationDispense records.
 */
export const getMedicationDispense = async () => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM MedicationDispense WHERE isActive = 1 AND deletedDate IS NULL"
    );

    return rows;
  } catch (error) {
    throw new Error(
      `Failed to fetch medication dispense: ${(error as Error).message}`
    );
  } finally {
    connection.release();
  }
};

/**
 * Retrieve a single medication dispense record by its ID.
 * @param id - The dispenseId of the medication dispense.
 * @returns The corresponding MedicationDispense record.
 */
export const getMedicationDispenseById = async (id: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM MedicationDispense WHERE dispenseId = ? AND deletedDate IS NULL",
      [id]
    );

    if (rows.length === 0) {
      throw new Error(`Medication Dispense with ID ${id} not found.`);
    }

    return rows[0];
  } finally {
    connection.release();
  }
};

/**
 * Retrieve all medication dispense records for a specific patient.
 * @param patientId - The patient's unique ID.
 * @returns An array of MedicationDispense records linked to the patient.
 */
export const getMedicationDispenseByPatient = async (patientId: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows] = await connection.execute(
      "SELECT * FROM MedicationDispense WHERE patientId = ? AND isActive = 1 AND deletedDate IS NULL",
      [patientId]
    );

    return rows;
  } finally {
    connection.release();
  }
};

/**
 * Update an existing medication dispense record.
 * @param id - The dispenseId of the record to be updated.
 * @param data - The fields to update (status, quantity, whenPrepared).
 * @returns A success message if the update was successful.
 */
export const updateMedicationDispense = async (
  id: string,
  data: Partial<
    Omit<
      MedicationDispense,
      "dispenseId" | "createdDate" | "deletedDate" | "deletedBy"
    >
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    if (!data.updatedBy) {
      throw new Error("Missing required field: updatedBy");
    }

    const sql = `
      UPDATE MedicationDispense
      SET status = ?, quantity = ?, whenPrepared = ?, updatedBy = ?, updatedDate = ?
      WHERE dispenseId = ? AND deletedDate IS NULL
    `;

    const params = [
      data.status ?? null,
      data.quantity ?? null,
      data.whenPrepared ? new Date(data.whenPrepared).toISOString().slice(0, 19).replace('T', ' ') : null,
      data.updatedBy,
      new Date().toISOString().slice(0, 19).replace('T', ' '),
      id,
    ];

    const [result]: any = await connection.execute(sql, params);

    if (result.affectedRows === 0) {
      throw new Error(`No update performed for MedicationRequest ID ${id}.`);
    }

    await logAuditTrail({
      entityType: "MedicationDispense",
      entityId: id,
      action: "update",
      performedBy: data.updatedBy,
      description: `Updated medication dispense record`,
    });

    return { message: "Medication Request updated." };
  } finally {
    connection.release();
  }
};

/**
 * Soft-delete a medication dispense record.
 * Marks the record as inactive and sets the deleted metadata.
 * @param id - The dispenseId of the record to be deleted.
 * @param deletedBy - The user ID of the person deleting the record.
 * @returns A success message if deletion was successful.
 */
export const deleteMedicationRequest = async (
  id: string,
  deletedBy: string
) => {
  const connection = await mysqlPool.getConnection();
  try {
    const sql = `
      UPDATE MedicationDispense
      SET isActive = 0, deletedBy = ?, deletedDate = ?
      WHERE dispenseId = ? AND deletedDate IS NULL
    `;
    const [result]: any = await connection.execute(sql, [
      deletedBy,
      new Date().toISOString().slice(0, 19).replace('T', ' '),
      id,
    ]);

    if (result.affectedRows === 0) {
      throw new Error(
        `MedicationDispense with ID ${id} not found or already deleted.`
      );
    }

    await logAuditTrail({
      entityType: "MedicationDispense",
      entityId: id,
      action: "delete",
      performedBy: deletedBy,
      description: `Soft deleted medication dispense record`,
    });

    return { message: "Medication Request deleted." };
  } finally {
    connection.release();
  }
};