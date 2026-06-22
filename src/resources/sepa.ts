import type { HttpClient } from "../utils/http.js";
import type {
  CreditTransfer,
  CreateCreditTransferParams,
  InstantReachability,
  Mandate,
  CreateMandateParams,
  CreateDirectDebitParams,
  PageResponse,
  ListParams,
} from "../types/index.js";

export class SEPAResource {
  constructor(private readonly http: HttpClient) {}

  // ── SEPA Credit Transfers ─────────────────────────────────────────────────

  /**
   * Creates a SEPA Credit Transfer for a person's account.
   * Triggers a change request (SCA) unless using a trusted IBAN.
   * A 202 response includes `change_request_id`.
   */
  createPersonCreditTransfer(
    personId: string,
    accountId: string,
    params: CreateCreditTransferParams,
  ): Promise<CreditTransfer> {
    return this.http.post<CreditTransfer>(
      `/v1/persons/${personId}/accounts/${accountId}/transactions/sepa_credit_transfer`,
      params,
    );
  }

  /** Lists SEPA credit transfers for a person's account. */
  listPersonCreditTransfers(
    personId: string,
    accountId: string,
    params?: ListParams,
  ): Promise<PageResponse<CreditTransfer>> {
    return this.http.listPage<CreditTransfer>(
      `/v1/persons/${personId}/accounts/${accountId}/transactions/sepa_credit_transfer`,
      params,
    );
  }

  /**
   * Creates a SEPA Credit Transfer for a business account.
   * Triggers a change request (SCA).
   */
  createBusinessCreditTransfer(
    businessId: string,
    accountId: string,
    params: CreateCreditTransferParams,
  ): Promise<CreditTransfer> {
    return this.http.post<CreditTransfer>(
      `/v1/businesses/${businessId}/accounts/${accountId}/transactions/sepa_credit_transfer`,
      params,
    );
  }

  /** Lists SEPA credit transfers for a business account. */
  listBusinessCreditTransfers(
    businessId: string,
    accountId: string,
    params?: ListParams,
  ): Promise<PageResponse<CreditTransfer>> {
    return this.http.listPage<CreditTransfer>(
      `/v1/businesses/${businessId}/accounts/${accountId}/transactions/sepa_credit_transfer`,
      params,
    );
  }

  // ── Instant SEPA Credit Transfers ─────────────────────────────────────────

  /**
   * Checks if a recipient bank IBAN is reachable for Instant SEPA.
   * Must be called before initiating any Instant SCT.
   */
  checkInstantReachability(iban: string): Promise<InstantReachability> {
    return this.http.get<InstantReachability>(
      "/v1/instant_sepa_credit_transfer_reachability",
      { query: { iban } },
    );
  }

  /**
   * Creates an Instant SEPA Credit Transfer for a person's account.
   * Requires 2FA. Monitor `INSTANT_SEPA_CREDIT_TRANSFER_FAILED` webhook.
   */
  createInstantPersonTransfer(
    personId: string,
    accountId: string,
    params: CreateCreditTransferParams,
  ): Promise<CreditTransfer> {
    return this.http.post<CreditTransfer>(
      `/v1/persons/${personId}/accounts/${accountId}/transactions/instant_sepa_credit_transfer`,
      params,
    );
  }

  /** Creates an Instant SEPA Credit Transfer for a business account. */
  createInstantBusinessTransfer(
    businessId: string,
    accountId: string,
    params: CreateCreditTransferParams,
  ): Promise<CreditTransfer> {
    return this.http.post<CreditTransfer>(
      `/v1/businesses/${businessId}/accounts/${accountId}/transactions/instant_sepa_credit_transfer`,
      params,
    );
  }

  /** Creates an Instant SCT to a reference account. */
  createInstantReferenceAccountTransfer(
    accountId: string,
    params: CreateCreditTransferParams,
  ): Promise<CreditTransfer> {
    return this.http.post<CreditTransfer>(
      `/v1/accounts/${accountId}/transactions/reference_account_payout`,
      { ...params, rail: "sepa_instant" },
    );
  }

  // ── SEPA Direct Debit ─────────────────────────────────────────────────────

  /**
   * Creates a SEPA Direct Debit mandate for a person's account.
   * The mandate must be signed before the first SDD can be initiated.
   */
  createPersonMandate(
    personId: string,
    accountId: string,
    params: CreateMandateParams,
  ): Promise<Mandate> {
    return this.http.post<Mandate>(
      `/v1/persons/${personId}/accounts/${accountId}/mandates`,
      params,
    );
  }

  /** Lists mandates for a person's account. */
  listPersonMandates(personId: string, accountId: string): Promise<Mandate[]> {
    return this.http.get<Mandate[]>(
      `/v1/persons/${personId}/accounts/${accountId}/mandates`,
    );
  }

  /** Retrieves a specific mandate. */
  getPersonMandate(
    personId: string,
    accountId: string,
    mandateId: string,
  ): Promise<Mandate> {
    return this.http.get<Mandate>(
      `/v1/persons/${personId}/accounts/${accountId}/mandates/${mandateId}`,
    );
  }

  /** Signs a mandate, activating it for SDD use. */
  signPersonMandate(
    personId: string,
    accountId: string,
    mandateId: string,
  ): Promise<Mandate> {
    return this.http.post<Mandate>(
      `/v1/persons/${personId}/accounts/${accountId}/mandates/${mandateId}/sign`,
      {},
    );
  }

  /** Creates a SEPA Direct Debit from a person's account. */
  createPersonDirectDebit(
    personId: string,
    accountId: string,
    params: CreateDirectDebitParams,
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/persons/${personId}/accounts/${accountId}/transactions/sepa_direct_debit`,
      params,
    );
  }

  /** Creates a SEPA Direct Debit mandate for a business account. */
  createBusinessMandate(
    businessId: string,
    accountId: string,
    params: CreateMandateParams,
  ): Promise<Mandate> {
    return this.http.post<Mandate>(
      `/v1/businesses/${businessId}/accounts/${accountId}/mandates`,
      params,
    );
  }

  /** Lists mandates for a business account. */
  listBusinessMandates(
    businessId: string,
    accountId: string,
  ): Promise<Mandate[]> {
    return this.http.get<Mandate[]>(
      `/v1/businesses/${businessId}/accounts/${accountId}/mandates`,
    );
  }

  /** Creates a SEPA Direct Debit from a business account. */
  createBusinessDirectDebit(
    businessId: string,
    accountId: string,
    params: CreateDirectDebitParams,
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/businesses/${businessId}/accounts/${accountId}/transactions/sepa_direct_debit`,
      params,
    );
  }
}
