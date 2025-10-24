import { v4 as uuidv4 } from "uuid";
import mysqlPool from "./db";

export const logAuditTrail = async ({
  entityType,
  entityId,
  action,
  performedBy,
  description,
}: {
  entityType: string;
  entityId: string;
  action: "create" | "update" | "delete" | "login" | "request password reset" | "logout" | "verify email" | "reset password" ;
  performedBy: string;
  description: string;
}) => {
  const connection = await mysqlPool.getConnection();
  try {
    await connection.execute(
      `INSERT INTO AuditTrail (
        auditId, entityType, entityId, action, performedBy, description, createdDate, createdBy
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuidv4(),
        entityType,
        entityId,
        action,
        performedBy,
        description,
        new Date(),
        performedBy,
      ]
    );
  } finally {
    connection.release();
  }
};
