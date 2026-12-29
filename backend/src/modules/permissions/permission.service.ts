
import { isValidUUID } from "./validation";

export type PermissionType =
  | "VIEW"
  | "DOWNLOAD"
  | "MODIFY"
  | "SHARE";

export interface QueryResult<T> {
  rows: T[];
}

export interface DatabaseClient {
  query<T>(
    sql: string,
    params: unknown[]
  ): Promise<QueryResult<T>>;
}

export interface PermissionInput {
  userId: string;
  documentId: string;
  permission: PermissionType;
}

interface DocumentRow {
  uploaded_by_user_id: string;
}

interface PermissionRow {
  can_view: boolean;
  can_download: boolean;
  can_modify: boolean;
  can_share: boolean;
}

const VALID_PERMISSIONS: PermissionType[] = [
  "VIEW",
  "DOWNLOAD",
  "MODIFY",
  "SHARE",
];

// Validate BIGINT document IDs without converting them to Number.
const isValidDocumentId = (id: string): boolean =>
  typeof id === "string" && /^[1-9]\d*$/.test(id);

export class PermissionService {
  // Check whether a user has permission.
  static async hasPermission(
    db: DatabaseClient,
    input: PermissionInput
  ): Promise<boolean> {
    const { userId, documentId, permission } = input;

    if (
      !isValidUUID(userId) ||
      !isValidDocumentId(documentId) ||
      !VALID_PERMISSIONS.includes(permission)
    ) {
      return false;
    }

    const documentResult = await db.query<DocumentRow>(
      `SELECT uploaded_by_user_id
       FROM documents
       WHERE document_id = $1`,
      [documentId]
    );

    if (documentResult.rows.length === 0) {
      return false;
    }

    // Document owner has full access.
    if (documentResult.rows[0].uploaded_by_user_id === userId) {
      return true;
    }

    const permissionResult = await db.query<PermissionRow>(
      `SELECT
         COALESCE(BOOL_OR(can_view), FALSE) AS can_view,
         COALESCE(BOOL_OR(can_download), FALSE) AS can_download,
         COALESCE(BOOL_OR(can_modify), FALSE) AS can_modify,
         COALESCE(BOOL_OR(can_share), FALSE) AS can_share
       FROM document_permissions
       WHERE document_id = $1
         AND user_id = $2`,
      [documentId, userId]
    );

    const permissions = permissionResult.rows[0];

    if (!permissions) {
      return false;
    }

    const permissionMap: Record<PermissionType, boolean> = {
      VIEW: permissions.can_view,
      DOWNLOAD: permissions.can_download,
      MODIFY: permissions.can_modify,
      SHARE: permissions.can_share,
    };

    return permissionMap[permission] === true;
  }

  // Grant permissions to an individual user.
  static async grantPermission(
    db: DatabaseClient,
    documentId: string,
    ownerId: string,
    target: { userId: string },
    permissions: PermissionType[]
  ) {
    if (
      !isValidDocumentId(documentId) ||
      !isValidUUID(ownerId) ||
      !isValidUUID(target?.userId) ||
      ownerId === target.userId ||
      !Array.isArray(permissions) ||
      permissions.length === 0 ||
      permissions.some(
        (permission) => !VALID_PERMISSIONS.includes(permission)
      )
    ) {
      return {
        success: false,
        message: "Invalid permission details",
      };
    }

    const ownerResult = await db.query<DocumentRow>(
      `SELECT uploaded_by_user_id
       FROM documents
       WHERE document_id = $1`,
      [documentId]
    );

    if (
      ownerResult.rows.length === 0 ||
      ownerResult.rows[0].uploaded_by_user_id !== ownerId
    ) {
      return {
        success: false,
        message: "Only the document owner can grant permissions",
      };
    }

    const flags = {
      can_view: permissions.includes("VIEW"),
      can_download: permissions.includes("DOWNLOAD"),
      can_modify: permissions.includes("MODIFY"),
      can_share: permissions.includes("SHARE"),
    };

    const result = await db.query(
      `INSERT INTO document_permissions
        (document_id, user_id,
         can_view, can_download, can_modify, can_share)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (document_id, user_id)
       DO UPDATE SET
         can_view = document_permissions.can_view OR EXCLUDED.can_view,
         can_download = document_permissions.can_download OR EXCLUDED.can_download,
         can_modify = document_permissions.can_modify OR EXCLUDED.can_modify,
         can_share = document_permissions.can_share OR EXCLUDED.can_share,
         updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [
        documentId,
        target.userId,
        flags.can_view,
        flags.can_download,
        flags.can_modify,
        flags.can_share,
      ]
    );

    return {
      success: true,
      message: "Permissions granted",
      data: result.rows[0],
    };
  }

  // Revoke permissions from an individual user.
  static async revokePermission(
    db: DatabaseClient,
    documentId: string,
    ownerId: string,
    target: { userId: string },
    permissions: PermissionType[]
  ) {
    if (
      !isValidDocumentId(documentId) ||
      !isValidUUID(ownerId) ||
      !isValidUUID(target?.userId) ||
      ownerId === target.userId ||
      !Array.isArray(permissions) ||
      permissions.length === 0 ||
      permissions.some(
        (permission) => !VALID_PERMISSIONS.includes(permission)
      )
    ) {
      return {
        success: false,
        message: "Invalid permission details",
      };
    }

    const ownerResult = await db.query<DocumentRow>(
      `SELECT uploaded_by_user_id
       FROM documents
       WHERE document_id = $1`,
      [documentId]
    );

    if (
      ownerResult.rows.length === 0 ||
      ownerResult.rows[0].uploaded_by_user_id !== ownerId
    ) {
      return {
        success: false,
        message: "Only the document owner can revoke permissions",
      };
    }

    const updates: Record<PermissionType, string> = {
      VIEW: "can_view",
      DOWNLOAD: "can_download",
      MODIFY: "can_modify",
      SHARE: "can_share",
    };

    const setClause = permissions
      .map((permission) => `${updates[permission]} = FALSE`)
      .join(", ");

    const result = await db.query(
      `UPDATE document_permissions
       SET ${setClause},
           updated_at = CURRENT_TIMESTAMP
       WHERE document_id = $1
         AND user_id = $2
       RETURNING *`,
      [documentId, target.userId]
    );

    if (result.rows.length === 0) {
      return {
        success: false,
        message: "Permission record not found",
      };
    }

    return {
      success: true,
      message: "Permissions revoked",
      data: result.rows[0],
    };
  }
}
