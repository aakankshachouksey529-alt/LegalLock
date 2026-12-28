
"use client";

import { useCallback, useEffect, useState } from "react";
import RequestList, {
  type AccessRequest,
} from "@/modules/permissions/RequestList";

import {
  getPendingRequests,
  reviewAccessRequest,
} from "@/services/permissions.api";

export default function RequestsPage() {
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getPendingRequests();

      if (!response.success) {
        throw new Error("Unable to fetch access requests.");
      }

      setRequests(response.data ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading requests."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const handleReview = async (
    requestId: string,
    decision: "APPROVED" | "REJECTED"
  ) => {
    const response = await reviewAccessRequest(requestId, decision);

    if (!response.success) {
      throw new Error("Unable to review this request.");
    }

    await fetchRequests();
  };

  useEffect(() => {
    void fetchRequests();
  }, [fetchRequests]);

  const pendingCount = requests.filter(
    (request) => request.status === "PENDING"
  ).length;

  const approvedCount = requests.filter(
    (request) => request.status === "APPROVED"
  ).length;

  const rejectedCount = requests.filter(
    (request) => request.status === "REJECTED"
  ).length;

  return (
    <div className="ll-shell">
      <aside className="ll-sidebar">
        <div className="ll-brand">
          <div className="ll-brand-icon">L</div>
          <div>
            <h2>LegalLock</h2>
            <span>SECURE DOCUMENT SYSTEM</span>
          </div>
        </div>

        <div className="ll-nav-label">WORKSPACE</div>

        <nav className="ll-nav">
          <a href="/documents" className="ll-nav-link">
            <span>▤</span> Documents
          </a>

          <a href="/requests" className="ll-nav-link active">
            <span>▣</span> Access Requests
          </a>
        </nav>

        <div className="ll-sidebar-bottom">
          <span className="ll-security-dot" />
          Secure Access Control
        </div>
      </aside>

      <div className="ll-main">
        <header className="ll-topbar">
          <span>LegalLock / Access Requests</span>
          <span className="ll-topbar-status">
            <span className="ll-security-dot" />
            Security Console
          </span>
        </header>

        <main className="ll-content">
          <div className="ll-heading-row">
            <div>
              <p className="ll-eyebrow">PERMISSIONS MANAGEMENT</p>
              <h1>Access Requests</h1>
              <p className="ll-subtitle">
                Review and manage requests for access to your documents.
              </p>
            </div>

            <button
              className="ll-refresh"
              onClick={() => void fetchRequests()}
              disabled={loading}
            >
              {loading ? "Refreshing..." : "↻ Refresh"}
            </button>
          </div>

          <section className="ll-stats">
            <div className="ll-stat-card">
              <span>Total Requests</span>
              <strong>{requests.length}</strong>
            </div>

            <div className="ll-stat-card">
              <span>Pending</span>
              <strong>{pendingCount}</strong>
            </div>

            <div className="ll-stat-card">
              <span>Approved</span>
              <strong>{approvedCount}</strong>
            </div>

            <div className="ll-stat-card">
              <span>Rejected</span>
              <strong>{rejectedCount}</strong>
            </div>
          </section>

          <section className="ll-request-section">
            <div className="ll-section-heading">
              <div>
                <h2>Request Queue</h2>
                <p>Review document access requests.</p>
              </div>

              <span className="ll-count">
                {pendingCount} Pending
              </span>
            </div>

            {loading ? (
              <div className="ll-state">
                <div className="ll-loader" />
                <p>Loading access requests...</p>
              </div>
            ) : error ? (
              <div className="ll-error">
                <h3>Unable to load requests</h3>
                <p>{error}</p>

                <button
                  className="ll-refresh"
                  style={{ marginTop: 14 }}
                  onClick={() => void fetchRequests()}
                >
                  Try again
                </button>
              </div>
            ) : (
              <RequestList
                requests={requests}
                onReview={handleReview}
              />
            )}
          </section>

          <div className="ll-footer">
            LEGALLOCK · SECURE DIGITAL DOCUMENT MANAGEMENT · ACCESS CONTROL
          </div>
        </main>
      </div>
    </div>
  );
}
