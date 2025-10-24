import { v4 as uuidv4 } from "uuid";
import mysqlPool from "../utils/db";
import { Practitioner } from "../types/type";
import { logAuditTrail } from "../utils/logger.model";

/**
 * Creates a new practitioner record in the database.
 * @param data - Practitioner data excluding auto-managed fields.
 * @returns Success message and the newly created practitioner's ID.
 */
export const createPractitioner = async (
  data: Omit<
    Practitioner,
    "practitionerId" | "createdDate" | "updatedDate" | "deletedDate"
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    const practitionerId = uuidv4();

    const sql = `
      INSERT INTO \`Practitioner\` (
        practitionerId, picURL, identifier, name, role, isActive, createdBy, createdDate
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      practitionerId,
      data.picURL || null,
      data.identifier,
      data.name,
      data.role,
      true,
      data.createdBy,
      new Date(),
    ];

    await connection.execute(sql, params);

    await logAuditTrail({
      entityType: "Practitioner",
      entityId: practitionerId,
      action: "create",
      performedBy: data.createdBy,
      description: `Practitioner ${data.name} created.`,
    });

    return { message: "Practitioner created successfully.", practitionerId };
  } catch (error) {
    throw new Error(`Error creating practitioner: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Fetches a single practitioner by ID.
 * @param id - Practitioner ID
 * @returns Practitioner data or throws if not found.
 */
export const getPractitionerById = async (id: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM `Practitioner` WHERE practitionerId = ? AND (deletedDate IS NULL)",
      [id]
    );

    if (rows.length === 0) {
      throw new Error(`Practitioner with ID ${id} not found.`);
    }

    return rows[0];
  } catch (error) {
    throw new Error(`Error fetching practitioner: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Updates a practitioner's details.
 * Requires `updatedBy` field to be present.
 * @param id - Practitioner ID
 * @param data - Fields to update
 * @returns Success message
 */
export const updatePractitioner = async (
  id: string,
  data: Partial<
    Omit<
      Practitioner,
      "practitionerId" | "createdDate" | "deletedDate" | "deletedBy"
    >
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    if (!data.updatedBy) {
      throw new Error("Missing required field: updatedBy");
    }
    const validRoles = ["doctor", "pharmacist"];
    if (data.role && !validRoles.includes(data.role)) {
      throw new Error(`Invalid role: ${data.role}`);
    }

    const sql = `
      UPDATE \`Practitioner\`
      SET 
        name = ?, 
        role = ?, 
        isActive = ?, 
        picURL = ?,
        updatedBy = ?, 
        updatedDate = ?
      WHERE practitionerId = ? AND (deletedDate IS NULL)
    `;

    const params = [
      data.name ?? null,
      data.role ?? null,
      data.isActive ?? true,
      data.picURL ?? null,
      data.updatedBy ?? null,
      new Date(),
      id,
    ];

    const [result]: any = await connection.execute(sql, params);

    if (result.affectedRows === 0) {
      throw new Error(`Practitioner with ID ${id} not found or not updated.`);
    }

    await logAuditTrail({
      entityType: "Practitioner",
      entityId: id,
      action: "update",
      performedBy: data.updatedBy,
      description: `Practitioner ${id} updated.`,
    });

    return { message: `Practitioner with ID ${id} updated successfully.` };
  } catch (error) {
    throw new Error(`Error updating practitioner: ${(error as Error).message}`);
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
export const deletePractitioner = async (id: string, deletedBy: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const sql = `
      UPDATE \`Practitioner\`
      SET deletedBy = ?, deletedDate = ?, isActive = 0
      WHERE practitionerId = ? AND (deletedDate IS NULL)
    `;

    const params = [deletedBy, new Date(), id];

    const [result]: any = await connection.execute(sql, params);

    if (result.affectedRows === 0) {
      throw new Error(
        `Practitioner with ID ${id} not found or already deleted.`
      );
    }

    await logAuditTrail({
      entityType: "Practitioner",
      entityId: id,
      action: "delete",
      performedBy: deletedBy,
      description: `Practitioner ${id} soft deleted.`,
    });

    return { message: `Practitioner with ID ${id} deleted successfully.` };
  } catch (error) {
    throw new Error(`Error deleting practitioner: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Retrieves all active practitioners.
 * Filters out soft-deleted records.
 * @returns Array of practitioners
 */
export const getPractitioners = async () => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows] = await connection.execute(
      "SELECT * FROM `Practitioner` WHERE isActive = 1 AND (deletedDate IS NULL)"
    );
    return rows;
  } catch (error) {
    throw new Error(
      `Error fetching practitioners: ${(error as Error).message}`
    );
  } finally {
    connection.release();
  }
};

/**
 * Fetches a single practitioner along with their active contact points by practitionerId.
 * This is a database-level function and should be called from the controller layer.
 *
 * @param practitionerId - The ID of the practitioner to fetch.
 * @returns A practitioner object with an array of contact points, or null if not found.
 */
export const getPractitionerWithContactsById = async (
  practitionerId: string
) => {
  const connection = await mysqlPool.getConnection();

  try {
    const [practitionerRows] = await connection.execute(
      `SELECT * FROM Practitioner WHERE practitionerId = ?`,
      [practitionerId]
    );

    if ((practitionerRows as any[]).length === 0) {
      return null;
    }

    const practitioner = (practitionerRows as any[])[0];

    const [contactRows] = await connection.execute(
      `SELECT * FROM PractitionerContactPoint WHERE practitionerId = ? AND isActive = 1`,
      [practitionerId]
    );

    return {
      ...practitioner,
      contactPoints: contactRows,
    };
  } finally {
    connection.release();
  }
};

// Function to create a practitioner and their associated contact points in a single transaction
export const createPractitionerWithContacts = async (data: {
  name: string;
  identifier: string;
  role: string;
  createdBy: string;
  picURL?: string;
  contactPoints: {
    contactSystem: string;
    contactValue: string;
    contactUse: string;
  }[];
}) => {
  const connection = await mysqlPool.getConnection();
  await connection.beginTransaction();

  try {
    const practitionerId = uuidv4();
    const now = new Date();

    await connection.execute(
      `INSERT INTO Practitioner (
        practitionerId, picURL, identifier, name, role, createdBy, createdDate
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        practitionerId,
        data.picURL || null,
        data.identifier,
        data.name,
        data.role,
        data.createdBy,
        now,
      ]
    );

    for (const contact of data.contactPoints) {
      await connection.execute(
        `INSERT INTO PractitionerContactPoint (
          contactId, practitionerId, contactSystem, contactValue, contactUse, isActive, createdBy, createdDate
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          uuidv4(),
          practitionerId,
          contact.contactSystem,
          contact.contactValue,
          contact.contactUse,
          true,
          data.createdBy,
          now,
        ]
      );
    }

    await connection.commit();

    await logAuditTrail({
      entityType: "Practitioner",
      entityId: practitionerId,
      action: "create",
      performedBy: data.createdBy,
      description: `Practitioner ${data.name} and ${data.contactPoints.length} contact point(s) created.`,
    });

    return { practitionerId };
  } catch (err) {
    await connection.rollback();
    throw new Error(`Transaction failed: ${(err as Error).message}`);
  } finally {
    connection.release();
  }
};
/**
 * Fetches a single practitioner by identifier.
 * @param identifier - Practitioner identifier
 * @returns Practitioner data or throws if not found.
 */
export const getPractitionerByIdentifier = async (identifier: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM `Practitioner` WHERE identifier = ? AND (deletedDate IS NULL)",
      [identifier]
    );

    if (rows.length === 0) {
      throw new Error(`Practitioner with identifier ${identifier} not found.`);
    }

    return rows[0];
  } catch (error) {
    throw new Error(`Error fetching practitioner: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};