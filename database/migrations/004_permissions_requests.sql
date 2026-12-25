
-- 004_permissions_requests.sql

-- 1. Document Permissions
CREATE TABLE IF NOT EXISTS document_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    document_id BIGINT NOT NULL
        REFERENCES documents(document_id),

    user_id UUID NOT NULL,

    can_view BOOLEAN NOT NULL DEFAULT FALSE,
    can_download BOOLEAN NOT NULL DEFAULT FALSE,
    can_modify BOOLEAN NOT NULL DEFAULT FALSE,
    can_share BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_document_user
        UNIQUE (document_id, user_id)
);

-- 2. Access Requests
CREATE TABLE IF NOT EXISTS access_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    document_id BIGINT NOT NULL
        REFERENCES documents(document_id),

    requester_id UUID NOT NULL,
    reviewed_by UUID,

    request_type VARCHAR(20) NOT NULL
        CHECK (
            request_type IN ('VIEW_DOWNLOAD', 'MODIFY')
        ),

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (
            status IN ('PENDING', 'APPROVED', 'REJECTED')
        ),

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMPTZ
);

-- 3. Prevent duplicate pending access requests
CREATE UNIQUE INDEX IF NOT EXISTS
    uq_pending_access_request
ON access_requests (
    document_id,
    requester_id,
    request_type
)
WHERE status = 'PENDING';
