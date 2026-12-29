import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PermissionService,
  type DatabaseClient,
  type QueryResult
} from "./permission.service";

const USER = "11111111-1111-4111-8111-111111111111";
const OWNER = "22222222-2222-4222-8222-222222222222";
const DOCUMENT = "101";

class MockDatabase implements DatabaseClient {
  calls: { sql: string; params: unknown[] }[] = [];

  constructor(private responses: unknown[][]) {}

  async query<T>(
    sql: string,
    params: unknown[]
  ): Promise<QueryResult<T>> {
    this.calls.push({ sql, params });
    return {
      rows: (this.responses.shift() ?? []) as T[]
    };
  }
}

test("invalid user ID is rejected without database query", async () => {
  const db = new MockDatabase([]);

  const result = await PermissionService.hasPermission(db, {
    userId: "invalid",
    documentId: DOCUMENT,
    permission: "VIEW"
  });

  assert.equal(result, false);
  assert.equal(db.calls.length, 0);
});

test("document owner automatically has full access", async () => {
  const db = new MockDatabase([
    [{ uploaded_by_user_id: USER }]
  ]);

  const result = await PermissionService.hasPermission(db, {
    userId: USER,
    documentId: DOCUMENT,
    permission: "SHARE"
  });

  assert.equal(result, true);
  assert.equal(db.calls.length, 1);
});

test("user with VIEW permission is allowed", async () => {
  const db = new MockDatabase([
    [{ uploaded_by_user_id: OWNER }],
    [{
      can_view: true,
      can_download: false,
      can_modify: false,
      can_share: false
    }]
  ]);

  const result = await PermissionService.hasPermission(db, {
    userId: USER,
    documentId: DOCUMENT,
    permission: "VIEW"
  });

  assert.equal(result, true);
  assert.equal(db.calls.length, 2);
});

test("user without DOWNLOAD permission is denied", async () => {
  const db = new MockDatabase([
    [{ uploaded_by_user_id: OWNER }],
    [{
      can_view: true,
      can_download: false,
      can_modify: false,
      can_share: false
    }]
  ]);

  const result = await PermissionService.hasPermission(db, {
    userId: USER,
    documentId: DOCUMENT,
    permission: "DOWNLOAD"
  });

  assert.equal(result, false);
});

test("missing document is denied", async () => {
  const db = new MockDatabase([[]]);

  const result = await PermissionService.hasPermission(db, {
    userId: USER,
    documentId: DOCUMENT,
    permission: "VIEW"
  });

  assert.equal(result, false);
});

test("owner cannot grant permissions to themselves", async () => {
  const db = new MockDatabase([]);

  const result = await PermissionService.grantPermission(
    db,
    DOCUMENT,
    OWNER,
    { userId: OWNER },
    ["VIEW"]
  );

  assert.equal(result.success, false);
  assert.equal(db.calls.length, 0);
});

test("non-owner cannot grant permissions", async () => {
  const db = new MockDatabase([
    [{ uploaded_by_user_id: USER }]
  ]);

  const result = await PermissionService.grantPermission(
    db,
    DOCUMENT,
    OWNER,
    { userId: USER },
    ["VIEW"]
  );

  assert.equal(result.success, false);
  assert.equal(db.calls.length, 1);
});

test("owner can grant selected permissions", async () => {
  const db = new MockDatabase([
    [{ uploaded_by_user_id: OWNER }],
    [{ id: "permission-1" }]
  ]);

  const result = await PermissionService.grantPermission(
    db,
    DOCUMENT,
    OWNER,
    { userId: USER },
    ["VIEW", "DOWNLOAD"]
  );

  assert.equal(result.success, true);
  assert.equal(db.calls.length, 2);
  assert.deepEqual(db.calls[1].params, [
    DOCUMENT, USER, true, true, false, false
  ]);
});

test("owner can revoke selected permissions", async () => {
  const db = new MockDatabase([
    [{ uploaded_by_user_id: OWNER }],
    [{ id: "permission-1" }]
  ]);

  const result = await PermissionService.revokePermission(
    db,
    DOCUMENT,
    OWNER,
    { userId: USER },
    ["VIEW"]
  );

  assert.equal(result.success, true);
  assert.equal(db.calls.length, 2);
  assert.match(db.calls[1].sql, /can_view = FALSE/);
});

test("invalid permission type is rejected", async () => {
  const db = new MockDatabase([]);

  const result = await PermissionService.hasPermission(db, {
    userId: USER,
    documentId: DOCUMENT,
    permission: "DELETE" as "VIEW"
  });

  assert.equal(result, false);
  assert.equal(db.calls.length, 0);
});
