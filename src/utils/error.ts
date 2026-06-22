import type { SolarisErrorCode, SolarisErrorDetail } from "../types/index.js";

export interface SolarisErrorOptions {
  code: SolarisErrorCode;
  message: string;
  status?: number;
  details?: SolarisErrorDetail[];
  requestId?: string;
  changeRequestId?: string;
}

/**
 * Typed error class for all Solaris API failures.
 *
 * Every SDK function returns `Promise<T>` and throws `SolarisError` on failure.
 * Use `instanceof SolarisError` to distinguish API errors from unexpected throws.
 *
 * @example
 * ```ts
 * try {
 *   const person = await client.persons.get("cper_123");
 * } catch (err) {
 *   if (err instanceof SolarisError) {
 *     console.log(err.code);        // "not_found"
 *     console.log(err.status);      // 404
 *     console.log(err.requestId);   // "req_abc123"
 *   }
 * }
 * ```
 */
export class SolarisError extends Error {
  readonly code: SolarisErrorCode;
  readonly status: number | undefined;
  readonly details: SolarisErrorDetail[] | undefined;
  readonly requestId: string | undefined;
  readonly changeRequestId: string | undefined;

  constructor(options: SolarisErrorOptions) {
    super(options.message);
    this.name = "SolarisError";
    this.code = options.code;
    this.status = options.status;
    this.details = options.details;
    this.requestId = options.requestId;
    this.changeRequestId = options.changeRequestId;

    // Fix prototype chain for `instanceof` checks in transpiled code
    Object.setPrototypeOf(this, new.target.prototype);
  }

  override toString(): string {
    const statusPart = this.status ? `[${this.status}]` : `[${this.code}]`;
    return `SolarisError ${statusPart}: ${this.message}`;
  }

  /**
   * Returns true if this error signals that a change request (SCA/2FA) is required
   * before the action can be completed.
   */
  isChangeRequestRequired(): boolean {
    return this.changeRequestId !== undefined;
  }

  // ── Static constructors ─────────────────────────────────────────────────────

  static fromResponse(
    status: number,
    body: unknown,
    headers: Headers,
  ): SolarisError {
    const requestId = headers.get("x-request-id") ?? undefined;
    const safeBody = body as Record<string, unknown>;

    const details = extractDetails(safeBody);
    const message = extractMessage(safeBody, status);
    const changeRequestId = extractChangeRequestId(safeBody);

    return new SolarisError({
      code: codeForStatus(status),
      message,
      status,
      details,
      requestId,
      changeRequestId,
    });
  }

  static fromNetworkError(err: unknown): SolarisError {
    if (err instanceof Error && err.name === "AbortError") {
      return new SolarisError({
        code: "timeout",
        message: "Request timed out",
      });
    }
    const message = err instanceof Error ? err.message : String(err);
    return new SolarisError({
      code: "network_error",
      message: `Network error: ${message}`,
    });
  }

  static invalidParams(message: string): SolarisError {
    return new SolarisError({ code: "invalid_params", message });
  }

  static validation(
    message: string,
    details?: SolarisErrorDetail[],
  ): SolarisError {
    return new SolarisError({ code: "validation_error", message, details });
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function codeForStatus(status: number): SolarisErrorCode {
  switch (status) {
    case 401:
      return "unauthorized";
    case 403:
      return "forbidden";
    case 404:
      return "not_found";
    case 409:
      return "conflict";
    case 422:
      return "unprocessable_entity";
    case 429:
      return "rate_limited";
    case 500:
      return "internal_server_error";
    case 502:
      return "bad_gateway";
    case 503:
      return "service_unavailable";
    default:
      return "unknown";
  }
}

function extractDetails(
  body: Record<string, unknown>,
): SolarisErrorDetail[] | undefined {
  if (Array.isArray(body["errors"])) {
    return body["errors"] as SolarisErrorDetail[];
  }
  if (body["error"] && typeof body["error"] === "object") {
    return [body["error"] as SolarisErrorDetail];
  }
  return undefined;
}

function extractMessage(body: Record<string, unknown>, status: number): string {
  if (Array.isArray(body["errors"]) && body["errors"].length > 0) {
    const first = body["errors"][0] as Record<string, unknown>;
    if (typeof first["title"] === "string") return first["title"];
    if (typeof first["detail"] === "string") return first["detail"];
  }
  if (body["error"] && typeof body["error"] === "object") {
    const err = body["error"] as Record<string, unknown>;
    if (typeof err["message"] === "string") return err["message"];
  }
  if (typeof body["message"] === "string") return body["message"];
  return `HTTP ${status}`;
}

function extractChangeRequestId(
  body: Record<string, unknown>,
): string | undefined {
  if (typeof body["change_request_id"] === "string")
    return body["change_request_id"];
  return undefined;
}
