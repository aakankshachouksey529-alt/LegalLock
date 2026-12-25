
"use client";

import { useCallback, useEffect, useState } from "react";
import RequestList from "@/modules/permissions/RequestList";
import {
  getPendingRequests,
  reviewAccessRequest,
} from "@/services/permissions.api";

type AccessRequest = {
  id: string;
  document_id: number;
  document_name?: string;
  requester_id: string;
  request_type: "VIEW_DOWNLOAD" | "MODIFY";
  status: "PENDING" | "APPROVED" | "REJECTED";
  created_at?: string;
};

export default function RequestsPage() {
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchRequests = useCallback(async () => {
    try {
      setError("");

      const response = await getPendingRequests();

      if (!response.success) {
        throw new Error(
          response.message || "Unable to fetch access requests."
        );
      }

      setRequests(response.data ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load access requests."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  async function handleReview(
    requestId: string,
    decision: "APPROVED" | "REJECTED"
  ) {
    const response = await reviewAccessRequest(requestId, decision);

    if (!response.success) {
      throw new Error(
        response.message || "Unable to review access request."
      );
    }

    await fetchRequests();
  }

  return (
    <main className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Access Requests</h1>
        <p className="text-sm text-gray-500">
          Review requests for documents owned by you.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">
          Loading access requests...
        </p>
      ) : error ? (
        <div>
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>

          <button
            type="button"
            onClick={() => {
              setLoading(true);
              fetchRequests();
            }}
            className="mt-3 rounded bg-blue-600 px-4 py-2 text-white"
          >
            Retry
          </button>
        </div>
      ) : (
        <RequestList
          requests={requests}
          onReview={handleReview}
        />
      )}
    </main>
  );
}
