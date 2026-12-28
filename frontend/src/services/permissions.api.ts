
const API_BASE_URL = "/api/v1";

export type PermissionAction =
  | "VIEW"
  | "DOWNLOAD"
  | "MODIFY"
  | "SHARE";

export type AccessRequestType = "VIEW_DOWNLOAD" | "MODIFY";

export type PermissionDecision = "APPROVED" | "REJECTED";

// Check whether the authenticated user has permission.
export async function checkPermission(
  documentId: number,
  action: PermissionAction
) {
  const response = await fetch(`${API_BASE_URL}/permissions/check`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      document_id: String(documentId),
      action,
    }),
  });

  if (!response.ok) {
    throw new Error("Permission check failed");
  }

  return response.json();
}

// Submit an access request.
export async function submitAccessRequest(
  documentId: number,
  requestType: AccessRequestType
) {
  const response = await fetch(
    `${API_BASE_URL}/permissions/documents/${documentId}/requests`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestType }),
    }
  );

  if (!response.ok) {
    throw new Error("Access request submission failed");
  }

  return response.json();
}

// Fetch pending requests for the authenticated document owner.
export async function getPendingRequests() {
  const response = await fetch(
    `${API_BASE_URL}/permissions/requests/pending`,
    {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    }
  );

  if (!response.ok) {
    throw new Error("Fetching pending requests failed");
  }

  return response.json();
}

// Approve or reject an access request.
export async function reviewAccessRequest(
  requestId: string,
  decision: PermissionDecision
) {
  const response = await fetch(
    `${API_BASE_URL}/permissions/requests/${requestId}/review`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision }),
    }
  );

  if (!response.ok) {
    throw new Error("Access request review failed");
  }

  return response.json();
}

// Grant permissions to an individual user.
export async function grantPermissions(
  documentId: number,
  userId: string,
  permissions: PermissionAction[]
) {
  const response = await fetch(
    `${API_BASE_URL}/permissions/documents/${documentId}/permissions`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        target: { userId },
        permissions,
      }),
    }
  );

  if (!response.ok) {
    throw new Error("Granting permissions failed");
  }

  return response.json();
}

// Revoke permissions from an individual user.
export async function revokePermissions(
  documentId: number,
  userId: string,
  permissions: PermissionAction[]
) {
  const response = await fetch(
    `${API_BASE_URL}/permissions/documents/${documentId}/permissions/revoke`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        target: { userId },
        permissions,
      }),
    }
  );

  if (!response.ok) {
    throw new Error("Revoking permissions failed");
  }

  return response.json();
}

