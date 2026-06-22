import type { HttpClient } from "../utils/http.js";
import type {
  Person,
  CreatePersonParams,
  UpdatePersonParams,
  MobileNumber,
  TaxIdentification,
  CreateTaxIdentificationParams,
  Document,
  UploadDocumentParams,
  UploadIdDocumentParams,
  PageResponse,
  ListParams,
} from "../types/index.js";

export class PersonsResource {
  constructor(private readonly http: HttpClient) {}

  // ── CRUD ──────────────────────────────────────────────────────────────────

  /**
   * Creates a new person.
   * Do NOT use real personal data on the Sandbox environment.
   */
  create(params: CreatePersonParams): Promise<Person> {
    return this.http.post<Person>("/v1/persons", params);
  }

  /** Lists all persons. */
  list(params?: ListParams): Promise<PageResponse<Person>> {
    return this.http.listPage<Person>("/v1/persons", params);
  }

  /** Streams all persons across all pages (lazy async generator). */
  listAll(params?: ListParams): AsyncGenerator<PageResponse<Person>> {
    return this.http.paginate<Person>("/v1/persons", params);
  }

  /** Retrieves a person by ID. */
  get(personId: string): Promise<Person> {
    return this.http.get<Person>(`/v1/persons/${personId}`);
  }

  /**
   * Updates a person. Updating a previously-set field triggers the SCA
   * change-request flow — the response will contain `change_request_id`.
   */
  update(personId: string, params: UpdatePersonParams): Promise<Person> {
    return this.http.patch<Person>(`/v1/persons/${personId}`, params);
  }

  // ── Mobile numbers ────────────────────────────────────────────────────────

  /** Registers a mobile number. Must be verified via OTP before use for 2FA. */
  createMobileNumber(personId: string, number: string): Promise<MobileNumber> {
    return this.http.post<MobileNumber>(
      `/v1/persons/${personId}/mobile_number`,
      { number },
    );
  }

  /** Retrieves the registered mobile number. */
  getMobileNumber(personId: string): Promise<MobileNumber> {
    return this.http.get<MobileNumber>(`/v1/persons/${personId}/mobile_number`);
  }

  /** Deletes the registered mobile number. Triggers a change request if already confirmed. */
  deleteMobileNumber(personId: string): Promise<void> {
    return this.http.delete<void>(`/v1/persons/${personId}/mobile_number`);
  }

  /** Sends an OTP SMS to the mobile number. Rate-limited to 60 SMS/hour. */
  authorizeMobileNumber(personId: string): Promise<void> {
    return this.http.post<void>(
      `/v1/persons/${personId}/mobile_number/authorize`,
      {},
    );
  }

  /** Confirms the mobile number with the OTP received via SMS. */
  confirmMobileNumber(personId: string, otp: string): Promise<MobileNumber> {
    return this.http.post<MobileNumber>(
      `/v1/persons/${personId}/mobile_number/confirm`,
      {
        token: otp,
      },
    );
  }

  /** Requests a new 2FA challenge for the mobile number. */
  reauthorizeMobileNumber(personId: string): Promise<void> {
    return this.http.post<void>(
      `/v1/persons/${personId}/mobile_number/reauthorize`,
      {},
    );
  }

  // ── Tax identifications ───────────────────────────────────────────────────

  /**
   * Creates a tax identification. The first submission must have `primary: true`.
   * Adding a new primary automatically demotes the existing one.
   */
  createTaxIdentification(
    personId: string,
    params: CreateTaxIdentificationParams,
  ): Promise<TaxIdentification> {
    return this.http.post<TaxIdentification>(
      `/v1/persons/${personId}/tax_identifications`,
      params,
    );
  }

  /** Lists all tax identifications for a person. */
  listTaxIdentifications(personId: string): Promise<TaxIdentification[]> {
    return this.http.get<TaxIdentification[]>(
      `/v1/persons/${personId}/tax_identifications`,
    );
  }

  /** Retrieves a specific tax identification. */
  getTaxIdentification(
    personId: string,
    taxIdId: string,
  ): Promise<TaxIdentification> {
    return this.http.get<TaxIdentification>(
      `/v1/persons/${personId}/tax_identifications/${taxIdId}`,
    );
  }

  /** Updates a tax identification. */
  updateTaxIdentification(
    personId: string,
    taxIdId: string,
    params: Partial<CreateTaxIdentificationParams>,
  ): Promise<TaxIdentification> {
    return this.http.patch<TaxIdentification>(
      `/v1/persons/${personId}/tax_identifications/${taxIdId}`,
      params,
    );
  }

