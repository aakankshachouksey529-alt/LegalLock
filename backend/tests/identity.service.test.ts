import { beforeEach, describe, expect, it, vi } from "vitest";

const { queryMock, postMock } = vi.hoisted(() => ({
  queryMock: vi.fn(),
  postMock: vi.fn(),
}));

vi.mock("pg", () => ({
  Pool: class {
    query = queryMock;
  },
}));

vi.mock("axios", () => ({
  default: {
    post: postMock,
  },
}));

import {
  submitOfficerId,
  verifyFaceImages,
} from "../src/modules/identity/identity.service";

describe("Identity service", () => {
  beforeEach(() => {
    queryMock.mockReset();
    postMock.mockReset();
  });

  it("submits an Officer ID and returns the saved identity", async () => {
    const identity = {
      id: "identity-1",
      user_id: "user-1",
      officer_id_number: "SYNTHETIC-001",
      verification_status: "pending",
    };

    queryMock.mockResolvedValueOnce({ rows: [identity] });

    const result = await submitOfficerId({
      userId: "user-1",
      officerIdNumber: "SYNTHETIC-001",
      documentPath: "synthetic-test-document.pdf",
    });

    expect(result).toEqual(identity);
    expect(queryMock).toHaveBeenCalledOnce();
  });

  it("records a successful face comparison", async () => {
    postMock.mockResolvedValueOnce({
      data: {
        success: true,
        verified: true,
        match_score: 98,
        model: "test-model",
        message: "Synthetic test match",
      },
    });

    queryMock
      .mockResolvedValueOnce({ rows: [{ id: "identity-1" }] })
      .mockResolvedValueOnce({
        rows: [{ id: "face-1", verification_status: "verified" }],
      });

    const result = await verifyFaceImages(
      "user-1",
      Buffer.from("synthetic-reference"),
      Buffer.from("synthetic-comparison"),
      "image/png",
      "image/png"
    );

    expect(result.verification.verification_status).toBe("verified");
    expect(result.faceResult.verified).toBe(true);
    expect(queryMock).toHaveBeenCalledTimes(2);
    expect(postMock).toHaveBeenCalledOnce();
  });

  it("records a face mismatch as failed", async () => {
    postMock.mockResolvedValueOnce({
      data: {
        success: true,
        verified: false,
        match_score: 20,
        message: "Synthetic mismatch",
      },
    });

    queryMock
      .mockResolvedValueOnce({ rows: [{ id: "identity-1" }] })
      .mockResolvedValueOnce({
        rows: [{ id: "face-2", verification_status: "failed" }],
      });

    const result = await verifyFaceImages(
      "user-1",
      Buffer.from("synthetic-reference"),
      Buffer.from("synthetic-comparison"),
      "image/png",
      "image/png"
    );

    expect(result.verification.verification_status).toBe("failed");
    expect(result.faceResult.verified).toBe(false);
  });

  it("rejects verification when Officer ID has not been submitted", async () => {
    postMock.mockResolvedValueOnce({
      data: {
        success: true,
        verified: true,
        match_score: 95,
      },
    });

    queryMock.mockResolvedValueOnce({ rows: [] });

    await expect(
      verifyFaceImages(
        "user-1",
        Buffer.from("synthetic-reference"),
        Buffer.from("synthetic-comparison"),
        "image/png",
        "image/png"
      )
    ).rejects.toThrow("Officer identity not found");

    expect(queryMock).toHaveBeenCalledOnce();
  });

  it("rejects an invalid Python service response", async () => {
    postMock.mockResolvedValueOnce({
      data: {
        success: true,
        verified: "yes",
        match_score: 120,
      },
    });

    await expect(
      verifyFaceImages(
        "user-1",
        Buffer.from("synthetic-reference"),
        Buffer.from("synthetic-comparison"),
        "image/png",
        "image/png"
      )
    ).rejects.toThrow("Face verification service returned invalid results");

    expect(queryMock).not.toHaveBeenCalled();
  });

  it("propagates a Python service connection error", async () => {
    postMock.mockRejectedValueOnce(new Error("Synthetic service unavailable"));

    await expect(
      verifyFaceImages(
        "user-1",
        Buffer.from("synthetic-reference"),
        Buffer.from("synthetic-comparison"),
        "image/png",
        "image/png"
      )
    ).rejects.toThrow("Synthetic service unavailable");
  });
});
