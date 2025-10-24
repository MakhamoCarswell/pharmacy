import { v4 as uuidv4 } from "uuid";
import mysqlPool from "../utils/db";
import { PractitionerContactInfo } from "../types/type";
import { logAuditTrail } from "../utils/logger.model";

/**
 * Creates a new contact info record for a practitioner.
 * @param data - Contact info data excluding auto-managed fields.
 * @returns Success message and the new contact ID.
 */
export const createPractitionerContactPoint = async (
  data: Omit<
    PractitionerContactInfo,
    "contactId" | "createdDate" | "updatedDate" | "deletedDate"
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    const contactId = uuidv4();

    const sql = `
      INSERT INTO \`PractitionerContactPoint\` (
        contactId, practitionerId, contactSystem, contactValue, contactUse,
        isActive, createdBy, createdDate
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      contactId,
      data.practitionerId,
      data.contactSystem,
      data.contactValue,
      data.contactUse,
      true,
      data.createdBy,
      new Date(),
    ];

    await connection.execute(sql, params);

    await logAuditTrail({
      entityType: "PractitionerContactPoint",
      entityId: contactId,
      action: "create",
      performedBy: data.createdBy,
      description: `Created contact point for practitioner ${data.practitionerId}`,
    });

    return {
      message: "Practitioner contact point created successfully",
      contactId,
      practitionerId: data.practitionerId,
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
export const getPractitionerContactPointById = async (contactId: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM `PractitionerContactPoint` WHERE contactId = ? AND (deletedDate IS NULL)",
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
 * Updates a practitioner's contact info.
 * @param contactId - The contact ID to update.
 * @param data - Fields to update.
 * @returns Success message.
 */
export const updatePractitionerContactPoint = async (
  contactId: string,
  data: Partial<
    Omit<
      PractitionerContactInfo,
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
      UPDATE \`PractitionerContactPoint\`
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
      entityType: "PractitionerContactPoint",
      entityId: contactId,
      action: "update",
      performedBy: data.updatedBy,
      description: `Updated contact info for ID ${contactId}`,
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
export const deletePractitionerContactPoint = async (
  contactId: string,
  deletedBy: string
) => {
  const connection = await mysqlPool.getConnection();
  try {
    const sql = `
      UPDATE \`PractitionerContactPoint\`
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
      entityType: "PractitionerContactPoint",
      entityId: contactId,
      action: "delete",
      performedBy: deletedBy,
      description: `Soft-deleted contact info with ID ${contactId}`,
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
 * Retrieves all active (non-deleted) contact info records for practitioners.
 * @returns Array of contact info entries.
 */
export const getAllPractitionerContactPoint = async () => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows] = await connection.execute(
      "SELECT * FROM `PractitionerContactPoint` WHERE isActive = 1 AND (deletedDate IS NULL)"
    );
    return rows;
  } catch (error) {
    throw new Error(`Error fetching contact info: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};
/**
 * Retrieves all contact info entries for a specific practitioner.
 * @param practitionerId - ID of the practitioner.
 * @returns Array of contact info records.
 */
export const getPractitionerContactPointsByPractitionerId = async (practitionerId: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows] = await connection.execute(
      "SELECT * FROM `PractitionerContactPoint` WHERE practitionerId = ? AND isActive = 1 AND (deletedDate IS NULL)",
      [practitionerId]
    );
    return rows;
  } catch (error) {
    throw new Error(`Error fetching contact info: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};