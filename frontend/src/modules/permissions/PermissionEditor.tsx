
"use client";

import { useState } from "react";

type Permission = "VIEW" | "DOWNLOAD" | "MODIFY" | "SHARE";

type PermissionEditorProps = {
  documentId: number;
  onSave: (userId: string, permissions: Permission[]) => Promise<void>;
};

export default function PermissionEditor({
  documentId,
  onSave,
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

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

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

      await onSave(trimmedUserId, permissions);

      setMessage("Permissions saved successfully.");
      setUserId("");
      setPermissions([]);
    } catch {
      setIsError(true);
      setMessage("Unable to save permissions. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-lg border p-4"
    >
      <h2 className="text-lg font-semibold">
        Manage Document Permissions
      </h2>

      <p className="text-sm text-gray-500">
        Document ID: {documentId}
      </p>

      <input
        type="text"
        value={userId}
        onChange={(event) => setUserId(event.target.value)}
        placeholder="Enter target user UUID"
        disabled={loading}
        required
        className="w-full rounded border p-2 disabled:opacity-50"
      />

      <div className="space-y-2">
        {(["VIEW", "DOWNLOAD", "MODIFY", "SHARE"] as Permission[]).map(
          (permission) => (
            <label key={permission} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={permissions.includes(permission)}
                onChange={() => togglePermission(permission)}
                disabled={loading}
              />
              {permission}
            </label>
          )
        )}
      </div>

      <button
        type="submit"
        disabled={loading}
        className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
      >
        {loading ? "Saving..." : "Save Permissions"}
      </button>

      {message && (
        <p
          role={isError ? "alert" : "status"}
          className={`text-sm ${isError ? "text-red-600" : "text-green-600"}`}
        >
          {message}
        </p>
      )}
    </form>
  );
}
