interface AuditLog {
  action: string;
  userId: string;
  timestamp?: Date;
  details: string;
  componentStack?: string;
}

class AuditLogger {
  private static instance: AuditLogger;
  private constructor() {}

  public static getInstance(): AuditLogger {
    if (!AuditLogger.instance) {
      AuditLogger.instance = new AuditLogger();
    }
    return AuditLogger.instance;
  }

  public static log(log: AuditLog): void {
    const timestamp = new Date();
    const logEntry = {
      ...log,
      timestamp,
    };

    if (import.meta.env.DEV) {
      console.log('AUDIT LOG:', logEntry);
    }

    // In production, you would send this to your logging service
    if (import.meta.env.PROD) {
      // Example: sendToLoggingService(logEntry);
    }
  }
}

export default AuditLogger;