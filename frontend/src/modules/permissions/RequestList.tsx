
"use client";

import { useState } from "react";

type AccessRequest = {
  id: string;
  document_id: number;
  document_name?: string;
  requester_id: string;
  request_type: "VIEW_DOWNLOAD" | "MODIFY";
  status: "PENDING" | "APPROVED" | "REJECTED";
  created_at?: string;
};

type RequestListProps = {
  requests: AccessRequest[];
  onReview: (
    requestId: string,
    decision: "APPROVED" | "REJECTED"
  ) => Promise<void>;
};

export default function RequestList({
  requests,
  onReview,
}: RequestListProps) {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function handleReview(
    requestId: string,
    decision: "APPROVED" | "REJECTED"
  ) {
    try {
      setLoadingId(requestId);
      setError("");

      await onReview(requestId, decision);
    } catch {
      setError("Unable to review access request. Please try again.");
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      {requests.length === 0 ? (
        <p className="text-sm text-gray-500">
          No access requests found.
        </p>
      ) : (
        requests.map((request) => (
          <div
            key={request.id}
            className="space-y-2 rounded-lg border p-4"
          >
            <p>
              <strong>Document:</strong>{" "}
              {request.document_name || `#${request.document_id}`}
            </p>

            <p>
              <strong>Requester:</strong> {request.requester_id}
            </p>

            <p>
              <strong>Access:</strong>{" "}
              {request.request_type === "VIEW_DOWNLOAD"
                ? "Preview & Download"
                : "Modify"}
            </p>

            <p>
              <strong>Status:</strong> {request.status}
            </p>

            {request.created_at && (
              <p>
                <strong>Requested:</strong>{" "}
                {new Date(request.created_at).toLocaleString()}
              </p>
            )}

            {request.status === "PENDING" && (
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={loadingId !== null}
                  onClick={() =>
                    handleReview(request.id, "APPROVED")
                  }
                  className="rounded bg-green-600 px-3 py-2 text-white disabled:opacity-50"
                >
                  {loadingId === request.id ? "Processing..." : "Approve"}
                </button>

                <button
                  type="button"
                  disabled={loadingId !== null}
                  onClick={() =>
                    handleReview(request.id, "REJECTED")
                  }
                  className="rounded bg-red-600 px-3 py-2 text-white disabled:opacity-50"
                >
                  {loadingId === request.id ? "Processing..." : "Reject"}
                </button>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
