import { v4 as uuidv4 } from "uuid";
import mysqlPool from "../utils/db";
import { AuditTrail } from "../types/type";

/**
 * Creates a new audit record in the database.
 * @param data - audit data excluding auto-managed fields.
 * @returns Success message and the newly created audit's ID.
 */

export const createAudit = async (
  data: Omit<
    AuditTrail,
    "auditId" | "createdDate" | "updatedDate" | "deletedDate"
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    const auditId = uuidv4();

    const sql = `
      INSERT INTO \`AuditTrail\` (
        auditId, entityType, entityId, action, performedBy, performedAt,
        description, medium, isActive, createdBy, createdDate
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      auditId,
      data.entityType,
      data.entityId,
      data.action,
      data.performedBy,
      data.performedAt,
      data.description,
      data.medium,
      true,
      data.createdBy,
      new Date(),
    ];

    await connection.execute(sql, params);

    return { message: "Audit created successfully.", auditId };
  } catch (error) {
    throw new Error(`Error creating audit: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Fetches a single audit by ID.
 * @param id - audit ID
 * @returns audit data or throws if not found.
 */
export const getAuditById = async (id: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM `AuditTrail` WHERE auditId = ? AND (deletedDate IS NULL)",
      [id]
    );

    if (rows.length === 0) {
      throw new Error(`Audit with ID ${id} not found.`);
    }

    return rows[0];
  } catch (error) {
    throw new Error(`Error fetching audit: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Updates a audit's details.
 * Requires `updatedBy` field to be present.
 * @param id - Audit ID
 * @param data - Fields to update
 * @returns Success message
 */
export const updateAudit = async (
  id: string,
  data: Partial<
    Omit<AuditTrail, "auditId" | "createdDate" | "deletedDate" | "deletedBy">
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    if (!data.updatedBy) {
      throw new Error("Missing required field: updatedBy");
    }

    const sql = `
      UPDATE \`AuditTrail\`
      SET action = ?, description = ?, medium = ?,
      isActive = ?, updatedBy = ?, updatedDate = ?
      WHERE auditId = ? AND (deletedDate IS NULL)
    `;

    const params = [
      data.action ?? null,
      data.description ?? null,
      data.medium ?? null,
      data.isActive ?? true,
      data.updatedBy ?? null,
      new Date(),
      id,
    ];

    const [result]: any = await connection.execute(sql, params);

    if (result.affectedRows === 0) {
      throw new Error(`Audit with ID ${id} not found or not updated.`);
    }

    return { message: `Audit with ID ${id} updated successfully.` };
  } catch (error) {
    throw new Error(`Error updating audit: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Soft deletes a audit by marking deletedDate and deletedBy.
 * Also sets isActive to false.
 * @param id - audit ID
 * @param deletedBy - User ID performing the deletion
 * @returns Success message
 */
export const deleteAudit = async (id: string, deletedBy: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const sql = `
      UPDATE \`AuditTrail\`
      SET deletedBy = ?, deletedDate = ?, isActive = 0
      WHERE auditId = ? AND (deletedDate IS NULL)
    `;

    const params = [deletedBy, new Date(), id];

    const [result]: any = await connection.execute(sql, params);

    if (result.affectedRows === 0) {
      throw new Error(`Audit with ID ${id} not found or already deleted.`);
    }

    return { message: `Audit with ID ${id} deleted successfully.` };
  } catch (error) {
    throw new Error(`Error deleting audit: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Retrieves all active audits.
 * Filters out soft-deleted records.
 * @returns Array of audits
 */
export const getAudit = async () => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows] = await connection.execute(
      "SELECT * FROM `AuditTrail` WHERE isActive = 1 AND (deletedDate IS NULL)"
    );
    return rows;
  } catch (error) {
    throw new Error(`Error fetching audit: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};
