import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";
import { Pool } from "pg";
import { authenticate, requireAdmin } from "../../middleware/auth.middleware";
import { officerIdSchema } from "./identity.validation";
import { submitOfficerId, verifyFaceImages } from "./identity.service";

const router = Router();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const allowedDocs: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf"
};

const documentUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      const folder = path.resolve("uploads/officer-ids");
      fs.mkdirSync(folder, { recursive: true });
      cb(null, folder);
    },
    filename: (_req, file, cb) => {
      cb(null, `${randomUUID()}${allowedDocs[file.mimetype] || ".bin"}`);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!allowedDocs[file.mimetype]) {
      return cb(new Error("Only JPG, PNG, WebP or PDF documents are allowed"));
    }
    cb(null, true);
  }
});

const faceUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 2 },
  fileFilter: (_req, file, cb) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return cb(new Error("Face images must be JPG, PNG or WebP"));
    }
    cb(null, true);
  }
});

router.post(
  "/officer-id",
  authenticate,
  documentUpload.single("document"),
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "Officer ID document is required" });
    }

    const parsed = officerIdSchema.safeParse(req.body);
    if (!parsed.success) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: parsed.error.issues });
    }

    try {
      const identity = await submitOfficerId({
        userId: req.user!.id,
        officerIdNumber: parsed.data.officer_id_number,
        documentPath: req.file.path
      });

      return res.status(201).json({
        message: "Officer ID submitted for review",
        identity
      });
    } catch (error: any) {
      fs.unlinkSync(req.file.path);
      if (error.code === "23505") {
        return res.status(409).json({ error: "Officer ID number already registered" });
      }
      console.error("Officer ID error:", error.message);
      return res.status(500).json({ error: "Officer ID submission failed" });
    }
  }
);

router.post(
  "/face-verification",
  authenticate,
  faceUpload.fields([
    { name: "file1", maxCount: 1 },
    { name: "file2", maxCount: 1 }
  ]),
  async (req, res) => {
    const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
    const reference = files?.file1?.[0];
    const comparison = files?.file2?.[0];

    if (!reference || !comparison) {
      return res.status(400).json({
        error: "Upload both file1 (reference) and file2 (live comparison)"
      });
    }

    try {
      const result = await verifyFaceImages(
        req.user!.id,
        reference.buffer,
        comparison.buffer,
        reference.mimetype,
        comparison.mimetype
      );
      return res.json(result);
    } catch (error: any) {
      console.error("Face verification error:", error.message);
      return res.status(400).json({ error: error.message || "Face verification failed" });
    }
  }
);

router.get("/status", authenticate, async (req, res) => {
  try {
    const identity = await pool.query(
      `SELECT id, officer_id_number, verification_status,
              rejection_reason, verified_at, created_at, updated_at
       FROM public.officer_identities WHERE user_id = $1`,
      [req.user!.id]
    );

    const face = await pool.query(
      `SELECT verification_status, confidence_score, failure_reason, created_at
       FROM public.face_verifications
       WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
      [req.user!.id]
    );

    return res.json({
      officer_identity: identity.rows[0] || null,
      latest_face_verification: face.rows[0] || null
    });
  } catch (error: any) {
    console.error("Status error:", error.message);
    return res.status(500).json({ error: "Could not fetch verification status" });
  }
});

router.post(
  "/admin/:identityId/decision",
  authenticate,
  requireAdmin,
  async (req, res) => {
    const schema = zDecisionSchema.safeParse(req.body);
    if (!schema.success) {
      return res.status(400).json({ error: schema.error.issues });
    }

    try {
      const result = await pool.query(
        `UPDATE public.officer_identities
         SET verification_status = $1,
             verified_by = $2,
             verified_at = CASE WHEN $1 = 'approved' THEN NOW() ELSE NULL END,
             rejection_reason = $3,
             updated_at = NOW()
         WHERE id = $4
         RETURNING id, user_id, verification_status, rejection_reason, verified_at`,
        [
          schema.data.decision,
          req.user!.id,
          schema.data.decision === "rejected" ? schema.data.reason : null,
          req.params.identityId
        ]
      );

      if (!result.rows[0]) {
        return res.status(404).json({ error: "Officer identity not found" });
      }

      return res.json({ message: "Decision saved", identity: result.rows[0] });
    } catch (error: any) {
      console.error("Admin decision error:", error.message);
      return res.status(500).json({ error: "Could not save admin decision" });
    }
  }
);

const zDecisionSchema = require("zod").z.object({
  decision: require("zod").z.enum(["approved", "rejected"]),
  reason: require("zod").z.string().max(500).optional()
}).refine(
  (data: any) => data.decision !== "rejected" || !!data.reason?.trim(),
  { message: "A reason is required when rejecting an ID" }
);

export default router;
