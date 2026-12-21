"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getVerificationStatus,
  type VerificationStatusResponse,
} from "@/services/identity.api";

export default function IdentityStatus() {
  const [status, setStatus] = useState<VerificationStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getVerificationStatus();
      setStatus(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load verification status."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <section className="panel" aria-live="polite">
      <h2>Verification Status</h2>

      {loading && <p className="muted">Loading verification status...</p>}
      {error && <p className="error">{error}</p>}

      {!loading && status && (
        <>
          <p>
            <strong>Officer ID:</strong>{" "}
            {status.officer_identity?.verification_status ?? "Not submitted"}
          </p>
          <p>
            <strong>Face verification:</strong>{" "}
            {status.latest_face_verification?.verification_status ?? "Not submitted"}
          </p>
          {status.officer_identity?.rejection_reason && (
            <p className="error">
              Reason: {status.officer_identity.rejection_reason}
            </p>
          )}
        </>
      )}

      <button type="button" onClick={() => void refresh()} disabled={loading}>
        {loading ? "Refreshing..." : "Refresh status"}
      </button>
    </section>
  );
}
