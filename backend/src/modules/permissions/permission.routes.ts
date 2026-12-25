
import { Request, Router } from "express";
import { PermissionController } from "./permission.controller";

const router = Router();

interface AuthenticatedRequest extends Request {
  auth?: {
    sub: string;
    sid: string;
    role: "officer" | "lawyer";
  };
}

function getAuthenticatedUserId(req: Request): string | null {
  const auth = (req as AuthenticatedRequest).auth;

  if (!auth || typeof auth.sub !== "string" || !auth.sub.trim()) {
    return null;
  }

  return auth.sub;
}

// 1. Check document permission
router.post("/check", async (req, res, next) => {
  try {
    const userId = getAuthenticatedUserId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const { document_id, action } = req.body;

    const result = await PermissionController.checkPermission(
      req.app.locals.db,
      {
        userId,
        documentId: Number(document_id),
        permission: action,
      }
    );

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

// 2. Get pending access requests for authenticated owner
router.get("/requests/pending", async (req, res, next) => {
  try {
    const ownerId = getAuthenticatedUserId(req);

    if (!ownerId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const result = await PermissionController.getPendingRequests(
      req.app.locals.db,
      ownerId
    );

    return res.status(result.success ? 200 : 400).json(result);
  } catch (error) {
    next(error);
  }
});

// 3. Submit access request
router.post("/documents/:id/requests", async (req, res, next) => {
  try {
    const requesterId = getAuthenticatedUserId(req);

    if (!requesterId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const { requestType } = req.body;

    const result = await PermissionController.createAccessRequest(
      req.app.locals.db,
      requesterId,
      Number(req.params.id),
      requestType
    );

    return res.status(result.success ? 201 : 400).json(result);
  } catch (error) {
    next(error);
  }
});

// 4. Approve or reject access request
router.patch("/requests/:id/review", async (req, res, next) => {
  try {
    const reviewerId = getAuthenticatedUserId(req);

    if (!reviewerId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const { decision } = req.body;

    const result = await PermissionController.reviewAccessRequest(
      req.app.locals.db,
      req.params.id,
      reviewerId,
      decision
    );

    return res.status(result.success ? 200 : 400).json(result);
  } catch (error) {
    next(error);
  }
});

// 5. Grant permissions to an individual user
router.post("/documents/:id/permissions", async (req, res, next) => {
  try {
    const ownerId = getAuthenticatedUserId(req);

    if (!ownerId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const { target, permissions } = req.body;

    const result = await PermissionController.grantPermission(
      req.app.locals.db,
      Number(req.params.id),
      ownerId,
      target,
      permissions
    );

    return res.status(result.success ? 201 : 400).json(result);
  } catch (error) {
    next(error);
  }
});

// 6. Revoke permissions from an individual user
router.patch("/documents/:id/permissions/revoke", async (req, res, next) => {
  try {
    const ownerId = getAuthenticatedUserId(req);

    if (!ownerId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const { target, permissions } = req.body;

    const result = await PermissionController.revokePermission(
      req.app.locals.db,
      Number(req.params.id),
      ownerId,
      target,
      permissions
    );

    return res.status(result.success ? 200 : 400).json(result);
  } catch (error) {
    next(error);
  }
});

export default router;
