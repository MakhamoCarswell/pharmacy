import { v4 as uuidv4 } from "uuid";
import mysqlPool from "../utils/db";
import { Admin } from "../types/type";
import { logAuditTrail } from "../utils/logger.model";

/**
 * Create a new Admin record in the database.
 * @param data - The admin data excluding auto-generated fields.
 * @returns An object containing a success message and the newly created adminId.
 */
export const createAdmin = async (
  data: Omit<Admin, "adminId" | "createdDate" | "updatedDate" | "deletedDate">
) => {
  const connection = await mysqlPool.getConnection();
  try {
    const adminId = uuidv4();
    const now = new Date();

    const sql = `
    INSERT INTO Admin (
        adminId, name, role, isActive, createdBy, createdDate
    ) VALUES (?, ?, ?, ?, ?, ?)
    `;

    const params = [adminId, data.name, data.role, true, data.createdBy, now];

    await connection.execute(sql, params);
    await logAuditTrail({
      entityType: "Admin",
      entityId: adminId,
      action: "create",
      performedBy: data.createdBy,
      description: `Admin created with name: ${data.name} and role: ${data.role}`,
    });
    return { message: "Admin created.", adminId };
  } catch (error) {
    throw new Error(`Error creating admin: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Retrieve all active admin records from the database.
 * @returns An array of Admin records.
 */
export const getAdmins = async () => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM Admin WHERE isActive = 1 AND deletedDate IS NULL"
    );

    return rows;
  } catch (error) {
    throw new Error(`Failed to fetch admins: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Retrieve a single admin record by its ID.
 * @param id - The adminId of the admin.
 * @returns The corresponding Admin record.
 */
export const getAdminById = async (id: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM Admin WHERE adminId = ? AND deletedDate IS NULL",
      [id]
    );

    if (rows.length === 0) {
      throw new Error(`Admin with ID ${id} not found.`);
    }

    return rows[0];
  } finally {
    connection.release();
  }
};

/**
 * Update an existing admin record.
 * @param id - The adminId of the record to be updated.
 * @param data - The fields to update (name, role).
 * @returns A success message if the update was successful.
 */
export const updateAdmin = async (
  id: string,
  data: Partial<
    Omit<Admin, "adminId" | "createdDate" | "deletedDate" | "deletedBy">
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    if (!data.updatedBy) {
      throw new Error("Missing required field: updatedBy");
    }

    const sql = `
      UPDATE Admin
      SET name = ?, role = ?, updatedBy = ?, updatedDate = ?
      WHERE adminId = ? AND deletedDate IS NULL
    `;

    const params = [
      data.name ?? null,
      data.role ?? null,
      data.updatedBy,
      new Date(),
      id,
    ];

    const [result]: any = await connection.execute(sql, params);

    if (result.affectedRows === 0) {
      throw new Error(`No update performed for Admin ID ${id}.`);
    }

    await logAuditTrail({
      entityType: "Admin",
      entityId: id,
      action: "update",
      performedBy: data.updatedBy!,
      description: `Admin updated with fields: ${JSON.stringify({
        name: data.name,
        role: data.role,
      })}`,
    });

    return { message: "Admin updated." };
  } finally {
    connection.release();
  }
};

/**
 * Soft-delete an admin record.
 * Marks the record as inactive and sets the deleted metadata.
 * @param id - The adminId of the record to be deleted.
 * @param deletedBy - The user ID of the person deleting the record.
 * @returns A success message if deletion was successful.
 */
export const deleteAdmin = async (id: string, deletedBy: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const sql = `
      UPDATE Admin
      SET isActive = 0, deletedBy = ?, deletedDate = ?
      WHERE adminId = ? AND deletedDate IS NULL
    `;
    const [result]: any = await connection.execute(sql, [
      deletedBy,
      new Date(),
      id,
    ]);

    if (result.affectedRows === 0) {
      throw new Error(`Admin with ID ${id} not found or already deleted.`);
    }

    await logAuditTrail({
      entityType: "Admin",
      entityId: id,
      action: "delete",
      performedBy: deletedBy,
      description: `Admin soft-deleted.`,
    });

    return { message: "Admin deleted." };
  } finally {
    connection.release();
  }
};
