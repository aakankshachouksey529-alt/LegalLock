
"use client";

import { useState } from "react";

type Permission = "VIEW" | "DOWNLOAD" | "MODIFY" | "SHARE";

type PermissionEditorProps = {
  documentId: number;
  onSave: (userId: string, permissions: Permission[]) => Promise<void>;
  onRevoke: (userId: string, permissions: Permission[]) => Promise<void>;
};

const ALL_PERMISSIONS: Permission[] = [
  "VIEW",
  "DOWNLOAD",
  "MODIFY",
  "SHARE",
];

export default function PermissionEditor({
  documentId,
  onSave,
  onRevoke,
}: PermissionEditorProps) {
  const [userId, setUserId] = useState("");
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  function togglePermission(permission: Permission) {
    setPermissions((current) =>
      current.includes(permission)
        ? current.filter((item) => item !== permission)
        : [...current, permission]
    );
  }

  async function handleAction(action: "GRANT" | "REVOKE") {
    const trimmedUserId = userId.trim();

    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (!uuidRegex.test(trimmedUserId)) {
      setIsError(true);
      setMessage("Enter a valid user UUID.");
      return;
    }

    if (permissions.length === 0) {
      setIsError(true);
      setMessage("Select at least one permission.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");
      setIsError(false);

      if (action === "GRANT") {
        await onSave(trimmedUserId, permissions);
        setMessage("Permissions granted successfully.");
        setUserId("");
        setPermissions([]);
      } else {
        await onRevoke(trimmedUserId, permissions);
        setMessage("Selected permissions revoked successfully.");
      }
    } catch (error) {
      setIsError(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "Operation failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void handleAction("GRANT");
      }}
      className="space-y-5 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
    >
      <div>
        <h2 className="text-lg font-semibold text-gray-900">
          Manage Document Permissions
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Grant or revoke access for an individual user.
        </p>

        <p className="mt-3 text-sm font-medium text-gray-700">
          Document ID: {documentId}
        </p>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="targetUserId"
          className="block text-sm font-medium text-gray-700"
        >
          Target User UUID
        </label>

        <input
          id="targetUserId"
          type="text"
          value={userId}
          onChange={(event) => setUserId(event.target.value)}
          placeholder="Enter target user UUID"
          disabled={loading}
          required
          className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500 disabled:opacity-50"
        />
      </div>

      <div className="space-y-3">
        <p className="text-sm font-medium text-gray-700">
          Select Permissions
        </p>

        {ALL_PERMISSIONS.map((permission) => (
          <label
            key={permission}
            className="flex cursor-pointer items-center gap-3 text-sm text-gray-700"
          >
            <input
              type="checkbox"
              checked={permissions.includes(permission)}
              onChange={() => togglePermission(permission)}
              disabled={loading}
              className="h-4 w-4 accent-blue-600"
            />
            {permission}
          </label>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Processing..." : "Grant Permissions"}
        </button>

        <button
          type="button"
          onClick={() => void handleAction("REVOKE")}
          disabled={loading}
          className="rounded-lg border border-red-300 px-5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Revoke Selected
        </button>
      </div>

      {message && (
        <p
          role={isError ? "alert" : "status"}
          className={`text-sm ${
            isError ? "text-red-600" : "text-green-700"
          }`}
        >
          {message}
        </p>
      )}
    </form>
  );
}
