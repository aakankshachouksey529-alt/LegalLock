"use client";

import { useParams } from "next/navigation";
import PermissionEditor from "@/modules/permissions/PermissionEditor";
import { grantPermissions } from "@/services/permissions.api";

export default function DocumentPermissionsPage() {
  const params = useParams();
  const documentId = Number(params.id);

  async function handleSave(userId: string, permissions: ("VIEW" | "DOWNLOAD" | "MODIFY" | "SHARE")[]) {
    await grantPermissions(documentId, userId, permissions);
  }

  if (!Number.isInteger(documentId) || documentId <= 0) {
    return <p>Invalid document ID.</p>;
  }

  return (
    <main className="space-y-6 p-6">
      <h1 className="text-2xl font-bold">Document Access Management</h1>
      <PermissionEditor
        documentId={documentId}
        onSave={handleSave}
      />
    </main>
  );
}
