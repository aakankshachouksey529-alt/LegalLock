import { z } from "zod";

export const officerIdSchema = z.object({
  officer_id_number: z.string()
    .trim()
    .min(1, "Officer ID number is required")
    .max(100, "Officer ID number is too long"),
});

export const officerVerificationStatusSchema = z.enum([
  "pending",
  "approved",
  "rejected",
]);

export const faceVerificationStatusSchema = z.enum([
  "pending",
  "verified",
  "failed",
]);

export type OfficerIdInput = z.infer<typeof officerIdSchema>;
export type OfficerVerificationStatus =
  z.infer<typeof officerVerificationStatusSchema>;
export type FaceVerificationStatus =
  z.infer<typeof faceVerificationStatusSchema>;
