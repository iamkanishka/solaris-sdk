import type { HttpClient } from "../utils/http.js";
import type {
  Business,
  CreateBusinessParams,
  UpdateBusinessParams,
  LegalRepresentative,
  CreateLegalRepresentativeParams,
  BeneficialOwner,
  CreateBeneficialOwnerParams,
  TaxIdentification,
  CreateTaxIdentificationParams,
  Document,
  UploadDocumentParams,
  PageResponse,
  ListParams,
} from "../types/index.js";

export class BusinessesResource {
  constructor(private readonly http: HttpClient) {}

  // ── CRUD ──────────────────────────────────────────────────────────────────

  /** Creates a new business. */
  create(params: CreateBusinessParams): Promise<Business> {
    return this.http.post<Business>("/v1/businesses", params);
  }

  /** Lists all businesses for the partner. */
  list(params?: ListParams): Promise<PageResponse<Business>> {
    return this.http.listPage<Business>("/v1/businesses", params);
  }

  /** Streams all businesses across all pages (lazy async generator). */
  listAll(params?: ListParams): AsyncGenerator<PageResponse<Business>> {
    return this.http.paginate<Business>("/v1/businesses", params);
  }

  /** Retrieves a business by ID. */
  get(businessId: string): Promise<Business> {
    return this.http.get<Business>(`/v1/businesses/${businessId}`);
  }

  /** Updates a business. May trigger SCA change-request flow. */
  update(businessId: string, params: UpdateBusinessParams): Promise<Business> {
    return this.http.patch<Business>(`/v1/businesses/${businessId}`, params);
  }

