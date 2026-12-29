
import { Router, Request, Response } from "express";
import { PermissionController } from "./permission.controller";
import { PermissionType } from "./permission.service";
import { AccessRequestType } from "./access-request.service";

const router = Router();

type AuthenticatedRequest = Request & {
  auth?: {
    sub?: string;
  };
};

function getAuthenticatedUserId(req: Request): string | null {
  const authReq = req as AuthenticatedRequest;
  return authReq.auth?.sub ?? null;
}

function getDatabase(req: Request) {
  return req.app.locals.db;
}

// Safely get a single route parameter.
function getSingleParam(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

// Check permission.
router.post("/check", async (req: Request, res: Response) => {
  try {
    const userId = getAuthenticatedUserId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const { document_id, action } = req.body;

    const allowedActions: PermissionType[] = [
      "VIEW",
      "DOWNLOAD",
      "MODIFY",
      "SHARE",
    ];

    if (
      typeof document_id !== "string" ||
      !/^[1-9]\d*$/.test(document_id) ||
      !allowedActions.includes(action)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid permission check details",
      });
    }

    const result = await PermissionController.checkPermission(
      getDatabase(req),
      {
        userId,
        documentId: document_id,
        permission: action,
      }
    );

    return res.status(200).json(result);
  } catch (error) {
    console.error("Permission check error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to check permission",
    });
  }
});

// Get pending requests.
router.get("/requests/pending", async (req: Request, res: Response) => {
  try {
    const ownerId = getAuthenticatedUserId(req);

    if (!ownerId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const result = await PermissionController.getPendingRequests(
      getDatabase(req),
      ownerId
    );

    return res.status(200).json(result);
  } catch (error) {
    console.error("Pending requests error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch pending requests",
    });
  }
});

// Submit an access request.
router.post("/documents/:id/requests", async (req: Request, res: Response) => {
  try {
    const requesterId = getAuthenticatedUserId(req);

    if (!requesterId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const documentId = getSingleParam(req.params.id);
    const { requestType } = req.body;

    const allowedTypes: AccessRequestType[] = [
      "VIEW_DOWNLOAD",
      "MODIFY",
    ];

    if (
      !documentId ||
      !/^[1-9]\d*$/.test(documentId) ||
      !allowedTypes.includes(requestType)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid access request details",
      });
    }

    const result = await PermissionController.createAccessRequest(
      getDatabase(req),
      requesterId,
      documentId,
      requestType
    );

    return res.status(result.success ? 201 : 400).json(result);
  } catch (error) {
    console.error("Create access request error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit access request",
    });
  }
});

// Review an access request.
router.patch("/requests/:id/review", async (req: Request, res: Response) => {
  try {
    const reviewerId = getAuthenticatedUserId(req);

    if (!reviewerId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const requestId = getSingleParam(req.params.id);
    const { decision } = req.body;

    if (
      !requestId ||
      !/^[0-9a-fA-F-]{36}$/.test(requestId) ||
      !["APPROVED", "REJECTED"].includes(decision)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid review details",
      });
    }

    const result = await PermissionController.reviewAccessRequest(
      getDatabase(req),
      requestId,
      reviewerId,
      decision
    );

    return res.status(result.success ? 200 : 400).json(result);
  } catch (error) {
    console.error("Review access request error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to review access request",
    });
  }
});

// Grant permissions.
router.post(
  "/documents/:id/permissions",
  async (req: Request, res: Response) => {
    try {
      const ownerId = getAuthenticatedUserId(req);

      if (!ownerId) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      const documentId = getSingleParam(req.params.id);
      const { target, permissions } = req.body;

      if (
        !documentId ||
        !/^[1-9]\d*$/.test(documentId) ||
        !target ||
        !Array.isArray(permissions)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid permission details",
        });
      }

      const result = await PermissionController.grantPermission(
        getDatabase(req),
        documentId,
        ownerId,
        target,
        permissions
      );

      return res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error("Grant permission error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to grant permissions",
      });
    }
  }
);

// Revoke permissions.
router.patch(
  "/documents/:id/permissions/revoke",
  async (req: Request, res: Response) => {
    try {
      const ownerId = getAuthenticatedUserId(req);

      if (!ownerId) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      const documentId = getSingleParam(req.params.id);
      const { target, permissions } = req.body;

      if (
        !documentId ||
        !/^[1-9]\d*$/.test(documentId) ||
        !target ||
        !Array.isArray(permissions)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid permission details",
        });
      }

      const result = await PermissionController.revokePermission(
        getDatabase(req),
        documentId,
        ownerId,
        target,
        permissions
      );

      return res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error("Revoke permission error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to revoke permissions",
      });
    }
  }
);

export default router;