  // ── Documents ─────────────────────────────────────────────────────────────

  /** Uploads a document for a person (multipart/form-data). */
  async uploadDocument(
    personId: string,
    params: UploadDocumentParams,
  ): Promise<Document> {
    const form = new FormData();
    const blob =
      params.file instanceof Blob
        ? params.file
        : new Blob([params.file as ArrayBuffer], {
            type: params.contentType ?? "application/octet-stream",
          });
    form.append("file", blob, params.filename);
    form.append("document_type", params.document_type ?? "OTHER");
    form.append(
      "customer_accessible",
      String(params.customer_accessible ?? false),
    );
    return this.http.upload<Document>(
      `/v1/persons/${personId}/documents`,
      form,
    );
  }

  /** Lists all documents for a person. */
  listDocuments(personId: string): Promise<Document[]> {
    return this.http.get<Document[]>(`/v1/persons/${personId}/documents`);
  }

  /** Downloads a document's raw binary content. */
  downloadDocument(personId: string, documentId: string): Promise<ArrayBuffer> {
    return this.http.get<ArrayBuffer>(
      `/v1/persons/${personId}/documents/${documentId}`,
    );
  }

  /** Retrieves document metadata. */
  getDocument(personId: string, documentId: string): Promise<Document> {
    return this.http.get<Document>(
      `/v1/persons/${personId}/documents/${documentId}/metadata`,
    );
  }

  /** Updates document attributes. */
  updateDocument(
    personId: string,
    documentId: string,
    params: Partial<Pick<Document, "document_type" | "customer_accessible">>,
  ): Promise<Document> {
    return this.http.patch<Document>(
      `/v1/persons/${personId}/documents/${documentId}`,
      params,
    );
  }

  /** Deletes a document. */
  deleteDocument(personId: string, documentId: string): Promise<void> {
    return this.http.delete<void>(
      `/v1/persons/${personId}/documents/${documentId}`,
    );
  }

  // ── Identification documents ──────────────────────────────────────────────

  /** Uploads a KYC identification document (passport, ID card, driver's license). */
  async uploadIdentificationDocument(
    personId: string,
    params: UploadIdDocumentParams,
  ): Promise<Document> {
    const form = new FormData();
    const blob =
      params.file instanceof Blob
        ? params.file
        : new Blob([params.file as ArrayBuffer], {
            type: params.contentType ?? "application/octet-stream",
          });
    form.append("file", blob, params.filename);
    if (params.document_type)
      form.append("document_type", params.document_type);
    if (params.side) form.append("side", params.side);
    return this.http.upload<Document>(
      `/v1/persons/${personId}/identification_documents`,
      form,
    );
  }

  /** Lists identification documents for a person. */
  listIdentificationDocuments(personId: string): Promise<Document[]> {
    return this.http.get<Document[]>(
      `/v1/persons/${personId}/identification_documents`,
    );
  }

  // ── Language settings ─────────────────────────────────────────────────────

  /** Sets the preferred language for a person (overwrites previous). */
  setLanguage(
    personId: string,
    language: string,
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/persons/${personId}/settings`,
      { language },
    );
  }

  /** Retrieves the person's language settings. */
  getLanguage(personId: string): Promise<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(
      `/v1/persons/${personId}/settings`,
    );
  }

  // ── Authorized persons ────────────────────────────────────────────────────

  /** Adds an authorized person to this person's account. Triggers a change request. */
  addAuthorizedPerson(
    personId: string,
    authorizedPersonId: string,
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/persons/${personId}/authorized_persons`,
      { person_id: authorizedPersonId },
    );
  }

  /** Lists authorized persons on the account. */
  listAuthorizedPersons(personId: string): Promise<Record<string, unknown>[]> {
    return this.http.get<Record<string, unknown>[]>(
      `/v1/persons/${personId}/authorized_persons`,
    );
  }

  /** Removes an authorized person. */
  removeAuthorizedPerson(
    personId: string,
    authorizedPersonId: string,
  ): Promise<void> {
    return this.http.delete<void>(
      `/v1/persons/${personId}/authorized_persons/${authorizedPersonId}`,
    );
  }

  // ── Sandbox helpers ───────────────────────────────────────────────────────

  /**
   * **Sandbox only.** Simulates an expired ID document for testing re-identification.
   */
  simulateIdDocumentExpiry(personId: string): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/persons/${personId}/test_id_document_update`,
      {},
    );
  }
}