  /** Records annual turnover for a business. */
  createAnnualTurnover(
    businessId: string,
    params: { amount: number; currency: string; year: number },
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/businesses/${businessId}/annual_turnover`,
      params,
    );
  }

  // ── Commercial registration lookup ───────────────────────────────────────

  /** Searches for a commercial registration by name and country. */
  searchRegistration(params: {
    name: string;
    country: string;
    city?: string;
  }): Promise<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(
      "/v1/commercial_registrations/search_by_name",
      { query: params },
    );
  }

  /** Finds a commercial registration by number and issuer. */
  findRegistration(params: {
    registration_number: string;
    registration_issuer: string;
    country: string;
  }): Promise<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(
      "/v1/commercial_registrations/find",
      { query: params },
    );
  }

  // ── Tax identifications ───────────────────────────────────────────────────

  /** Creates a tax identification for a business. First must have `primary: true`. */
  createTaxIdentification(
    businessId: string,
    params: CreateTaxIdentificationParams,
  ): Promise<TaxIdentification> {
    return this.http.post<TaxIdentification>(
      `/v1/businesses/${businessId}/tax_identifications`,
      params,
    );
  }

  /** Lists all tax identifications for a business. */
  listTaxIdentifications(businessId: string): Promise<TaxIdentification[]> {
    return this.http.get<TaxIdentification[]>(
      `/v1/businesses/${businessId}/tax_identifications`,
    );
  }

  /** Retrieves a specific tax identification. */
  getTaxIdentification(
    businessId: string,
    taxIdId: string,
  ): Promise<TaxIdentification> {
    return this.http.get<TaxIdentification>(
      `/v1/businesses/${businessId}/tax_identifications/${taxIdId}`,
    );
  }

  /** Updates a tax identification. */
  updateTaxIdentification(
    businessId: string,
    taxIdId: string,
    params: Partial<CreateTaxIdentificationParams>,
  ): Promise<TaxIdentification> {
    return this.http.patch<TaxIdentification>(
      `/v1/businesses/${businessId}/tax_identifications/${taxIdId}`,
      params,
    );
  }

  // ── Wirtschafts-Identifikationsnummer (WIdNr / Germany) ───────────────────

  /** Creates a German business identification number (WIdNr). */
  createIdentificationNumber(
    businessId: string,
    params: { number: string; country: string },
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/businesses/${businessId}/identification_numbers`,
      params,
    );
  }

  /** Retrieves the identification number for a business. */
  getIdentificationNumber(
    businessId: string,
  ): Promise<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(
      `/v1/businesses/${businessId}/identification_numbers`,
    );
  }

  /** Updates the identification number. */
  updateIdentificationNumber(
    businessId: string,
    params: Partial<{
      number: string;
      country: string;
      reason_no_number: string;
    }>,
  ): Promise<Record<string, unknown>> {
    return this.http.patch<Record<string, unknown>>(
      `/v1/businesses/${businessId}/identification_numbers`,
      params,
    );
  }

  // ── Documents ─────────────────────────────────────────────────────────────

  /** Uploads a document for a business (multipart/form-data). */
  async uploadDocument(
    businessId: string,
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
      `/v1/businesses/${businessId}/documents`,
      form,
    );
  }

  /** Lists all documents for a business. */
  listDocuments(businessId: string): Promise<Document[]> {
    return this.http.get<Document[]>(`/v1/businesses/${businessId}/documents`);
  }

  /** Downloads a document's raw binary content. */
  downloadDocument(
    businessId: string,
    documentId: string,
  ): Promise<ArrayBuffer> {
    return this.http.get<ArrayBuffer>(
      `/v1/businesses/${businessId}/documents/${documentId}`,
    );
  }

  /** Updates document attributes. */
  updateDocument(
    businessId: string,
    documentId: string,
    params: Partial<Pick<Document, "document_type" | "customer_accessible">>,
  ): Promise<Document> {
    return this.http.patch<Document>(
      `/v1/businesses/${businessId}/documents/${documentId}`,
      params,
    );
  }

  // ── Legal representatives ─────────────────────────────────────────────────

  /** Creates a legal representative for a business. */
  createLegalRepresentative(
    businessId: string,
    params: CreateLegalRepresentativeParams,
  ): Promise<LegalRepresentative> {
    return this.http.post<LegalRepresentative>(
      `/v1/businesses/${businessId}/legal_representatives`,
      params,
    );
  }

  /** Lists all legal representatives. */
  listLegalRepresentatives(businessId: string): Promise<LegalRepresentative[]> {
    return this.http.get<LegalRepresentative[]>(
      `/v1/businesses/${businessId}/legal_representatives`,
    );
  }

  /** Updates a legal representative. */
  updateLegalRepresentative(
    businessId: string,
    repId: string,
    params: Partial<CreateLegalRepresentativeParams>,
  ): Promise<LegalRepresentative> {
    return this.http.patch<LegalRepresentative>(
      `/v1/businesses/${businessId}/legal_representatives/${repId}`,
      params,
    );
  }

  /** Removes a legal representative. */
  deleteLegalRepresentative(businessId: string, repId: string): Promise<void> {
    return this.http.delete<void>(
      `/v1/businesses/${businessId}/legal_representatives/${repId}`,
    );
  }

  // ── Beneficial owners ─────────────────────────────────────────────────────

  /** Creates a beneficial owner record. The linked person must have name and birth_date set. */
  createBeneficialOwner(
    businessId: string,
    params: CreateBeneficialOwnerParams,
  ): Promise<BeneficialOwner> {
    return this.http.post<BeneficialOwner>(
      `/v1/businesses/${businessId}/beneficial_owners`,
      params,
    );
  }

  /** Lists all beneficial owners. */
  listBeneficialOwners(businessId: string): Promise<BeneficialOwner[]> {
    return this.http.get<BeneficialOwner[]>(
      `/v1/businesses/${businessId}/beneficial_owners`,
    );
  }

  /** Retrieves a specific beneficial owner. */
  getBeneficialOwner(
    businessId: string,
    ownerId: string,
  ): Promise<BeneficialOwner> {
    return this.http.get<BeneficialOwner>(
      `/v1/businesses/${businessId}/beneficial_owners/${ownerId}`,
    );
  }

  /** Updates a beneficial owner. */
  updateBeneficialOwner(
    businessId: string,
    ownerId: string,
    params: Partial<CreateBeneficialOwnerParams>,
  ): Promise<BeneficialOwner> {
    return this.http.patch<BeneficialOwner>(
      `/v1/businesses/${businessId}/beneficial_owners/${ownerId}`,
      params,
    );
  }

  // ── Authorized persons ────────────────────────────────────────────────────

  /** Adds an authorized person. Requires a change request unless they are a legal rep. */
  addAuthorizedPerson(
    businessId: string,
    personId: string,
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/businesses/${businessId}/authorized_persons`,
      { person_id: personId },
    );
  }

  /** Lists authorized persons on a business account. */
  listAuthorizedPersons(
    businessId: string,
  ): Promise<Record<string, unknown>[]> {
    return this.http.get<Record<string, unknown>[]>(
      `/v1/businesses/${businessId}/authorized_persons`,
    );
  }

  /** Retrieves a specific authorized person. */
  getAuthorizedPerson(
    businessId: string,
    personId: string,
  ): Promise<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(
      `/v1/businesses/${businessId}/authorized_persons/${personId}`,
    );
  }

  /** Removes an authorized person. */
  removeAuthorizedPerson(businessId: string, personId: string): Promise<void> {
    return this.http.delete<void>(
      `/v1/businesses/${businessId}/authorized_persons/${personId}`,
    );
  }

  // ── Signees ───────────────────────────────────────────────────────────────

  /** Adds a person as a signee for a business. */
  addSignee(
    businessId: string,
    personId: string,
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/businesses/${businessId}/signees`,
      { person_id: personId },
    );
  }

  /** Lists all signees for a business. */
  listSignees(businessId: string): Promise<Record<string, unknown>[]> {
    return this.http.get<Record<string, unknown>[]>(
      `/v1/businesses/${businessId}/signees`,
    );
  }

  /** Removes a signee. */
  removeSignee(businessId: string, personId: string): Promise<void> {
    return this.http.delete<void>(
      `/v1/businesses/${businessId}/signees/${personId}`,
    );
  }
}
