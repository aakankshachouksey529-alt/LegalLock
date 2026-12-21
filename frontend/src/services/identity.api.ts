const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

async function request<T>(path: string, body: FormData): Promise<T> {
  const token =
    typeof window !== "undefined"
      ? window.sessionStorage.getItem("legallock_token")
      : null;

  const response = await fetch(`${API_BASE}/${path}`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = data.error || data.detail || data.message;
    throw new Error(
      typeof error === "string"
        ? error
        : `Request failed (${response.status})`
    );
  }

  return data as T;
}

export interface IdentityResponse {
  message?: string;
  identity?: {
    id: string;
    verification_status: "pending" | "approved" | "rejected";
  };
}

export interface FaceVerificationResponse {
  verification?: {
    id: string;
    verification_status: "pending" | "verified" | "failed";
  };
  faceResult?: {
    verified: boolean;
    model?: string;
    message?: string;
  };
}

export function submitOfficerId(
  officerIdNumber: string,
  document: File
) {
  const form = new FormData();
  form.append("officer_id_number", officerIdNumber);
  form.append("document", document);

  return request<IdentityResponse>("identity/officer-id", form);
}

export function submitFaceVerification(
  referenceImage: File,
  comparisonImage: File
) {
  const form = new FormData();
  form.append("file1", referenceImage);
  form.append("file2", comparisonImage);

  return request<FaceVerificationResponse>("identity/face-verification", form);
}

// Response from GET /identity/status
export interface VerificationStatusResponse {
  officer_identity: {
    id: string;
    officer_id_number: string;
    verification_status: "pending" | "approved" | "rejected";
    rejection_reason?: string | null;
    verified_at?: string | null;
    created_at?: string;
    updated_at?: string;
  } | null;
  latest_face_verification: {
    verification_status: "pending" | "verified" | "failed";
    confidence_score?: number | null;
    failure_reason?: string | null;
    created_at?: string;
  } | null;
}

export async function getVerificationStatus(): Promise<VerificationStatusResponse> {
  const token =
    typeof window !== "undefined"
      ? window.sessionStorage.getItem("legallock_token")
      : null;

  const response = await fetch(`${API_BASE}/identity/status`, {
    method: "GET",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    cache: "no-store",
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = data.error || data.detail || data.message;
    throw new Error(
      typeof error === "string"
        ? error
        : `Could not fetch verification status (${response.status})`
    );
  }

  return data as VerificationStatusResponse;
}
