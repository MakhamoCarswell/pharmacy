import { v4 as uuidv4 } from "uuid";
import mysqlPool from "../utils/db";
import { PharmacyContactInfo } from "../types/type";
import { logAuditTrail } from "../utils/logger.model";

/**
 * Retrieves all contact info records for a specific pharmacy.
 * @param pharmacyId - ID of the pharmacy.
 * @returns Array of contact info records for the pharmacy.
 */
export const getPharmacyContactPointsByPharmacyId = async (pharmacyId: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows] = await connection.execute(
      "SELECT * FROM `PharmacyContactPoint` WHERE pharmacyId = ? AND isActive = 1 AND (deletedDate IS NULL)",
      [pharmacyId]
    );
    return rows;
  } catch (error) {
    throw new Error(`Error fetching contact info: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Creates a new contact info record for a pharmacy.
 * @param data - Contact info data excluding auto-managed fields.
 * @returns Success message and the new contact ID.
 */
export const createPharmacyContactPoint = async (
  data: Omit<
    PharmacyContactInfo,
    "contactId" | "createdDate" | "updatedDate" | "deletedDate"
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    const contactId = uuidv4();

    const sql = `
      INSERT INTO \`PharmacyContactPoint\` (
        contactId, pharmacyId, contactSystem, contactValue, contactUse,
        isActive, createdBy, createdDate
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      contactId,
      data.pharmacyId,
      data.contactSystem,
      data.contactValue,
      data.contactUse,
      true,
      data.createdBy,
      new Date(),
    ];

    await connection.execute(sql, params);

    await logAuditTrail({
      entityType: "PharmacyContactPoint",
      entityId: contactId,
      action: "create",
      performedBy: data.createdBy,
      description: `Created contact point for pharmacyId: ${data.pharmacyId}`,
    });

    return {
      message: "Pharmacy contact point created successfully",
      contactId,
      pharmacyId: data.pharmacyId,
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
export const getPharmacyContactPointById = async (contactId: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM `PharmacyContactPoint` WHERE contactId = ? AND (deletedDate IS NULL)",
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
 * Updates a pharmacy t's contact info.
 * @param contactId - The contact ID to update.
 * @param data - Fields to update.
 * @returns Success message.
 */
export const updatePharmacyContactPoint = async (
  contactId: string,
  data: Partial<
    Omit<
      PharmacyContactInfo,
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
      UPDATE \`PharmacyContactPoint\`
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
      entityType: "PharmacyContactPoint",
      entityId: contactId,
      action: "update",
      performedBy: data.updatedBy,
      description: `Updated contact point fields for contactId: ${contactId}`,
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
export const deletePharmacyContactPoint = async (
  contactId: string,
  deletedBy: string
) => {
  const connection = await mysqlPool.getConnection();
  try {
    const sql = `
      UPDATE \`PharmacyContactPoint\`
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
      entityType: "PharmacyContactPoint",
      entityId: contactId,
      action: "delete",
      performedBy: deletedBy,
      description: `Soft-deleted contact point with contactId: ${contactId}`,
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
 * Retrieves all active (non-deleted) contact info records for pharmacies.
 * @returns Array of contact info entries.
 */
export const getAllPharmacyContactPoint = async () => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows] = await connection.execute(
      "SELECT * FROM `PharmacyContactPoint` WHERE isActive = 1 AND (deletedDate IS NULL)"
    );
    return rows;
  } catch (error) {
    throw new Error(`Error fetching contact info: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};
