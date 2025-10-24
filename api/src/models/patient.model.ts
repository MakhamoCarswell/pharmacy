import { v4 as uuidv4 } from "uuid";
import mysqlPool from "../utils/db";
import { Patient } from "../types/type";
import { logAuditTrail } from "../utils/logger.model";

/**
 * Creates a new Patient record in the database.
 * @param data - Patient data excluding auto-managed fields.
 * @returns Success message and the newly created Patient's ID.
 */

export const createPatient = async (
  data: Omit<
    Patient,
    "patientId" | "createdDate" | "updatedDate" | "deletedDate"
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    const patientId = uuidv4();

    const sql = `
      INSERT INTO \`Patient\` (
        patientId, identifier, name, birthDate, gender, isActive, createdBy, createdDate
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      patientId,
      data.identifier,
      data.name,
      data.birthDate,
      data.gender,
      true,
      data.createdBy,
      new Date(),
    ];

    await connection.execute(sql, params);

    await logAuditTrail({
      entityType: "Patient",
      entityId: patientId,
      action: "create",
      performedBy: data.createdBy,
      description: `Created patient ${data.name} (${data.identifier})`,
    });

    return { message: "Patient created successfully.", patientId };
  } catch (error) {
    throw new Error(`Error creating Patient: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Fetches a single Patient by ID.
 * @param id - Patient ID
 * @returns Patient data or throws if not found.
 */
export const getPatientById = async (id: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM `Patient` WHERE patientId = ? AND (deletedDate IS NULL)",
      [id]
    );

    if (rows.length === 0) {
      throw new Error(`Patient with ID ${id} not found.`);
    }

    return rows[0];
  } catch (error) {
    throw new Error(`Error fetching patient: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Updates a patient's details.
 * Requires `updatedBy` field to be present.
 * @param id - patient ID
 * @param data - Fields to update
 * @returns Success message
 */
export const updatePatient = async (
  id: string,
  data: Partial<
    Omit<Patient, "patientId" | "createdDate" | "deletedDate" | "deletedBy">
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    if (!data.updatedBy) {
      throw new Error("Missing required field: updatedBy");
    }
    const gender = ["male", "female", "other", "unknown"];
    if (data.gender && !gender.includes(data.gender)) {
      throw new Error(`Invalid gender: ${data.gender}`);
    }

    const sql = `
      UPDATE \`Patient\`
      SET name = ?, birthDate = ?, gender = ?, isActive = ?, updatedBy = ?, updatedDate = ?
      WHERE patientId = ? AND (deletedDate IS NULL)
    `;

    const params = [
      data.name ?? null,
      data.birthDate ?? null,
      data.gender ?? null,
      data.isActive ?? true,
      data.updatedBy ?? null,
      new Date(),
      id,
    ];

    const [result]: any = await connection.execute(sql, params);

    if (result.affectedRows === 0) {
      throw new Error(`Patient with ID ${id} not found or not updated.`);
    }

    await logAuditTrail({
      entityType: "Patient",
      entityId: id,
      action: "update",
      performedBy: data.updatedBy,
      description: `Updated patient ${data.name} (${data.birthDate} ${data.gender})`,
    });

    return { message: `Patient with ID ${id} updated successfully.` };
  } catch (error) {
    throw new Error(`Error updating patient: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Soft deletes a patient by marking deletedDate and deletedBy.
 * Also sets isActive to false.
 * @param id - Patient ID
 * @param deletedBy - User ID performing the deletion
 * @returns Success message
 */
export const deletePatient = async (id: string, deletedBy: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const sql = `
      UPDATE \`Patient\`
      SET deletedBy = ?, deletedDate = ?, isActive = 0
      WHERE patientId = ? AND (deletedDate IS NULL)
    `;

    const params = [deletedBy, new Date(), id];

    const [result]: any = await connection.execute(sql, params);

    if (result.affectedRows === 0) {
      throw new Error(`Patient with ID ${id} not found or already deleted.`);
    }

    await logAuditTrail({
      entityType: "Patient",
      entityId: id,
      action: "delete",
      performedBy: deletedBy,
      description: `Soft-deleted patient`,
    });

    return { message: `Patient with ID ${id} deleted successfully.` };
  } catch (error) {
    throw new Error(`Error deleting Patient: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Retrieves all active Patient.
 * Filters out soft-deleted records.
 * @returns Array of Patient
 */
export const getPatients = async () => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows] = await connection.execute(
      "SELECT * FROM `Patient` WHERE isActive = 1 AND (deletedDate IS NULL)"
    );
    return rows;
  } catch (error) {
    throw new Error(`Error fetching Patients: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Fetches a single Patient along with their active contact points by patientId.
 * This is a database-level function and should be called from the controller layer.
 *
 * @param patientId - The ID of the patientId to fetch.
 * @returns A Patient object with an array of contact points, or null if not found.
 */
export const getPatientWithContactsById = async (patientId: string) => {
  const connection = await mysqlPool.getConnection();

  try {
    const [patientRows] = await connection.execute(
      `SELECT * FROM Patient WHERE patientId = ?`,
      [patientId]
    );

    if ((patientRows as any[]).length === 0) {
      return null;
    }

    const patient = (patientRows as any[])[0];

    const [contactRows] = await connection.execute(
      `SELECT * FROM PatientContactPoint WHERE patientId = ? AND isActive = 1`,
      [patientId]
    );

    return {
      ...patient,
      contactPoints: contactRows,
    };
  } finally {
    connection.release();
  }
};

// Function to create a patient and their associated contact points in a single transaction
export const createPatientWithContacts = async (data: {
  name: string;
  identifier: string;
  birthDate: Date;
  gender: string;
  createdBy: string;
  contactPoints: {
    contactSystem: string;
    contactValue: string;
    contactUse: string;
  }[];
}) => {
  const connection = await mysqlPool.getConnection();
  await connection.beginTransaction();

  try {
    const patientId = uuidv4();
    const now = new Date();

    await connection.execute(
      `INSERT INTO Patient (
        patientId, identifier, name, birthDate, gender, createdBy, createdDate
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        patientId,
        data.name,
        data.identifier,
        data.birthDate,
        data.gender,
        data.createdBy,
        now,
      ]
    );

    for (const contact of data.contactPoints) {
      await connection.execute(
        `INSERT INTO PatientContactPoint (
          contactId, patientId, contactSystem, contactValue, contactUse, isActive, createdBy, createdDate
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          uuidv4(),
          patientId,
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
      entityType: "Patient",
      entityId: patientId,
      action: "create",
      performedBy: data.createdBy,
      description: `Created patient with ${data.contactPoints.length} contact points`,
    });

    return { patientId };
  } catch (err) {
    await connection.rollback();
    throw new Error(`Transaction failed: ${(err as Error).message}`);
  } finally {
    connection.release();
  }
};
