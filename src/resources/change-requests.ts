import type { HttpClient } from "../utils/http.js";
import type {
  ChangeRequest,
  DeviceChallenge,
  PageResponse,
  ListParams,
} from "../types/index.js";
import { SolarisError } from "../utils/error.js";

export class ChangeRequestsResource {
  constructor(private readonly http: HttpClient) {}

  // ── Retrieval ─────────────────────────────────────────────────────────────

  /** Retrieves a change request by ID. */
  get(changeRequestId: string): Promise<ChangeRequest> {
    return this.http.get<ChangeRequest>(
      `/v1/change_requests/${changeRequestId}`,
    );
  }

  /** Lists change requests for a person. */
  listForPerson(
    personId: string,
    params?: ListParams,
  ): Promise<PageResponse<ChangeRequest>> {
    return this.http.listPage<ChangeRequest>(
      `/v1/persons/${personId}/change_requests`,
      params,
    );
  }

  /** Lists change requests for a business. */
  listForBusiness(
    businessId: string,
    params?: ListParams,
  ): Promise<PageResponse<ChangeRequest>> {
    return this.http.listPage<ChangeRequest>(
      `/v1/businesses/${businessId}/change_requests`,
      params,
    );
  }

  // ── SMS OTP flow ──────────────────────────────────────────────────────────

  /**
   * Initiates an SMS OTP challenge for a change request.
   * Sends a one-time password to the customer's verified mobile number.
   */
  authorizeWithSms(changeRequestId: string): Promise<void> {
    return this.http.post<void>(
      `/v1/change_requests/${changeRequestId}/authorize/otp`,
      {},
    );
  }

  /**
   * Confirms a change request using the SMS OTP code.
   * Throws `SolarisError` with code `"forbidden"` if the OTP is invalid/expired.
   */
  confirmWithOtp(changeRequestId: string, otp: string): Promise<ChangeRequest> {
    return this.http.post<ChangeRequest>(
      `/v1/change_requests/${changeRequestId}/confirm/otp`,
      { token: otp },
    );
  }

  // ── Device signing flow ───────────────────────────────────────────────────

  /**
   * Retrieves the device signing challenge string for a change request.
   * Pass the `challenge` value to the Solaris mobile SDK for signing.
   */
  getDeviceChallenge(changeRequestId: string): Promise<DeviceChallenge> {
    return this.http.get<DeviceChallenge>(
      `/v1/change_requests/${changeRequestId}/challenge`,
    );
  }

  /**
   * Confirms a change request using a device-signed token.
   * The `signedToken` is produced by the Solaris mobile SDK.
   */
  confirmWithDevice(
    changeRequestId: string,
    signedToken: string,
  ): Promise<ChangeRequest> {
    return this.http.post<ChangeRequest>(
      `/v1/change_requests/${changeRequestId}/confirm/device`,
      { token: signedToken },
    );
  }

  // ── Convenience helpers ───────────────────────────────────────────────────

  /**
   * Polls a change request until it reaches a terminal status.
   *
   * Useful for synchronous test flows. In production, prefer listening to
   * the relevant webhook (e.g. `BOOKING`, `PERSON_CHANGED`) instead.
   *
   * @param changeRequestId - The change request to poll
   * @param options.intervalMs - Polling interval in ms (default: 2000)
   * @param options.maxAttempts - Max poll attempts (default: 15)
   * @param options.terminalStatuses - Statuses to stop on (default: COMPLETED/FAILED/EXPIRED)
   *
   * @throws {SolarisError} with code `"timeout"` if max attempts are exceeded
   *
   * @example
   * ```ts
   * // After confirming OTP:
   * const completed = await client.changeRequests.pollUntilComplete("cchr_123");
   * console.log(completed.status); // "COMPLETED"
   * ```
   */
  async pollUntilComplete(
    changeRequestId: string,
    options: {
      intervalMs?: number;
      maxAttempts?: number;
      terminalStatuses?: string[];
    } = {},
  ): Promise<ChangeRequest> {
    const intervalMs = options.intervalMs ?? 2_000;
    const maxAttempts = options.maxAttempts ?? 15;
    const terminalStatuses = options.terminalStatuses ?? [
      "COMPLETED",
      "FAILED",
      "EXPIRED",
    ];

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const cr = await this.get(changeRequestId);
      if (terminalStatuses.includes(cr.status)) return cr;
      await sleep(intervalMs);
    }

    throw new SolarisError({
      code: "timeout",
      message: `Change request ${changeRequestId} did not reach a terminal status within ${maxAttempts} attempts`,
    });
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
