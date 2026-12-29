
# Permissions & Access Requests API

## 1. Overview

This module manages individual user permissions for legal and investigation documents. It also allows users to request access and document owners to approve or reject those requests.

Department-level sharing is not included in this module.

## 2. Supported Permissions

| Permission | Description |
|---|---|
| VIEW | Allows document viewing |
| DOWNLOAD | Allows document downloading |
| MODIFY | Allows document modification |
| SHARE | Allows permission sharing |

## 3. API Base Path

`/api/v1/permissions`

## 4. API Endpoints

### 4.1 Check Document Permission

**Method:** POST

**Endpoint:** `/check`

**Request Body:**
```json
{
  "document_id": "1",
  "action": "DOWNLOAD"
}
```

**Purpose:** Checks whether the authenticated user has permission to perform the requested action.

**Response:**
```json
{
  "allowed": true,
  "document_id": "1",
  "action": "DOWNLOAD"
}
```

### 4.2 Get Pending Access Requests

**Method:** GET

**Endpoint:** `/requests/pending`

**Purpose:** Retrieves pending access requests for documents owned by the authenticated user.

### 4.3 Submit Access Request

**Method:** POST

**Endpoint:** `/documents/:id/requests`

**Request Body:**
```json
{
  "requestType": "VIEW_DOWNLOAD"
}
```

**Supported Request Types:**
- `VIEW_DOWNLOAD`
- `MODIFY`

**Purpose:** Allows a user to request viewing/downloading or modification access.

### 4.4 Review Access Request

**Method:** PATCH

**Endpoint:** `/requests/:id/review`

**Request Body:**
```json
{
  "decision": "APPROVED"
}
```

**Supported Decisions:**
- `APPROVED`
- `REJECTED`

**Purpose:** Allows the document owner to approve or reject an access request.

**Approval Rules:**
- VIEW_DOWNLOAD grants VIEW and DOWNLOAD.
- MODIFY grants MODIFY only.
- REJECTED requests do not grant permissions.

### 4.5 Grant Document Permissions

**Method:** POST

**Endpoint:** `/documents/:id/permissions`

**Request Body:**
```json
{
  "target": {
    "userId": "target-user-uuid"
  },
  "permissions": ["VIEW", "DOWNLOAD"]
}
```

**Purpose:** Allows the document owner to grant selected permissions to an individual user.

### 4.6 Revoke Document Permissions

**Method:** PATCH

**Endpoint:** `/documents/:id/permissions/revoke`

**Request Body:**
```json
{
  "target": {
    "userId": "target-user-uuid"
  },
  "permissions": ["DOWNLOAD"]
}
```

**Purpose:** Allows the document owner to revoke selected permissions from an individual user.

## 5. Authentication and Authorization

### 5.1 Authentication Contract

The Permissions module follows the Authentication module's confirmed contract:

`req.auth = { sub, sid, role }`

Where:
- `sub` = Authenticated user's UUID.
- `sid` = Authenticated session ID.
- `role` = `officer` or `lawyer`.

The Authentication middleware is responsible for validating the JWT and corresponding database session.

### 5.2 Token Requirement

Protected API requests are intended to use:

`Authorization: Bearer <JWT>`

The actual token handling and middleware integration are pending completion by the Authentication module.

### 5.3 Authorization Rules

- User identity must come from `req.auth.sub`.
- Requester ID must not be accepted from the client.
- Reviewer ID must not be accepted from the client.
- Owner ID must not be accepted from the client.
- Target user UUID is supplied when granting or revoking permissions.
- Only document owners can grant or revoke permissions.
- Only document owners can review access requests.
- Users cannot approve their own requests.
- Document owners automatically have full access to their documents.
- Permission checks must happen before protected document operations.

### 5.4 Middleware Integration

Authentication middleware must be mounted before the Permissions router.

Requests without a valid authenticated context must be rejected with HTTP `401 Unauthorized`.

## 6. Database Entities

### DOCUMENT_PERMISSIONS

Stores individual user permissions for documents.

Important fields:
- id (UUID)
- document_id (BIGINT)
- user_id (UUID)
- can_view
- can_download
- can_modify
- can_share
- created_at
- updated_at

### ACCESS_REQUESTS

Stores access requests and their review status.

Important fields:
- id (UUID)
- document_id (BIGINT)
- requester_id (UUID)
- reviewed_by (UUID)
- request_type
- status
- created_at
- reviewed_at

## 7. Scope

- Individual-user permissions only.
- Department-level sharing excluded.
- Document ownership-based authorization.
- Access request approval and rejection.
- Permission granting and revocation.

## 8. Integration Dependencies

- Authentication module's JWT and session-validation middleware.
- Document Management module's DOCUMENTS table.
- Common user UUID structure (`users.id`).
- Shared API response and error conventions.
- PostgreSQL database connection.
- Migration execution in the correct sequence.

## 9. Integration Status

**Prepared locally:**
- Permission service.
- Access request service.
- Permission controller.
- Permission routes.
- Frontend permission components.
- Database migration 004.
- API documentation.

**Pending integration and verification:**
- Authentication middleware implementation and mounting.
- Frontend Bearer token handling.
- Document Management migration availability.
- Shared backend and database connection.
- Automated unit tests: 28 passed, 0 failed.
- End-to-end integration testing.

The Authentication module has confirmed the authenticated-user context contract. Final runtime integration will be completed once its middleware and shared backend setup are available.
