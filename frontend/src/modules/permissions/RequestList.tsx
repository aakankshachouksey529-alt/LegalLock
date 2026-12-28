
"use client";

import { useState } from "react";

export type AccessRequest = {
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
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function handleReview(
    requestId: string,
    decision: "APPROVED" | "REJECTED"
  ) {
    setProcessingId(requestId);
    setError("");

    try {
      await onReview(requestId, decision);
    } catch {
      setError("Unable to review request. Please try again.");
    } finally {
      setProcessingId(null);
    }
  }

  if (requests.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <div className="mb-3 text-3xl">📄</div>
        <h3 className="font-semibold text-slate-800">
          No access requests
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          New access requests will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {requests.map((request) => {
        const isPending = request.status === "PENDING";
        const isProcessing = processingId === request.id;

        return (
          <article
            key={request.id}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-cyan-300"
          >
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-slate-900">
                    {request.document_name ||
                      `Document #${request.document_id}`}
                  </h3>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      request.status === "PENDING"
                        ? "bg-amber-100 text-amber-700"
                        : request.status === "APPROVED"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {request.status}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-medium uppercase text-slate-400">
                      Requester
                    </p>
                    <p className="mt-1 break-all text-slate-700">
                      {request.requester_id}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium uppercase text-slate-400">
                      Access requested
                    </p>
                    <p className="mt-1 font-medium text-slate-700">
                      {request.request_type === "VIEW_DOWNLOAD"
                        ? "View & Download"
                        : "Modify"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium uppercase text-slate-400">
                      Document ID
                    </p>
                    <p className="mt-1 text-slate-700">
                      #{request.document_id}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium uppercase text-slate-400">
                      Requested on
                    </p>
                    <p className="mt-1 text-slate-700">
                      {request.created_at
                        ? new Date(request.created_at).toLocaleString()
                        : "Not available"}
                    </p>
                  </div>
                </div>
              </div>

              {isPending && (
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() =>
                      handleReview(request.id, "APPROVED")
                    }
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {isProcessing ? "Processing..." : "Approve"}
                  </button>

                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() =>
                      handleReview(request.id, "REJECTED")
                    }
                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
