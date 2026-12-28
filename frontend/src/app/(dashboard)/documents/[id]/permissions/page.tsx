
"use client";

import { useParams } from "next/navigation";
import PermissionEditor from "@/modules/permissions/PermissionEditor";
import {
  grantPermissions,
  revokePermissions,
  type PermissionAction,
} from "@/services/permissions.api";

export default function DocumentPermissionsPage() {
  const params = useParams();
  const documentId = Number(params.id);

  async function handleSave(
    userId: string,
    permissions: PermissionAction[]
  ) {
    await grantPermissions(documentId, userId, permissions);
  }

  async function handleRevoke(
    userId: string,
    permissions: PermissionAction[]
  ) {
    await revokePermissions(documentId, userId, permissions);
  }

  if (!Number.isInteger(documentId) || documentId <= 0) {
    return <p>Invalid document ID.</p>;
  }

  return (
    <main className="min-h-screen space-y-6 bg-gray-50 p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Document Access Management
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Manage individual user permissions for this document.
        </p>
      </div>

      <PermissionEditor
        documentId={documentId}
        onSave={handleSave}
        onRevoke={handleRevoke}
      />
    </main>
  );
}
