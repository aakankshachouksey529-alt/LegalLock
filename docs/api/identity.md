# LegalLock Module 5 — Officer ID & Face Verification API

Base URL: `/api/identity`

All endpoints require a valid authenticated Bearer token, except where
the shared application authentication policy is changed.

## 1. Submit Officer ID

- Method: `POST`
- URL: `/api/identity/officer-id`
- Content-Type: `multipart/form-data`
- Authentication: Required

Fields:

| Field | Type | Required |
|---|---|---|
| officer_id_number | string | Yes |
| document | file | Yes |

Allowed document formats: JPG, PNG, WebP and PDF.
Maximum document size: 5 MB.

Success: HTTP 201

The response contains a message and the saved identity record.
New submissions are assigned `pending` status.

Possible errors:

- 400: Missing document or invalid Officer ID input.
- 401: Authentication required or token invalid.
- 409: Officer ID number already registered.
- 500: Submission failed.

## 2. Submit Face Verification

- Method: `POST`
- URL: `/api/identity/face-verification`
- Content-Type: `multipart/form-data`
- Authentication: Required

Fields:

| Field | Type | Required |
|---|---|---|
| file1 | image file | Yes |
| file2 | image file | Yes |

Allowed image formats: JPG, PNG and WebP.
Maximum size: 5 MB per file.

The backend forwards both images to the Python face service.
The service response is validated before a face-verification record is saved.

Success: HTTP 200

The response includes the verification record and face comparison result.

Possible errors:

- 400: Missing files, invalid images or verification failure.
- 401: Authentication required or token invalid.
- 500: Unexpected server failure.

A face match does not independently establish the authenticity of a
government-issued Officer ID.

## 3. Get Verification Status

- Method: `GET`
- URL: `/api/identity/status`
- Authentication: Required

No request body is required.

Success: HTTP 200

Example response shape:

```json
{
  "officer_identity": {
    "id": "identity-id",
    "officer_id_number": "masked-or-test-value",
    "verification_status": "pending",
    "rejection_reason": null,
    "verified_at": null
  },
  "latest_face_verification": {
    "verification_status": "verified",
    "confidence_score": 95,
    "failure_reason": null
  }
}
```

Either object may be `null` if no corresponding record exists.

Possible errors:

- 401: Authentication required or token invalid.
- 500: Could not fetch verification status.

## 4. Reviewer Decision

- Method: `POST`
- URL: `/api/identity/admin/:identityId/decision`
- Authentication: Required, plus the current `requireAdmin` middleware.

Request JSON:

```json
{
  "decision": "approved",
  "reason": "Optional reason"
}
```

Allowed decisions: `approved`, `rejected`.

A reason is required for a rejection.

Possible responses:

- 200: Decision saved.
- 400: Invalid decision or missing rejection reason.
- 401: Authentication required.
- 403: Current middleware does not authorize the caller.
- 404: Officer identity not found.
- 500: Decision could not be saved.

The current route uses `requireAdmin`. Confirm the reviewer role and
authorization policy with the integration team before changing it.

## Status values

Officer identity:
- `pending`
- `approved`
- `rejected`

Face verification:
- `pending`
- `verified`
- `failed`

## Integration notes

- User identity is taken from the authenticated request, not the browser body.
- Lawyer accounts do not require Officer ID verification.
- Government ID validation remains pending/manual unless an official
  verification provider is integrated.
- The frontend reads the token from `sessionStorage` key `legallock_token`.
- Configure `NEXT_PUBLIC_API_BASE_URL` to point to the backend API.
