import { v4 as uuidv4 } from "uuid";
import mysqlPool from "../utils/db";
import { MedicationRequest } from "../types/type";
import { logAuditTrail } from "../utils/logger.model";

/**
 * Create a new MedicationRequest (prescription).
 * This is typically done by a prescriber (e.g., doctor).
 *
 * @param data - All fields for the request except auto-generated fields
 * @returns Confirmation message and generated requestId
 */
export const createMedicationRequest = async (
  data: Omit<
    MedicationRequest,
    "requestId" | "createdDate" | "updatedDate" | "deletedDate"
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    const requestId = uuidv4();
    const now = new Date();

    const sql = `
    INSERT INTO MedicationRequest (
        requestId, identifier, patientId, requesterId, pharmacyId, authoredOn, dosageInstruction,
        dispenseRequestQuantity, status, intent, isActive, createdBy, createdDate
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      requestId,
      data.identifier,
      data.patientId,
      data.requesterId,
      data.pharmacyId,
      data.authoredOn,
      data.dosageInstruction,
      data.dispenseRequestQuantity,
      data.status,
      data.intent,
      true,
      data.createdBy,
      now,
    ];

    await connection.execute(sql, params);

    await logAuditTrail({
      entityType: "MedicationRequest",
      entityId: requestId,
      action: "create",
      performedBy: data.createdBy,
      description: `Created MedicationRequest with identifier ${data.identifier}`,
    });

    return { message: "Medication Request created.", requestId };
  } catch (error) {
    throw new Error(
      `Error creating medication request: ${(error as Error).message}`
    );
  } finally {
    connection.release();
  }
};

/**
 * Get all active, non-deleted medication requests (prescriptions).
 * Used typically by admins or doctors to view history of prescriptions.
 */
export const getMedicationRequests = async () => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM MedicationRequest WHERE isActive = 1 AND deletedDate IS NULL"
    );

    return rows;
  } catch (error) {
    throw new Error(
      `Failed to fetch medication requests: ${(error as Error).message}`
    );
  } finally {
    connection.release();
  }
};

/**
 * Fetch a specific medication request by its unique ID.
 *
 * @param id - requestId of the medication request
 * @returns Single medication request or error if not found
 */
export const getMedicationRequestById = async (id: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM MedicationRequest WHERE requestId = ? AND deletedDate IS NULL",
      [id]
    );

    if (rows.length === 0) {
      throw new Error(`MedicationRequest with ID ${id} not found.`);
    }

    return rows[0];
  } finally {
    connection.release();
  }
};

/**
 * Fetch all active medication requests for a specific patient.
 *
 * @param patientId - The patient's unique ID
 * @returns List of matching requests for the patient
 */
export const getMedicationRequestsByPatient = async (patientId: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows] = await connection.execute(
      "SELECT * FROM MedicationRequest WHERE patientId = ? AND isActive = 1 AND deletedDate IS NULL",
      [patientId]
    );

    return rows;
  } finally {
    connection.release();
  }
};

/**
 * Update a medication request.
 *
 * @param id - ID of the medication request to update
 * @param data - Partial update data
 * @returns Success message or throws if update fails
 */
export const updateMedicationRequest = async (
  id: string,
  data: Partial<
    Omit<
      MedicationRequest,
      "requestId" | "createdDate" | "deletedDate" | "deletedBy"
    >
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    if (!data.updatedBy) {
      throw new Error("Missing required field: updatedBy");
    }

    const sql = `
      UPDATE MedicationRequest
      SET dosageInstruction = ?, status = ?, intent = ?, isActive = ?, 
          updatedBy = ?, updatedDate = ?, dispenseRequestQuantity = ?, pharmacyId = ?
      WHERE requestId = ? AND deletedDate IS NULL
    `;

    const params = [
      data.dosageInstruction ?? null,
      data.status ?? null,
      data.intent ?? null,
      data.isActive ?? true,
      data.updatedBy,
      new Date(),
      data.dispenseRequestQuantity ?? null,
      data.pharmacyId ?? null,
      id,
    ];

    const [result]: any = await connection.execute(sql, params);

    if (result.affectedRows === 0) {
      throw new Error(`No update performed for MedicationRequest ID ${id}.`);
    }

    await logAuditTrail({
      entityType: "MedicationRequest",
      entityId: id,
      action: "update",
      performedBy: data.updatedBy,
      description: `Updated MedicationRequest: ${JSON.stringify(data)}`,
    });

    return { message: "Medication Request updated." };
  } finally {
    connection.release();
  }
};

/**
 * Fetch all active medication requests for a specific requester.
 *
 * @param requesterId - The requester's unique ID
 * @returns List of matching requests for the requester
 */
export const getMedicationRequestsByRequester = async (requesterId: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows] = await connection.execute(
      "SELECT * FROM MedicationRequest WHERE requesterId = ? AND isActive = 1 AND deletedDate IS NULL",
      [requesterId]
    );

    return rows;
  } finally {
    connection.release();
  }
};

/**
 * Fetch all active medication requests for a specific pharmacy.
 *
 * @param pharmacyId - The pharmacy's unique ID
 * @returns List of matching requests for the pharmacy
 */
export const getMedicationRequestsByPharmacy = async (pharmacyId: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows] = await connection.execute(
      "SELECT * FROM MedicationRequest WHERE pharmacyId = ? AND isActive = 1 AND deletedDate IS NULL",
      [pharmacyId]
    );

    return rows;
  } finally {
    connection.release();
  }
};

/**
 * Soft delete a medication request.
 *
 * This flags the record as inactive and sets deletedBy/deletedDate
 * for audit purposes. It does NOT remove the row from the DB.
 *
 * @param id - ID of the request to "delete"
 * @param deletedBy - ID of the user performing the deletion
 */
export const deleteMedicationRequest = async (
  id: string,
  deletedBy: string
) => {
  const connection = await mysqlPool.getConnection();
  try {
    const sql = `
      UPDATE MedicationRequest
      SET isActive = 0, deletedBy = ?, deletedDate = ?
      WHERE requestId = ? AND deletedDate IS NULL
    `;
    const [result]: any = await connection.execute(sql, [
      deletedBy,
      new Date(),
      id,
    ]);

    if (result.affectedRows === 0) {
      throw new Error(
        `MedicationRequest with ID ${id} not found or already deleted.`
      );
    }

    await logAuditTrail({
      entityType: "MedicationRequest",
      entityId: id,
      action: "delete",
      performedBy: deletedBy,
      description: `Soft deleted MedicationRequest with ID ${id}`,
    });

    return { message: "Medication Request deleted." };
  } finally {
    connection.release();
  }
};