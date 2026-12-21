"use client";

import { useState, FormEvent } from "react";
import { submitOfficerId } from "@/services/identity.api";

export default function OfficerIdForm() {
  const [officerId, setOfficerId] = useState("");
  const [document, setDocument] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!officerId.trim() || !document) {
      setError("Please enter your Officer ID and select a document.");
      return;
    }

    if (document.size > 5 * 1024 * 1024) {
      setError("The document must be 5 MB or smaller.");
      return;
    }

    setLoading(true);

    try {
      const result = await submitOfficerId(officerId.trim(), document);
      setMessage(result.message || "Submission received.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to submit your details."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel">
      <h2>Officer ID Verification</h2>
      <p className="muted">
        Enter your Officer ID and select the relevant document for review.
      </p>

      <form onSubmit={handleSubmit}>
        <label htmlFor="officerId">Officer ID Number</label>
        <input
          id="officerId"
          value={officerId}
          onChange={(event) => setOfficerId(event.target.value)}
          placeholder="Enter Officer ID"
          maxLength={100}
          required
        />

        <label htmlFor="officerDocument">Officer ID Document</label>
        <input
          id="officerDocument"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          onChange={(event) =>
            setDocument(event.target.files?.[0] || null)
          }
          required
        />

        <p className="hint">Maximum file size: 5 MB.</p>

        <button type="submit" disabled={loading}>
          {loading ? "Submitting..." : "Submit Officer ID"}
        </button>
      </form>

      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}
    </section>
  );
}
