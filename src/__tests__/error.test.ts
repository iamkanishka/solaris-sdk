import { describe, it, expect } from "vitest";
import { SolarisError } from "../utils/error.js";

describe("SolarisError", () => {
  describe("constructor", () => {
    it("creates error with required fields", () => {
      const err = new SolarisError({
        code: "not_found",
        message: "Resource not found",
      });
      expect(err.code).toBe("not_found");
      expect(err.message).toBe("Resource not found");
      expect(err.name).toBe("SolarisError");
      expect(err.status).toBeUndefined();
      expect(err.details).toBeUndefined();
    });

    it("creates error with all fields", () => {
      const err = new SolarisError({
        code: "unprocessable_entity",
        message: "Validation failed",
        status: 422,
        details: [{ title: "email is invalid" }],
        requestId: "req_abc123",
        changeRequestId: "cchr_xyz",
      });
      expect(err.status).toBe(422);
      expect(err.details).toHaveLength(1);
      expect(err.requestId).toBe("req_abc123");
      expect(err.changeRequestId).toBe("cchr_xyz");
    });

    it("is instance of Error", () => {
      const err = new SolarisError({ code: "unknown", message: "oops" });
      expect(err).toBeInstanceOf(Error);
      expect(err).toBeInstanceOf(SolarisError);
    });
  });

  describe("toString", () => {
    it("formats with status when present", () => {
      const err = new SolarisError({
        code: "not_found",
        message: "Not found",
        status: 404,
      });
      expect(err.toString()).toBe("SolarisError [404]: Not found");
    });

    it("formats with code when no status", () => {
      const err = new SolarisError({ code: "timeout", message: "Timed out" });
      expect(err.toString()).toBe("SolarisError [timeout]: Timed out");
    });
  });

  describe("isChangeRequestRequired", () => {
    it("returns true when changeRequestId is present", () => {
      const err = new SolarisError({
        code: "conflict",
        message: "SCA required",
        changeRequestId: "cchr_123",
      });
      expect(err.isChangeRequestRequired()).toBe(true);
    });

    it("returns false when changeRequestId is absent", () => {
      const err = new SolarisError({ code: "not_found", message: "Not found" });
      expect(err.isChangeRequestRequired()).toBe(false);
    });
  });

  describe("fromResponse", () => {
    const makeHeaders = (entries: Record<string, string> = {}): Headers =>
      new Headers(entries);

    it("maps 401 to unauthorized", () => {
      const err = SolarisError.fromResponse(
        401,
        { message: "Unauthorized" },
        makeHeaders(),
      );
      expect(err.code).toBe("unauthorized");
      expect(err.status).toBe(401);
    });

    it("maps 403 to forbidden", () => {
      const err = SolarisError.fromResponse(403, {}, makeHeaders());
      expect(err.code).toBe("forbidden");
    });

    it("maps 404 to not_found with error title", () => {
      const err = SolarisError.fromResponse(
        404,
        { errors: [{ title: "Person not found" }] },
        makeHeaders(),
      );
      expect(err.code).toBe("not_found");
      expect(err.message).toBe("Person not found");
      expect(err.details).toHaveLength(1);
    });

    it("maps 409 to conflict", () => {
      const err = SolarisError.fromResponse(409, {}, makeHeaders());
      expect(err.code).toBe("conflict");
    });

    it("maps 422 to unprocessable_entity", () => {
      const err = SolarisError.fromResponse(
        422,
        {
          errors: [
            { title: "email is invalid", detail: "must be a valid email" },
          ],
        },
        makeHeaders(),
      );
      expect(err.code).toBe("unprocessable_entity");
    });

    it("maps 429 to rate_limited", () => {
      const err = SolarisError.fromResponse(429, {}, makeHeaders());
      expect(err.code).toBe("rate_limited");
    });

    it("maps 500 to internal_server_error", () => {
      const err = SolarisError.fromResponse(500, {}, makeHeaders());
      expect(err.code).toBe("internal_server_error");
    });

    it("maps 502 to bad_gateway", () => {
      const err = SolarisError.fromResponse(502, {}, makeHeaders());
      expect(err.code).toBe("bad_gateway");
    });

    it("maps 503 to service_unavailable", () => {
      const err = SolarisError.fromResponse(503, {}, makeHeaders());
      expect(err.code).toBe("service_unavailable");
    });

    it("maps unknown status to unknown", () => {
      const err = SolarisError.fromResponse(418, {}, makeHeaders());
      expect(err.code).toBe("unknown");
    });

    it("extracts requestId from x-request-id header", () => {
      const err = SolarisError.fromResponse(
        404,
        {},
        makeHeaders({ "x-request-id": "req_abc123" }),
      );
      expect(err.requestId).toBe("req_abc123");
    });

    it("extracts changeRequestId from body", () => {
      const err = SolarisError.fromResponse(
        409,
        { change_request_id: "cchr_abc" },
        makeHeaders(),
      );
      expect(err.changeRequestId).toBe("cchr_abc");
    });

    it("extracts message from nested error object", () => {
      const err = SolarisError.fromResponse(
        500,
        { error: { message: "Internal error occurred" } },
        makeHeaders(),
      );
      expect(err.message).toBe("Internal error occurred");
    });

    it("falls back to HTTP status message when no message in body", () => {
      const err = SolarisError.fromResponse(503, {}, makeHeaders());
      expect(err.message).toBe("HTTP 503");
    });
  });

  describe("fromNetworkError", () => {
    it("maps AbortError to timeout", () => {
      const abortErr = new DOMException("Aborted", "AbortError");
      const err = SolarisError.fromNetworkError(abortErr);
      expect(err.code).toBe("timeout");
      expect(err.message).toBe("Request timed out");
    });

    it("maps generic Error to network_error", () => {
      const networkErr = new Error("ECONNREFUSED");
      const err = SolarisError.fromNetworkError(networkErr);
      expect(err.code).toBe("network_error");
      expect(err.message).toContain("ECONNREFUSED");
    });

    it("maps unknown thrown value to network_error", () => {
      const err = SolarisError.fromNetworkError("something weird");
      expect(err.code).toBe("network_error");
    });
  });

  describe("static constructors", () => {
    it("invalidParams creates correct error", () => {
      const err = SolarisError.invalidParams("personId is required");
      expect(err.code).toBe("invalid_params");
      expect(err.message).toBe("personId is required");
    });

    it("validation creates error with details", () => {
      const details = [{ title: "email is invalid" }];
      const err = SolarisError.validation("Validation failed", details);
      expect(err.code).toBe("validation_error");
      expect(err.details).toEqual(details);
    });
  });
});
