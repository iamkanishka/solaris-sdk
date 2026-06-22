import type { HttpClient } from "../utils/http.js";
import type {
  Identification,
  CreateIdentificationParams,
  Signing,
  ScreenerHit,
} from "../types/index.js";

export class KYCResource {
  constructor(private readonly http: HttpClient) {}

  // ── Person identifications ────────────────────────────────────────────────

  /**
   * Creates a KYC identification session for a person.
   * Returns a `url` to redirect the customer to complete identification.
   */
  createPersonIdentification(
    personId: string,
    params: CreateIdentificationParams,
  ): Promise<Identification> {
    return this.http.post<Identification>(
      `/v1/persons/${personId}/identifications`,
      params,
    );
  }

  /** Lists all identification sessions for a person. */
  listPersonIdentifications(personId: string): Promise<Identification[]> {
    return this.http.get<Identification[]>(
      `/v1/persons/${personId}/identifications`,
    );
  }

  /** Retrieves a specific identification session. */
  getPersonIdentification(
    personId: string,
    identificationId: string,
  ): Promise<Identification> {
    return this.http.get<Identification>(
      `/v1/persons/${personId}/identifications/${identificationId}`,
    );
  }

  // ── Person signings ───────────────────────────────────────────────────────

  /** Initiates a document signing session for a person. */
  createPersonSigning(
    personId: string,
    params: { document_id?: string; method: string },
  ): Promise<Signing> {
    return this.http.post<Signing>(`/v1/persons/${personId}/signings`, params);
  }

  /** Lists all signings for a person. */
  listPersonSignings(personId: string): Promise<Signing[]> {
    return this.http.get<Signing[]>(`/v1/persons/${personId}/signings`);
  }

  /** Retrieves a specific signing. */
  getPersonSigning(personId: string, signingId: string): Promise<Signing> {
    return this.http.get<Signing>(
      `/v1/persons/${personId}/signings/${signingId}`,
    );
  }

  // ── Business identifications ──────────────────────────────────────────────

  /** Creates a KYC identification session for a business. */
  createBusinessIdentification(
    businessId: string,
    params: CreateIdentificationParams,
  ): Promise<Identification> {
    return this.http.post<Identification>(
      `/v1/businesses/${businessId}/identifications`,
      params,
    );
  }

  /** Lists all identification sessions for a business. */
  listBusinessIdentifications(businessId: string): Promise<Identification[]> {
    return this.http.get<Identification[]>(
      `/v1/businesses/${businessId}/identifications`,
    );
  }

  /** Retrieves a specific business identification session. */
  getBusinessIdentification(
    businessId: string,
    identificationId: string,
  ): Promise<Identification> {
    return this.http.get<Identification>(
      `/v1/businesses/${businessId}/identifications/${identificationId}`,
    );
  }

  // ── Business screener hits ────────────────────────────────────────────────

  /** Lists AML/sanctions screener hits for a business. */
  listScreenerHits(businessId: string): Promise<ScreenerHit[]> {
    return this.http.get<ScreenerHit[]>(
      `/v1/businesses/${businessId}/screener_hits`,
    );
  }

  /** Retrieves a specific screener hit. */
  getScreenerHit(businessId: string, hitId: string): Promise<ScreenerHit> {
    return this.http.get<ScreenerHit>(
      `/v1/businesses/${businessId}/screener_hits/${hitId}`,
    );
  }

  /** Acknowledges/resolves a screener hit. */
  resolveScreenerHit(
    businessId: string,
    hitId: string,
    params: Record<string, unknown>,
  ): Promise<ScreenerHit> {
    return this.http.patch<ScreenerHit>(
      `/v1/businesses/${businessId}/screener_hits/${hitId}`,
      params,
    );
  }

  // ── Sandbox helpers ───────────────────────────────────────────────────────

  /**
   * **Sandbox only.** Runs the identification process using an IDnow robot.
   * The person must have `X-AUTOTEST-{robotName}` as first or last name.
   */
  sandboxIdentifyWithRobot(
    robotName: string,
  ): Promise<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(
      "/idnow/identify_with_robot",
      {
        query: { robot: robotName },
      },
    );
  }

  /**
   * **Sandbox only.** Runs the signing process using an IDnow robot.
   */
  sandboxSignWithRobot(robotName: string): Promise<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>("/idnow/sign_with_robot", {
      query: { robot: robotName },
    });
  }
}
