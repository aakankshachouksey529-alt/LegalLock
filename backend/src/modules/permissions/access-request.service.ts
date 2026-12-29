
import { isValidUUID } from "./validation";

export type AccessRequestType = "VIEW_DOWNLOAD" | "MODIFY";

export type AccessRequestStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED";

interface QueryResult<T> {
  rows: T[];
}

interface DatabaseClient {
  query<T>(
    sql: string,
    params: unknown[]
  ): Promise<QueryResult<T>>;
}

interface DocumentRow {
  uploaded_by_user_id: string;
}

interface AccessRequestRow {
  id: string;
  document_id: string;
  requester_id: string;
  request_type: AccessRequestType;
  status: AccessRequestStatus;
}

interface DatabaseError {
  code?: string;
  constraint?: string;
}

const VALID_REQUEST_TYPES: AccessRequestType[] = [
  "VIEW_DOWNLOAD",
  "MODIFY",
];

const isValidDocumentId = (id: string): boolean =>
  typeof id === "string" && /^[1-9]\d*$/.test(id);

export class AccessRequestService {
  // Fetch pending requests for documents owned by the user.
  static async getPendingRequests(
    db: DatabaseClient,
    ownerId: string
  ) {
    if (!isValidUUID(ownerId)) {
      return {
        success: false,
        message: "Invalid owner ID",
      };
    }

    const result = await db.query(
      `SELECT
         ar.id,
         ar.document_id,
         d.document_name,
         ar.requester_id,
         ar.request_type,
         ar.status,
         ar.created_at
       FROM access_requests ar
       JOIN documents d
         ON ar.document_id = d.document_id
       WHERE d.uploaded_by_user_id = $1
         AND ar.status = 'PENDING'
       ORDER BY ar.created_at DESC`,
      [ownerId]
    );

    return {
      success: true,
      data: result.rows,
    };
  }

  // Create a new access request.
  static async createRequest(
    db: DatabaseClient,
    requesterId: string,
    documentId: string,
    requestType: AccessRequestType
  ) {
    if (
      !isValidUUID(requesterId) ||
      !isValidDocumentId(documentId) ||
      !VALID_REQUEST_TYPES.includes(requestType)
    ) {
      return {
        success: false,
        message: "Invalid access request details",
      };
    }

    const ownerResult = await db.query<DocumentRow>(
      `SELECT uploaded_by_user_id
       FROM documents
       WHERE document_id = $1`,
      [documentId]
    );

    if (ownerResult.rows.length === 0) {
      return {
        success: false,
        message: "Document not found",
      };
    }

    if (ownerResult.rows[0].uploaded_by_user_id === requesterId) {
      return {
        success: false,
        message: "Document owner already has full access",
      };
    }

    try {
      const result = await db.query<AccessRequestRow>(
        `INSERT INTO access_requests
          (document_id, requester_id, request_type)
         SELECT document_id, $2, $3
         FROM documents
         WHERE document_id = $1
         RETURNING *`,
        [documentId, requesterId, requestType]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: "Document not found",
        };
      }

      return {
        success: true,
        message: "Access request submitted",
        data: result.rows[0],
      };
    } catch (error: unknown) {
      const dbError = error as DatabaseError;

      if (
        dbError.code === "23505" &&
        dbError.constraint === "uq_pending_access_request"
      ) {
        return {
          success: false,
          message: "A pending request of this type already exists",
        };
      }

      throw error;
    }
  }

  // Approve or reject a request.
  // Only the document owner can review it.
  static async reviewRequest(
    db: DatabaseClient,
    requestId: string,
    reviewerId: string,
    decision: "APPROVED" | "REJECTED"
  ) {
    if (
      !isValidUUID(requestId) ||
      !isValidUUID(reviewerId) ||
      !["APPROVED", "REJECTED"].includes(decision)
    ) {
      return {
        success: false,
        message: "Invalid review details",
      };
    }

    const result = await db.query<AccessRequestRow>(
      `WITH reviewed AS (
         UPDATE access_requests AS ar
         SET status = $1,
             reviewed_by = $2,
             reviewed_at = CURRENT_TIMESTAMP
         FROM documents AS d
         WHERE ar.id = $3
           AND ar.document_id = d.document_id
           AND d.uploaded_by_user_id = $2
           AND ar.status = 'PENDING'
         RETURNING ar.*
       ),
       granted AS (
         INSERT INTO document_permissions (
           document_id,
           user_id,
           can_view,
           can_download,
           can_modify,
           can_share
         )
         SELECT
           document_id,
           requester_id,
           request_type = 'VIEW_DOWNLOAD',
           request_type = 'VIEW_DOWNLOAD',
           request_type = 'MODIFY',
           FALSE
         FROM reviewed
         WHERE status = 'APPROVED'
         ON CONFLICT (document_id, user_id)
         DO UPDATE SET
           can_view =
             document_permissions.can_view OR EXCLUDED.can_view,
           can_download =
             document_permissions.can_download OR EXCLUDED.can_download,
           can_modify =
             document_permissions.can_modify OR EXCLUDED.can_modify,
           updated_at = CURRENT_TIMESTAMP
         RETURNING id
       )
       SELECT * FROM reviewed`,
      [decision, reviewerId, requestId]
    );

    if (result.rows.length === 0) {
      return {
        success: false,
        message:
          "Request not found, already reviewed, or you are not the document owner",
      };
    }

    return {
      success: true,
      message: `Access request ${decision.toLowerCase()}`,
      data: result.rows[0],
    };
  }
}
