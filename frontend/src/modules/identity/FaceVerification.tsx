"use client";

import { useState, FormEvent } from "react";
import { submitFaceVerification } from "@/services/identity.api";

export default function FaceVerification() {
  const [reference, setReference] = useState<File | null>(null);
  const [comparison, setComparison] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!reference || !comparison) {
      setError("Please select both images.");
      return;
    }

    if (reference.size > 5 * 1024 * 1024 ||
        comparison.size > 5 * 1024 * 1024) {
      setError("Each image must be 5 MB or smaller.");
      return;
    }

    setLoading(true);

    try {
      const result = await submitFaceVerification(reference, comparison);
      setMessage(result.faceResult?.message || (result.faceResult?.verified ? "Face verification successful." : "Face verification did not match."));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Face verification failed."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel">
      <h2>Face Verification</h2>
      <p className="muted">
        Select the reference photograph and the comparison photograph.
      </p>

      <form onSubmit={handleSubmit}>
        <label htmlFor="referenceImage">Reference Image</label>
        <input
          id="referenceImage"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) =>
            setReference(event.target.files?.[0] || null)
          }
          required
        />

        <label htmlFor="comparisonImage">Comparison Image</label>
        <input
          id="comparisonImage"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) =>
            setComparison(event.target.files?.[0] || null)
          }
          required
        />

        <p className="hint">
          Images are sent to the backend for verification. Do not upload
          photographs without the subject's permission.
        </p>

        <button type="submit" disabled={loading}>
          {loading ? "Verifying..." : "Verify Faces"}
        </button>
      </form>

      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}
    </section>
  );
}
