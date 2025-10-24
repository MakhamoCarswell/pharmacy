import { v4 as uuidv4 } from "uuid";
import mysqlPool from "../utils/db";
import { PharmacyLocation } from "../types/type";
import { logAuditTrail } from "../utils/logger.model";
/**
 * Retrieves all location records for a specific pharmacy.
 * @param pharmacyId - ID of the pharmacy.
 * @returns Array of location records for the pharmacy.
 */
export const getLocationsByPharmacyId = async (pharmacyId: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows] = await connection.execute(
      "SELECT * FROM `PharmacyLocation` WHERE pharmacyId = ? AND isActive = 1 AND (deletedDate IS NULL)",
      [pharmacyId]
    );
    return rows;
  } catch (error) {
    throw new Error(`Error fetching locations: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};
/**
 * Creates a new PharmacyLocation record in the database.
 * @param data - PharmacyLocation data excluding auto-managed fields.
 * @returns Success message and the newly created PharmacyLocation's ID.
 */

export const createLocation = async (
  data: Omit<
    PharmacyLocation,
    "locationId" | "createdDate" | "updatedDate" | "deletedDate"
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    const locationId = uuidv4();

    const sql = `
      INSERT INTO \`PharmacyLocation\` (
        locationId, pharmacyId, address, longitude,
        latitude, isActive, createdBy, createdDate
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      locationId,
      data.pharmacyId,
      data.address,
      data.longitude,
      data.latitude,
      true,
      data.createdBy,
      new Date(),
    ];

    await connection.execute(sql, params);

    await logAuditTrail({
      entityType: "PharmacyLocation",
      entityId: locationId,
      action: "create",
      performedBy: data.createdBy,
      description: `Created new location for pharmacyId: ${data.pharmacyId}`,
    });

    return { message: "Location created successfully.", locationId };
  } catch (error) {
    throw new Error(`Error creating location: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Fetches a single Location by ID.
 * @param id - Location ID
 * @returns Location data or throws if not found.
 */
export const getLocationById = async (id: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM `PharmacyLocation` WHERE locationId = ? AND (deletedDate IS NULL)",
      [id]
    );

    if (rows.length === 0) {
      throw new Error(`Location with ID ${id} not found.`);
    }

    return rows[0];
  } catch (error) {
    throw new Error(`Error fetching location: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Updates a location's details.
 * Requires `updatedBy` field to be present.
 * @param id - Location ID
 * @param data - Fields to update
 * @returns Success message
 */
export const updateLocation = async (
  id: string,
  data: Partial<
    Omit<
      PharmacyLocation,
      "locationId" | "createdDate" | "deletedDate" | "deletedBy"
    >
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    if (!data.updatedBy) {
      throw new Error("Missing required field: updatedBy");
    }

    const sql = `
      UPDATE \`PharmacyLocation\`
      SET address = ?, longitude = ?, latitude = ?,
      isActive = ?, updatedBy = ?, updatedDate = ?
      WHERE locationId = ? AND (deletedDate IS NULL)
    `;

    const params = [
      data.address ?? null,
      data.longitude ?? null,
      data.latitude ?? null,
      data.isActive ?? true,
      data.updatedBy ?? null,
      new Date(),
      id,
    ];

    const [result]: any = await connection.execute(sql, params);

    if (result.affectedRows === 0) {
      throw new Error(`Location with ID ${id} not found or not updated.`);
    }

    await logAuditTrail({
      entityType: "PharmacyLocation",
      entityId: id,
      action: "update",
      performedBy: data.updatedBy,
      description: `Updated location fields: ${Object.keys(data).join(", ")}`,
    });

    return { message: `Location with ID ${id} updated successfully.` };
  } catch (error) {
    throw new Error(`Error updating location: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Soft deletes a location by marking deletedDate and deletedBy.
 * Also sets isActive to false.
 * @param id - Location ID
 * @param deletedBy - User ID performing the deletion
 * @returns Success message
 */
export const deleteLocation = async (id: string, deletedBy: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const sql = `
      UPDATE \`PharmacyLocation\`
      SET deletedBy = ?, deletedDate = ?, isActive = 0
      WHERE locationId = ? AND (deletedDate IS NULL)
    `;

    const params = [deletedBy, new Date(), id];

    const [result]: any = await connection.execute(sql, params);

    if (result.affectedRows === 0) {
      throw new Error(`Location with ID ${id} not found or already deleted.`);
    }

    await logAuditTrail({
      entityType: "PharmacyLocation",
      entityId: id,
      action: "delete",
      performedBy: deletedBy,
      description: `Soft-deleted location`,
    });

    return { message: `Location with ID ${id} deleted successfully.` };
  } catch (error) {
    throw new Error(`Error deleting location: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Retrieves all active locations.
 * Filters out soft-deleted records.
 * @returns Array of locations
 */
export const getLocations = async () => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows] = await connection.execute(
      "SELECT * FROM `PharmacyLocation` WHERE isActive = 1 AND (deletedDate IS NULL)"
    );
    return rows;
  } catch (error) {
    throw new Error(`Error fetching location: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};
