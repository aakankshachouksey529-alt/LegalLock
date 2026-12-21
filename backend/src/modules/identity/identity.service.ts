import axios from "axios";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const FACE_SERVICE_URL =
  process.env.FACE_SERVICE_URL || "http://127.0.0.1:8001";

interface OfficerIdSubmission {
  userId: string;
  officerIdNumber: string;
  documentPath: string;
}

interface FaceServiceResult {
  success: boolean;
  verified: boolean;
  model?: string;
  message?: string;
  match_score?: number;
  distance?: number;
  threshold?: number;
}

export async function submitOfficerId(input: OfficerIdSubmission) {
  const result = await pool.query(
    `INSERT INTO public.officer_identities
      (user_id, officer_id_number, id_document_path, verification_status)
     VALUES ($1, $2, $3, 'pending')
     ON CONFLICT (user_id)
     DO UPDATE SET
       officer_id_number = EXCLUDED.officer_id_number,
       id_document_path = EXCLUDED.id_document_path,
       verification_status = 'pending',
       rejection_reason = NULL,
       verified_by = NULL,
       verified_at = NULL,
       updated_at = NOW()
     RETURNING id, user_id, officer_id_number,
               verification_status, created_at, updated_at`,
    [input.userId, input.officerIdNumber, input.documentPath]
  );

  return result.rows[0];
}

export async function getOfficerVerification(userId: string) {
  const result = await pool.query(
    `SELECT id, officer_id_number, verification_status,
            rejection_reason, verified_at, created_at, updated_at
     FROM public.officer_identities
     WHERE user_id = $1`,
    [userId]
  );

  return result.rows[0] ?? null;
}

export async function verifyFaceImages(
  userId: string,
  referenceImage: Buffer,
  comparisonImage: Buffer,
  referenceMimeType: string,
  comparisonMimeType: string
) {
  const form = new FormData();

  form.append(
    "file1",
    new Blob([new Uint8Array(referenceImage)], {
      type: referenceMimeType,
    }),
    "reference"
  );

  form.append(
    "file2",
    new Blob([new Uint8Array(comparisonImage)], {
      type: comparisonMimeType,
    }),
    "comparison"
  );

  const response = await axios.post<FaceServiceResult>(
    `${FACE_SERVICE_URL}/verify-face`,
    form,
    { timeout: 120000 }
  );

  const faceResult = response.data;

  if (
    !faceResult.success ||
    typeof faceResult.verified !== "boolean" ||
    typeof faceResult.match_score !== "number" ||
    !Number.isFinite(faceResult.match_score) ||
    faceResult.match_score < 0 ||
    faceResult.match_score > 100
  ) {
    throw new Error("Face verification service returned invalid results");
  }

  const identity = await pool.query(
    `SELECT id
     FROM public.officer_identities
     WHERE user_id = $1`,
    [userId]
  );

  if (!identity.rows[0]) {
    throw new Error("Officer identity not found. Submit Officer ID first.");
  }

  const status = faceResult.verified ? "verified" : "failed";

  const result = await pool.query(
    `INSERT INTO public.face_verifications
      (user_id, officer_identity_id, verification_status,
       confidence_score, failure_reason)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, user_id, officer_identity_id,
               verification_status, confidence_score,
               failure_reason, created_at`,
    [
      userId,
      identity.rows[0].id,
      status,
      faceResult.match_score,
      faceResult.verified
        ? null
        : (faceResult.message || "Face comparison did not match"),
    ]
  );

  return {
    verification: result.rows[0],
    faceResult: {
      verified: faceResult.verified,
      model: faceResult.model,
      message: faceResult.message,
      match_score: faceResult.match_score,
      distance: faceResult.distance,
      threshold: faceResult.threshold,
    },
  };
}
