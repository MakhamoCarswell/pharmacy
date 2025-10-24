import { v4 as uuidv4 } from "uuid";
import mysqlPool from "../utils/db";
import { Pharmacy } from "../types/type";
import { logAuditTrail } from "../utils/logger.model";

/**
 * Creates a new Pharmacy record in the database.
 * @param data - Pharmacy data excluding auto-managed fields.
 * @returns Success message and the newly created Pharmacy's ID.
 */

export const createPharmacy = async (
  data: Omit<
    Pharmacy,
    "pharmacyId" | "createdDate" | "updatedDate" | "deletedDate"
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    const pharmacyId = uuidv4();

    const sql = `
      INSERT INTO \`Pharmacy\` (
        pharmacyId, identifier, name, type, isActive, createdBy, createdDate
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      pharmacyId,
      data.identifier,
      data.name,
      data.type,
      true,
      data.createdBy,
      new Date(),
    ];

    await connection.execute(sql, params);

    await logAuditTrail({
      entityType: "Pharmacy",
      entityId: pharmacyId,
      action: "create",
      performedBy: data.createdBy,
      description: `Created pharmacy: ${data.name}`,
    });

    return { message: "Pharmacy created successfully.", pharmacyId };
  } catch (error) {
    throw new Error(`Error creating Pharmacy: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Fetches a single Pharmacy by ID.
 * @param id - Pharmacy ID
 * @returns Pharmacy data or throws if not found.
 */
export const getPharmacyById = async (id: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM `Pharmacy` WHERE pharmacyId = ? AND (deletedDate IS NULL)",
      [id]
    );

    if (rows.length === 0) {
      throw new Error(`Pharmacy with ID ${id} not found.`);
    }

    return rows[0];
  } catch (error) {
    throw new Error(`Error fetching Pharmacy: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Updates a Pharmacy's details.
 * Requires `updatedBy` field to be present.
 * @param id - Pharmacy ID
 * @param data - Fields to update
 * @returns Success message
 */
export const updatePharmacy = async (
  id: string,
  data: Partial<
    Omit<Pharmacy, "pharmacyId" | "createdDate" | "deletedDate" | "deletedBy">
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    if (!data.updatedBy) {
      throw new Error("Missing required field: updatedBy");
    }
    const type = ["community", "clinic", "hospital"];
    if (data.type && !type.includes(data.type)) {
      throw new Error(`Invalid type: ${data.type}`);
    }

    const sql = `
      UPDATE \`Pharmacy\`
      SET name = ?, type = ?, isActive = ?, updatedBy = ?, updatedDate = ?
      WHERE pharmacyId = ? AND (deletedDate IS NULL)
    `;

    const params = [
      data.name ?? null,
      data.type ?? null,
      data.isActive ?? true,
      data.updatedBy ?? null,
      new Date(),
      id,
    ];

    const [result]: any = await connection.execute(sql, params);

    if (result.affectedRows === 0) {
      throw new Error(`Pharmacy with ID ${id} not found or not updated.`);
    }

    await logAuditTrail({
      entityType: "Pharmacy",
      entityId: id,
      action: "update",
      performedBy: data.updatedBy,
      description: `Updated pharmacy details for ID: ${id}`,
    });

    return { message: `Pharmacy with ID ${id} updated successfully.` };
  } catch (error) {
    throw new Error(`Error updating pharmacy: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Soft deletes a Pharmacy by marking deletedDate and deletedBy.
 * Also sets isActive to false.
 * @param id - Pharmacy ID
 * @param deletedBy - User ID performing the deletion
 * @returns Success message
 */
export const deletePharmacy = async (id: string, deletedBy: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const sql = `
      UPDATE \`Pharmacy\`
      SET deletedBy = ?, deletedDate = ?, isActive = 0
      WHERE pharmacyId = ? AND (deletedDate IS NULL)
    `;

    const params = [deletedBy, new Date(), id];

    const [result]: any = await connection.execute(sql, params);

    if (result.affectedRows === 0) {
      throw new Error(`Pharmacy with ID ${id} not found or already deleted.`);
    }

    await logAuditTrail({
      entityType: "Pharmacy",
      entityId: id,
      action: "delete",
      performedBy: deletedBy,
      description: `Soft-deleted pharmacy with ID: ${id}`,
    });

    return { message: `Pharmacy with ID ${id} deleted successfully.` };
  } catch (error) {
    throw new Error(`Error deleting Pharmacy: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Retrieves all active Pharmacy.
 * Filters out soft-deleted records.
 * @returns Array of Pharmacy
 */
export const getPharmacies = async () => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows] = await connection.execute(
      "SELECT * FROM `Pharmacy` WHERE isActive = 1 AND (deletedDate IS NULL)"
    );
    return rows;
  } catch (error) {
    throw new Error(`Error fetching Pharmacies: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Fetches a single pharmacy along with their active contact points by pharmacyId.
 * This is a database-level function and should be called from the controller layer.
 *
 * @param pharmacyId - The ID of the pharmacyId to fetch.
 * @returns A pharmacy object with an array of contact points, or null if not found.
 */
export const getPharmacyWithContactsById = async (pharmacyId: string) => {
  const connection = await mysqlPool.getConnection();

  try {
    const [pharmacyRows] = await connection.execute(
      `SELECT * FROM Pharmacy WHERE pharmacyId = ?`,
      [pharmacyId]
    );

    if ((pharmacyRows as any[]).length === 0) {
      return null;
    }

    const pharmacy = (pharmacyRows as any[])[0];

    const [contactRows] = await connection.execute(
      `SELECT * FROM PharmacyContactPoint WHERE pharmacyId = ? AND isActive = 1`,
      [pharmacyId]
    );

    return {
      ...pharmacy,
      contactPoints: contactRows,
    };
  } finally {
    connection.release();
  }
};

// Function to create a pharmacy and their associated contact and location points in a single transaction
export const createPharmacyWithContactsAndLocation = async (data: {
  name: string;
  identifier: string;
  type: "community" | "clinic" | "hospital";
  createdBy: string;
  contactPoints: {
    contactSystem: "phone" | "email" | "other";
    contactValue: string;
    contactUse: "work" | "billing" | "admin";
  }[];
  location: {
    address: string;
    longitude?: number;
    latitude?: number;
  };
}) => {
  const connection = await mysqlPool.getConnection();
  await connection.beginTransaction();

  try {
    const pharmacyId = uuidv4();
    const now = new Date();

    // Insert into Pharmacy
    await connection.execute(
      `INSERT INTO Pharmacy (
          pharmacyId, identifier, name, type, createdBy, createdDate
        ) VALUES (?, ?, ?, ?, ?, ?)`,
      [pharmacyId, data.identifier, data.name, data.type, data.createdBy, now]
    );

    await logAuditTrail({
      entityType: "Pharmacy",
      entityId: pharmacyId,
      action: "create",
      performedBy: data.createdBy,
      description: `Created pharmacy with contacts and location: ${data.name}`,
    });

    // Insert into PharmacyContactPoint
    for (const contact of data.contactPoints) {
      const contactId = uuidv4();
      await connection.execute(
        `INSERT INTO PharmacyContactPoint (
            contactId, pharmacyId, contactSystem, contactValue, contactUse, isActive, createdBy, createdDate
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          contactId,
          pharmacyId,
          contact.contactSystem,
          contact.contactValue,
          contact.contactUse,
          true,
          data.createdBy,
          now,
        ]
      );
    }

    // Insert into PharmacyLocation
    const locationId = uuidv4();
    await connection.execute(
      `INSERT INTO PharmacyLocation (
          locationId, pharmacyId, address, longitude, latitude, isActive, createdBy, createdDate
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        locationId,
        pharmacyId,
        data.location.address,
        data.location.longitude ?? null,
        data.location.latitude ?? null,
        true,
        data.createdBy,
        now,
      ]
    );

    await connection.commit();
    return { pharmacyId };
  } catch (err) {
    await connection.rollback();
    throw new Error(`Transaction failed: ${(err as Error).message}`);
  } finally {
    connection.release();
  }
};
