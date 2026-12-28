"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DocumentsPage() {
  const [documentId, setDocumentId] = useState("");
  const router = useRouter();

  function openPermissions(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const id = documentId.trim();

    if (!/^[1-9]\d*$/.test(id)) {
      alert("Please enter a valid Document ID");
      return;
    }

    router.push(`/documents/${encodeURIComponent(id)}/permissions`);
  }

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-semibold uppercase tracking-widest text-cyan-700">
          LegalLock / Document Management
        </p>

        <h1 className="mt-3 text-3xl font-bold text-slate-900">
          Documents
        </h1>

        <p className="mt-2 text-slate-500">
          Manage document permissions and access requests.
        </p>

        <section className="mt-8 max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">
            Manage Document Permissions
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Enter the Document ID to manage its access permissions.
          </p>

          <form onSubmit={openPermissions} className="mt-6 space-y-4">
            <label className="block text-sm font-semibold text-slate-700">
              Document ID
            </label>

            <input
              value={documentId}
              onChange={(e) => setDocumentId(e.target.value)}
              placeholder="Enter Document ID"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
            />

            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-6 py-3 font-semibold text-white hover:bg-cyan-800"
            >
              Manage Permissions
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
