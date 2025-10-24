import { v4 as uuidv4 } from "uuid";
import mysqlPool from "../utils/db";
import { PatientContactInfo } from "../types/type";
import { logAuditTrail } from "../utils/logger.model";

/**
 * Creates a new contact info record for a practitioner.
 * @param data - Contact info data excluding auto-managed fields.
 * @returns Success message and the new contact ID.
 */
export const createPatientContactPoint = async (
  data: Omit<
    PatientContactInfo,
    "contactId" | "createdDate" | "updatedDate" | "deletedDate"
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    const contactId = uuidv4();

    const sql = `
      INSERT INTO \`PatientContactPoint\` (
        contactId, patientId, contactSystem, contactValue, contactUse,
        isActive, createdBy, createdDate
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      contactId,
      data.patientId,
      data.contactSystem,
      data.contactValue,
      data.contactUse,
      true,
      data.createdBy,
      new Date(),
    ];

    await connection.execute(sql, params);

    await logAuditTrail({
      entityType: "PatientContactPoint",
      entityId: contactId,
      action: "create",
      performedBy: data.createdBy,
      description: `Created contact info for patientId: ${data.patientId}`,
    });

    return {
      message: "Patient contact point created successfully",
      contactId,
      patientId: data.patientId,
    };
  } catch (error) {
    throw new Error(
      `Error creating contact point: ${(error as Error).message}`
    );
  } finally {
    connection.release();
  }
};

/**
 * Retrieves a contact info entry by contact ID.
 * @param contactId - ID of the contact record.
 * @returns The contact info record or throws if not found.
 */
export const getPatientContactPointById = async (contactId: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM `PatientContactPoint` WHERE contactId = ? AND (deletedDate IS NULL)",
      [contactId]
    );

    if (rows.length === 0) {
      throw new Error(`Contact info with ID ${contactId} not found.`);
    }

    return rows[0];
  } catch (error) {
    throw new Error(`Error fetching contact info: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Updates a patient's contact info.
 * @param contactId - The contact ID to update.
 * @param data - Fields to update.
 * @returns Success message.
 */
export const updatePatientContactPoint = async (
  contactId: string,
  data: Partial<
    Omit<
      PatientContactInfo,
      "contactId" | "createdDate" | "deletedDate" | "deletedBy"
    >
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    if (!data.updatedBy) {
      throw new Error("Missing required field: updatedBy");
    }

    const sql = `
      UPDATE \`PatientContactPoint\`
      SET contactSystem = ?, contactValue = ?, contactUse = ?, isActive = ?, updatedBy = ?, updatedDate = ?
      WHERE contactId = ? AND (deletedDate IS NULL)
    `;

    const params = [
      data.contactSystem ?? null,
      data.contactValue ?? null,
      data.contactUse ?? null,
      data.isActive ?? true,
      data.updatedBy,
      new Date(),
      contactId,
    ];

    const [result]: any = await connection.execute(sql, params);

    if (result.affectedRows === 0) {
      throw new Error(
        `Contact info with ID ${contactId} not found or not updated.`
      );
    }

    await logAuditTrail({
      entityType: "PatientContactPoint",
      entityId: contactId,
      action: "update",
      performedBy: data.updatedBy,
      description: `Updated contact info fields for contactId: ${contactId}`,
    });

    return {
      message: `Contact info with ID ${contactId} updated successfully.`,
    };
  } catch (error) {
    throw new Error(`Error updating contact info: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Soft-deletes a contact info record by setting deletedDate and deletedBy.
 * Also sets isActive to false.
 * @param contactId - Contact ID.
 * @param deletedBy - ID of the user performing deletion.
 * @returns Success message.
 */
export const deletePatientContactPoint = async (
  contactId: string,
  deletedBy: string
) => {
  const connection = await mysqlPool.getConnection();
  try {
    const sql = `
      UPDATE \`PatientContactPoint\`
      SET deletedBy = ?, deletedDate = ?, isActive = 0
      WHERE contactId = ? AND (deletedDate IS NULL)
    `;

    const params = [deletedBy, new Date(), contactId];

    const [result]: any = await connection.execute(sql, params);

    if (result.affectedRows === 0) {
      throw new Error(
        `Contact info with ID ${contactId} not found or already deleted.`
      );
    }

    await logAuditTrail({
      entityType: "PatientContactPoint",
      entityId: contactId,
      action: "delete",
      performedBy: deletedBy,
      description: `Soft-deleted contact info for contactId: ${contactId}`,
    });

    return {
      message: `Contact info with ID ${contactId} deleted successfully.`,
    };
  } catch (error) {
    throw new Error(`Error deleting contact info: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Retrieves all active (non-deleted) contact info records for patients.
 * @returns Array of contact info entries.
 */
export const getAllPatientContactPoint = async () => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows] = await connection.execute(
      "SELECT * FROM `PatientContactPoint` WHERE isActive = 1 AND (deletedDate IS NULL)"
    );
    return rows;
  } catch (error) {
    throw new Error(`Error fetching contact info: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};
/**
 * Retrieves all contact info entries for a specific patient.
 * @param patientId - ID of the patient.
 * @returns Array of contact info records.
 */
export const getPatientContactPointsByPatientId = async (patientId: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows] = await connection.execute(
      "SELECT * FROM `PatientContactPoint` WHERE patientId = ? AND isActive = 1 AND (deletedDate IS NULL)",
      [patientId]
    );
    return rows;
  } catch (error) {
    throw new Error(`Error fetching contact info: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};