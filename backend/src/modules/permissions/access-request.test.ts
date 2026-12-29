import { test } from "node:test";
import assert from "node:assert/strict";
import { AccessRequestService } from "./access-request.service";

const USER = "11111111-1111-4111-8111-111111111111";
const OWNER = "22222222-2222-4222-8222-222222222222";
const REQUEST_ID = "33333333-3333-4333-8333-333333333333";
const DOCUMENT = "101";

class MockDatabase {
  calls: { sql: string; params: unknown[] }[] = [];

  constructor(private responses: any[] = []) {}

  async query<T>(sql: string, params: unknown[] = []) {
    this.calls.push({ sql, params });
    const response = this.responses.shift() ?? [];
    if (response instanceof Error) throw response;
    return { rows: response as T[] };
  }
}

test("invalid requester ID is rejected", async () => {
  const db = new MockDatabase();
  const result = await AccessRequestService.createRequest(
    db as any, "invalid", DOCUMENT, "VIEW_DOWNLOAD"
  );
  assert.equal(result.success, false);
  assert.equal(db.calls.length, 0);
});

test("owner cannot request access to own document", async () => {
  const db = new MockDatabase([[{ uploaded_by_user_id: USER }]]);
  const result = await AccessRequestService.createRequest(
    db as any, USER, DOCUMENT, "VIEW_DOWNLOAD"
  );
  assert.equal(result.success, false);
});

test("request fails when document does not exist", async () => {
  const db = new MockDatabase([[]]);
  const result = await AccessRequestService.createRequest(
    db as any, USER, DOCUMENT, "MODIFY"
  );
  assert.equal(result.success, false);
});

test("valid access request is submitted", async () => {
  const db = new MockDatabase([
    [{ uploaded_by_user_id: OWNER }],
    [{ id: REQUEST_ID, status: "PENDING" }]
  ]);
  const result = await AccessRequestService.createRequest(
    db as any, USER, DOCUMENT, "VIEW_DOWNLOAD"
  );
  assert.equal(result.success, true);
  assert.equal(db.calls.length, 2);
});

test("duplicate pending request is rejected", async () => {
  const duplicateError: any = new Error("Duplicate request");
  duplicateError.code = "23505";
  duplicateError.constraint = "uq_pending_access_request";

  const db = new MockDatabase([
    [{ uploaded_by_user_id: OWNER }],
    duplicateError
  ]);

  const result = await AccessRequestService.createRequest(
    db as any, USER, DOCUMENT, "VIEW_DOWNLOAD"
  );
  assert.equal(result.success, false);
});

test("invalid owner ID is rejected when fetching pending requests", async () => {
  const db = new MockDatabase();
  const result = await AccessRequestService.getPendingRequests(
    db as any, "invalid"
  );
  assert.equal(result.success, false);
  assert.equal(db.calls.length, 0);
});

test("pending requests are fetched for the owner", async () => {
  const db = new MockDatabase([[
    { id: REQUEST_ID, document_id: DOCUMENT, status: "PENDING" }
  ]]);

  const result = await AccessRequestService.getPendingRequests(
    db as any, OWNER
  );
  assert.equal(result.success, true);
  assert.equal(db.calls.length, 1);
  assert.deepEqual(db.calls[0].params, [OWNER]);
});

test("invalid review request ID is rejected", async () => {
  const db = new MockDatabase();
  const result = await AccessRequestService.reviewRequest(
    db as any, "invalid", OWNER, "APPROVED"
  );
  assert.equal(result.success, false);
  assert.equal(db.calls.length, 0);
});

test("non-owner cannot review an access request", async () => {
  const db = new MockDatabase([[]]);
  const result = await AccessRequestService.reviewRequest(
    db as any, REQUEST_ID, USER, "APPROVED"
  );
  assert.equal(result.success, false);
});

test("owner can approve a pending request", async () => {
  const db = new MockDatabase([[
    { id: REQUEST_ID, document_id: DOCUMENT, status: "APPROVED" }
  ]]);

  const result = await AccessRequestService.reviewRequest(
    db as any, REQUEST_ID, OWNER, "APPROVED"
  );
  assert.equal(result.success, true);
});

test("owner can reject a pending request", async () => {
  const db = new MockDatabase([[
    { id: REQUEST_ID, document_id: DOCUMENT, status: "REJECTED" }
  ]]);

  const result = await AccessRequestService.reviewRequest(
    db as any, REQUEST_ID, OWNER, "REJECTED"
  );
  assert.equal(result.success, true);
});
test("invalid document ID is rejected", async () => {
  const db = new MockDatabase();

  const result = await AccessRequestService.createRequest(
    db as any, USER, "0", "VIEW_DOWNLOAD"
  );

  assert.equal(result.success, false);
  assert.equal(db.calls.length, 0);
});

test("invalid request type is rejected", async () => {
  const db = new MockDatabase();

  const result = await AccessRequestService.createRequest(
    db as any, USER, DOCUMENT, "DELETE" as any
  );

  assert.equal(result.success, false);
  assert.equal(db.calls.length, 0);
});

test("invalid review decision is rejected", async () => {
  const db = new MockDatabase();

  const result = await AccessRequestService.reviewRequest(
    db as any, REQUEST_ID, OWNER, "INVALID" as any
  );

  assert.equal(result.success, false);
  assert.equal(db.calls.length, 0);
});

test("approved VIEW_DOWNLOAD request grants VIEW and DOWNLOAD", async () => {
  const db = new MockDatabase([[
    {
      id: REQUEST_ID,
      document_id: DOCUMENT,
      requester_id: USER,
      request_type: "VIEW_DOWNLOAD",
      status: "APPROVED"
    }
  ]]);

  const result = await AccessRequestService.reviewRequest(
    db as any, REQUEST_ID, OWNER, "APPROVED"
  );

  assert.equal(result.success, true);
  assert.match(db.calls[0].sql, /request_type = 'VIEW_DOWNLOAD'/);
  assert.match(db.calls[0].sql, /can_download/);
});

test("approved MODIFY request grants MODIFY", async () => {
  const db = new MockDatabase([[
    {
      id: REQUEST_ID,
      document_id: DOCUMENT,
      requester_id: USER,
      request_type: "MODIFY",
      status: "APPROVED"
    }
  ]]);

  const result = await AccessRequestService.reviewRequest(
    db as any, REQUEST_ID, OWNER, "APPROVED"
  );

  assert.equal(result.success, true);
  assert.match(db.calls[0].sql, /request_type = 'MODIFY'/);
});

test("rejected request does not insert permissions", async () => {
  const db = new MockDatabase([[
    {
      id: REQUEST_ID,
      document_id: DOCUMENT,
      requester_id: USER,
      request_type: "VIEW_DOWNLOAD",
      status: "REJECTED"
    }
  ]]);

  const result = await AccessRequestService.reviewRequest(
    db as any, REQUEST_ID, OWNER, "REJECTED"
  );

  assert.equal(result.success, true);
  assert.match(db.calls[0].sql, /WHERE status = 'APPROVED'/);
});

test("invalid reviewer ID is rejected without database query", async () => {
  const db = new MockDatabase();

  const result = await AccessRequestService.reviewRequest(
    db as any, REQUEST_ID, "invalid", "APPROVED"
  );

  assert.equal(result.success, false);
  assert.equal(db.calls.length, 0);
});