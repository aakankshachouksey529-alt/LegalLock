
import {
  PermissionService,
  PermissionType,
} from "./permission.service";

import {
  AccessRequestService,
  AccessRequestType,
} from "./access-request.service";

type DatabaseClient = {
  query<T>(
    sql: string,
    params: unknown[]
  ): Promise<{ rows: T[] }>;
};

interface PermissionInput {
  userId: string;
  documentId: string;
  permission: PermissionType;
}

export class PermissionController {
  // Check document permission.
  static async checkPermission(
    db: DatabaseClient,
    input: PermissionInput
  ) {
    const allowed = await PermissionService.hasPermission(db, input);

    return {
      success: true,
      message: allowed ? "Permission granted" : "Permission denied",
      data: {
        allowed,
        document_id: input.documentId,
        action: input.permission,
      },
    };
  }

  // Submit access request.
  static async createAccessRequest(
    db: DatabaseClient,
    requesterId: string,
    documentId: string,
    requestType: AccessRequestType
  ) {
    return AccessRequestService.createRequest(
      db,
      requesterId,
      documentId,
      requestType
    );
  }

  // Approve or reject access request.
  static async reviewAccessRequest(
    db: DatabaseClient,
    requestId: string,
    reviewerId: string,
    decision: "APPROVED" | "REJECTED"
  ) {
    return AccessRequestService.reviewRequest(
      db,
      requestId,
      reviewerId,
      decision
    );
  }

  // Fetch pending requests.
  static async getPendingRequests(
    db: DatabaseClient,
    ownerId: string
  ) {
    return AccessRequestService.getPendingRequests(db, ownerId);
  }

  // Grant permissions to an individual user.
  static async grantPermission(
    db: DatabaseClient,
    documentId: string,
    ownerId: string,
    target: { userId: string },
    permissions: PermissionType[]
  ) {
    return PermissionService.grantPermission(
      db,
      documentId,
      ownerId,
      target,
      permissions
    );
  }

  // Revoke permissions from an individual user.
  static async revokePermission(
    db: DatabaseClient,
    documentId: string,
    ownerId: string,
    target: { userId: string },
    permissions: PermissionType[]
  ) {
    return PermissionService.revokePermission(
      db,
      documentId,
      ownerId,
      target,
      permissions
    );
  }
}
