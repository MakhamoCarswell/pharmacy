import { v4 as uuidv4 } from "uuid";
import mysqlPool from "../utils/db";
import { Auth, RegisterData } from "../types/type";
import { logAuditTrail } from "../utils/logger.model";
import bcrypt from "bcrypt";
import crypto from "crypto";
import generateTokenAndSetCookie from '../utils/generateTokenAndSetCookie';
import {
    sendPasswordResetEmail,
    sendResetSuccessEmail,
    sendWelcomeEmail,
    loginVerificationEmail
} from '../Resend/email';

/**
 * Create a new Auth record in the database.
 * @param data - The auth data excluding auto-generated fields.
 * @returns An object containing a success message and the newly created authId.
 */
export const createAuth = async (
  data: Omit<Auth, "authId" | "createdDate" | "updatedDate" | "deletedDate">
) => {
  const connection = await mysqlPool.getConnection();
  try {
    const authId = uuidv4();
    const now = new Date();

    const sql = `
    INSERT INTO Auth (
        authId, username, passwordHash, entityType , entityId, isActive, createdBy, createdDate
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      authId,
      data.username,
      data.passwordHash,
      data.entityType,
      data.entityId,
      true,
      data.createdBy,
      now,
    ];

    await connection.execute(sql, params);

    await logAuditTrail({
      entityType: "Auth",
      entityId: authId,
      action: "create",
      performedBy: data.createdBy,
      description: `Created auth for username ${data.username}`,
    });

    return { message: "Auth created.", authId };
  } catch (error) {
    throw new Error(`Error creating auth: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Retrieve all active auth records from the database.
 * @returns An array of Auth records.
 */
export const getAuths = async () => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM Auth WHERE isActive = 1 AND deletedDate IS NULL"
    );

    return rows;
  } catch (error) {
    throw new Error(`Failed to fetch auths: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Retrieve a single auth record by its ID.
 * @param id - The authId of the Auth.
 * @returns The corresponding Auth record.
 */
export const getAuthById = async (id: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM Auth WHERE authId = ? AND deletedDate IS NULL",
      [id]
    );

    if (rows.length === 0) {
      throw new Error(`Auth with ID ${id} not found.`);
    }

    return rows[0];
  } finally {
    connection.release();
  }
};

/**
 * Update an existing Auth record.
 * @param id - The authId of the record to be updated.
 * @param data - The fields to update (username, hashedpassword).
 * @returns A success message if the update was successful.
 */
export const updateAuth = async (
  id: string,
  data: Partial<
    Omit<Auth, "authId" | "createdDate" | "deletedDate" | "deletedBy">
  >
) => {
  const connection = await mysqlPool.getConnection();
  try {
    if (!data.updatedBy) {
      throw new Error("Missing required field: updatedBy");
    }

    const sql = `
      UPDATE Auth
      SET username = ?, passwordHash = ?, updatedBy = ?, updatedDate = ?
      WHERE authId = ? AND deletedDate IS NULL
    `;

    const params = [
      data.username ?? null,
      data.passwordHash ?? null,
      data.updatedBy,
      new Date(),
      id,
    ];

    const [result]: any = await connection.execute(sql, params);

    if (result.affectedRows === 0) {
      throw new Error(`No update performed for Auth ID ${id}.`);
    }

    await logAuditTrail({
      entityType: "Auth",
      entityId: id,
      action: "update",
      performedBy: data.updatedBy,
      description: `Updated auth record. Changed username to ${data.username ?? "unchanged"}`,
    });

    return { message: "Auth updated." };
  } finally {
    connection.release();
  }
};

/**
 * Soft-delete an auth record.
 * Marks the record as inactive and sets the deleted metadata.
 * @param id - The authId of the record to be deleted.
 * @param deletedBy - The user ID of the person deleting the record.
 * @returns A success message if deletion was successful.
 */
export const deleteAuth = async (id: string, deletedBy: string) => {
  const connection = await mysqlPool.getConnection();
  try {
    const sql = `
      UPDATE Auth
      SET isActive = 0, deletedBy = ?, deletedDate = ?
      WHERE authId = ? AND deletedDate IS NULL
    `;
    const [result]: any = await connection.execute(sql, [
      deletedBy,
      new Date(),
      id,
    ]);

    if (result.affectedRows === 0) {
      throw new Error(`Auth with ID ${id} not found or already deleted.`);
    }

    await logAuditTrail({
      entityType: "Auth",
      entityId: id,
      action: "delete",
      performedBy: deletedBy,
      description: `Soft deleted auth record`,
    });

    return { message: "Auth deleted." };
  } finally {
    connection.release();
  }
};

/**
 * Register a new user (patient, practitioner, or admin) safely in the system.
 * This function handles:
 *  - Validating the entity type
 *  - Inserting the appropriate record into the corresponding table (Patient, Practitioner, or Admin)
 *  - Creating an associated Auth entry for authentication
 *  - Ensuring transactional integrity for multi-step DB operations
 *
 * @param data - Registration data containing user credentials and entity-specific details
 * @returns Object containing a success message and the created authId
 */
export const registerUser = async (data: RegisterData) => {
  const connection = await mysqlPool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Insert entity based on type
    let entityId: string;
    const now = new Date();
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(data.password, saltRounds);

    if (!["patient", "practitioner", "admin"].includes(data.entityType)) {
      throw new Error("Invalid entityType");
    }

    // Generate UUID for entity
    entityId = uuidv4();

    if (data.entityType === "patient") {
      const patientSql = `
          INSERT INTO Patient (patientId, identifier, name, birthDate
          ,gender, createdBy, createdDate)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
      const params = [
        entityId,
        data.entityData.identifier,
        data.entityData.name,
        data.entityData.birthDate,
        data.entityData.gender,
        data.createdBy,
        now,
      ];
      await connection.execute(patientSql, params);

      await logAuditTrail({
        entityType:
          data.entityType.charAt(0).toUpperCase() + data.entityType.slice(1),
        entityId,
        action: "create",
        performedBy: data.createdBy,
        description: `${data.entityType} entity created with ID ${entityId}`,
      });
    } else if (data.entityType === "practitioner") {
      const practitionerSql = `
          INSERT INTO Practitioner (practitionerId, identifier, name, role, createdBy, createdDate)
          VALUES (?, ?, ?, ?, ?, ?)
        `;
      const params = [
        entityId,
        data.entityData.identifier,
        data.entityData.name,
        data.entityData.role,
        data.createdBy,
        now,
      ];
      await connection.execute(practitionerSql, params);

      await logAuditTrail({
        entityType:
          data.entityType.charAt(0).toUpperCase() + data.entityType.slice(1),
        entityId,
        action: "create",
        performedBy: data.createdBy,
        description: `${data.entityType} entity created with ID ${entityId}`,
      });
    } else if (data.entityType === "admin") {
      const adminSql = `
          INSERT INTO Admin (adminId, name, role, createdBy, createdDate)
          VALUES (?, ?, ?, ?, ?)
        `;
      const params = [
        entityId,
        data.entityData.name,
        data.entityData.role || "admin",
        data.createdBy,
        now,
      ];
      await connection.execute(adminSql, params);
      await logAuditTrail({
        entityType:
          data.entityType.charAt(0).toUpperCase() + data.entityType.slice(1),
        entityId,
        action: "create",
        performedBy: data.createdBy,
        description: `${data.entityType} entity created with ID ${entityId}`,
      });
    }
    // 3. Insert Auth record
    const authId = uuidv4();
    const authSql = `
        INSERT INTO Auth (authId, username, passwordHash,
        entityType, entityId, isActive, createdBy, createdDate)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `;
    const authParams = [
      authId,
      data.username,
      passwordHash,
      data.entityType,
      entityId,
      true,
      data.createdBy,
      now,
    ];
    await connection.execute(authSql, authParams);
    await connection.commit();

    await logAuditTrail({
      entityType: "Auth",
      entityId: authId,
      action: "create",
      performedBy: data.createdBy,
      description: `Auth created for username ${data.username}`,
    });

    return { message: "User registered successfully.", authId };
  } catch (error) {
    await connection.rollback();
    throw new Error(`Registration failed: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

export const verifyAuthEmailToken = async (
  code: string
): Promise<{ success: boolean; message: string; user?: any }> => {
  if (typeof code !== "string" || code.length > 10) {
    throw new Error("Invalid verification code format.");
  }

  const connection = await mysqlPool.getConnection();
  try {
    const [users]: any = await connection.execute(
      `SELECT * FROM Auth WHERE verificationToken = ? AND verificationTokenExpiresAt > NOW()`,
      [code]
    );

    if (users.length === 0) {
      return { success: false, message: "Invalid or expired verification code" };
    }

    const user = users[0];

    await connection.execute(
      `UPDATE Auth SET verificationToken = NULL, verificationTokenExpiresAt = NULL WHERE authId = ?`,
      [user.authId]
    );

  

    return {
      success: true,
      message: "Email verified successfully",
      user: {
        authId: user.authId,
        username: user.username,
        entityType: user.entityType,
      },
    };
  } catch (error) {
    throw new Error(`Email verification failed: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

export const loginWithVerificationCode = async (
  username: string,
  password: string,
  res: any // Pass in express `res` to set cookie
): Promise<{
  authId: string;
  entityType: string;
  verificationToken?: string;
}> => {
  const connection = await mysqlPool.getConnection();
  try {
    const [rows]: any = await connection.execute(
      "SELECT * FROM Auth WHERE username = ? AND isActive = 1 AND deletedDate IS NULL",
      [username]
    );

    if (rows.length === 0) {
      throw new Error("Invalid username or password.");
    }

    const authRecord = rows[0];

    const isPasswordValid = await bcrypt.compare(password, authRecord.passwordHash);
    if (!isPasswordValid) {
      throw new Error("Invalid username or password.");
    }

    const verificationToken = Math.floor(100000 + Math.random() * 900000).toString();

    await connection.execute(
      `UPDATE Auth SET verificationToken = ?, verificationTokenExpiresAt = ? WHERE authId = ?`,
      [verificationToken, new Date(Date.now() + 3600000), authRecord.authId]
    );
    await loginVerificationEmail(authRecord.username, verificationToken);
    console.log('verification code sent to user:', authRecord.username);
    generateTokenAndSetCookie(res, authRecord.authId, authRecord.username, authRecord.entityType);

    await logAuditTrail({
      entityType: "Auth",
      entityId: authRecord.authId,
      action: "login",
      performedBy: authRecord.authId,
      description: `Login attempt with verification code initiated for ${authRecord.username}`,
    });

    return {
      authId: authRecord.authId,
      entityType: authRecord.entityType,
      verificationToken,
    };
  } catch (error) {
    throw new Error(`Login failed: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

export const requestAuthPasswordReset = async (
  username: string
): Promise<{ success: boolean; message: string }> => {
  const connection = await mysqlPool.getConnection();
  try {
    const [users]: any = await connection.execute(
      `SELECT * FROM Auth WHERE username = ? AND isActive = 1 AND deletedDate IS NULL`,
      [username]
    );

    if (users.length === 0) {
      return { success: false, message: "User not found" };
    }

    const user = users[0];
    const resetToken = crypto.randomBytes(20).toString("hex");

    await connection.execute(
      `UPDATE Auth SET resetPasswordToken = ?, resetPasswordExpiresAt = ? WHERE authId = ?`,
      [resetToken, new Date(Date.now() + 3600000), user.authId]
    );

    const resetURL = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;
    await sendPasswordResetEmail(user.username, resetURL);
    console.log('Password reset email sent to:', user.username);
    await logAuditTrail({
      entityType: "Auth",
      entityId: user.authId,
      action: "request password reset",
      performedBy: user.authId,
      description: `Password reset requested for ${user.username}`,
    });

    return { success: true, message: "Reset link sent to your email" };
  } catch (error) {
    throw new Error(`Reset request failed: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

export const resetAuthPassword = async (
  token: string,
  newPassword: string
): Promise<{ success: boolean; message: string }> => {
  const connection = await mysqlPool.getConnection();
  try {
    const [users]: any = await connection.execute(
      `SELECT * FROM Auth WHERE resetPasswordToken = ? AND resetPasswordExpiresAt > NOW()`,
      [token]
    );

    if (users.length === 0) {
      return { success: false, message: "Invalid or expired reset token" };
    }

    const user = users[0];

    if (!isPasswordStrong(newPassword)) {
      return {
        success: false,
        message: "Password is too weak. Must be 8+ chars, with uppercase, number, special character.",
      };
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await connection.execute(
      `UPDATE Auth SET passwordHash = ?, resetPasswordToken = NULL, resetPasswordExpiresAt = NULL WHERE authId = ?`,
      [hashedPassword, user.authId]
    );

    await logAuditTrail({
      entityType: "Auth",
      entityId: user.authId,
      action: "reset password",
      performedBy: user.authId,
      description: `Password was successfully reset for ${user.username}`,
    });

    return { success: true, message: "Password reset successful" };
  } catch (error) {
    throw new Error(`Password reset failed: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

export const changeAuthPassword = async (
  authId: string,
  currentPassword: string,
  newPassword: string,
  updatedBy: string
): Promise<{ success: boolean; message: string }> => {
  if (!authId || !currentPassword || !newPassword || !updatedBy)  {
    throw new Error("Missing required fields.");
  }

  if (!isPasswordStrong(newPassword)) {
    return {
      success: false,
      message:
        "New password is too weak. It must be at least 8 characters long, contain an uppercase letter, a number, and a special character.",
    };
  }

  const connection = await mysqlPool.getConnection();
  try {
    const [users]: any = await connection.execute(
      `SELECT * FROM Auth WHERE authId = ? AND isActive = 1 AND deletedDate IS NULL`,
      [authId]
    );

    if (users.length === 0) {
      return { success: false, message: "User not found or inactive." };
    }

    const user = users[0];

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      return { success: false, message: "Current password is incorrect." };
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    await connection.execute(
      `UPDATE Auth SET passwordHash = ?, updatedBy = ? WHERE authId = ?`,
      [hashedNewPassword, updatedBy, authId]
    );

    await logAuditTrail({
      entityType: "Auth",
      entityId: authId,
      action: "reset password",
      performedBy: authId,
      description: `Password changed successfully`,
    });

    return { success: true, message: "Password updated successfully." };
  } catch (error) {
    throw new Error(`Change password failed: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};

/**
 * Logs out a user by invalidating any verification tokens and logging the event.
 * Optionally, you can extend this to clear access tokens, invalidate sessions, or blacklist JWTs.
 *
 * @param authId - The user's auth ID to log out
 * @returns Success message
 */
export const logoutAuth = async (authId: string): Promise<{ success: boolean; message: string }> => {
  if (!authId) {
    throw new Error("authId is required for logout.");
  }

  const connection = await mysqlPool.getConnection();
  try {
    // Clear verification tokens (optional depending on how tokens/cookies are managed)
    await connection.execute(
      `UPDATE Auth SET verificationToken = NULL, verificationTokenExpiresAt = NULL WHERE authId = ? AND deletedDate IS NULL`,
      [authId]
    );

    // Audit log (for security & traceability)
    await logAuditTrail({
      entityType: "Auth",
      entityId: authId,
      action: "logout",
      performedBy: authId,
      description: "User logged out successfully.",
    });

    return { success: true, message: "Logged out successfully." };
  } catch (error) {
    throw new Error(`Logout failed: ${(error as Error).message}`);
  } finally {
    connection.release();
  }
};


const isPasswordStrong = (password: string): boolean => {
  const minLength = 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumbers = /[0-9]/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  return password.length >= minLength && hasUpperCase && hasLowerCase && hasNumbers && hasSpecialChar;
};
