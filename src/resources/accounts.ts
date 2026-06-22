import type { HttpClient } from "../utils/http.js";
import type {
  Account,
  Balance,
  Booking,
  Reservation,
  Seizure,
  BankStatement,
  TrustedIban,
  VirtualIban,
  IbanLookupResult,
  ReferenceAccount,
  TaxExemption,
  ClosureRequest,
  PageResponse,
  ListParams,
} from "../types/index.js";

export interface ListBookingsParams extends ListParams {
  from_booking_date?: string;
  to_booking_date?: string;
  transaction_type?: string;
}

export class AccountsResource {
  constructor(private readonly http: HttpClient) {}

  // ── Generic account endpoints ─────────────────────────────────────────────

  /** Lists all accounts across the partner. */
  list(params?: ListParams): Promise<PageResponse<Account>> {
    return this.http.listPage<Account>("/v1/accounts", params);
  }

  /** Retrieves a specific account by ID. */
  get(accountId: string): Promise<Account> {
    return this.http.get<Account>(`/v1/accounts/${accountId}`);
  }

  /**
   * Retrieves the balance for an account.
   * Returns both `balance` (booked) and `available_balance` (after reservations).
   */
  getBalance(accountId: string): Promise<Balance> {
    return this.http.get<Balance>(`/v1/accounts/${accountId}/balance`);
  }

  /**
   * Returns average daily balance over a date range (up to 1 year).
   * Future dates use the latest known balance.
   */
  getAverageDailyBalance(
    accountId: string,
    params: { from: string; to: string },
  ): Promise<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(
      `/v1/accounts/${accountId}/average_daily_balance`,
      { query: params },
    );
  }

  /** Lists bookings for an account. */
  listBookings(
    accountId: string,
    params?: ListBookingsParams,
  ): Promise<PageResponse<Booking>> {
    const {
      from_booking_date,
      to_booking_date,
      transaction_type,
      page,
      per_page,
      after,
      before,
    } = params ?? {};

    const listParams: ListParams = {};
    if (page !== undefined) listParams.page = page;
    if (per_page !== undefined) listParams.per_page = per_page;
    if (after !== undefined) listParams.after = after;
    if (before !== undefined) listParams.before = before;

    const extraQuery: Record<string, string | number | boolean | undefined> =
      {};
    if (from_booking_date) extraQuery["from_booking_date"] = from_booking_date;
    if (to_booking_date) extraQuery["to_booking_date"] = to_booking_date;
    if (transaction_type) extraQuery["transaction_type"] = transaction_type;

    return this.http.listPage<Booking>(
      `/v1/accounts/${accountId}/bookings`,
      listParams,
      { query: Object.keys(extraQuery).length > 0 ? extraQuery : undefined },
    );
  }

  /** Streams all bookings across pages. */
  listAllBookings(
    accountId: string,
    params?: ListBookingsParams,
  ): AsyncGenerator<PageResponse<Booking>> {
    const {
      from_booking_date,
      to_booking_date,
      transaction_type,
      ...listParams
    } = params ?? {};
    const query: Record<string, string | number | boolean | undefined> = {
      ...(from_booking_date && { from_booking_date }),
      ...(to_booking_date && { to_booking_date }),
      ...(transaction_type && { transaction_type }),
    };
    return this.http.paginate<Booking>(
      `/v1/accounts/${accountId}/bookings`,
      listParams,
      { query },
    );
  }

  /** Lists rejected/returned incoming transactions. */
  listRejectedIncomingTransactions(
    accountId: string,
  ): Promise<Record<string, unknown>[]> {
    return this.http.get<Record<string, unknown>[]>(
      `/v1/accounts/${accountId}/rejected_incoming_transactions`,
    );
  }

  /**
   * Lists outstanding reservations.
   * Use `apiVersion: "2022-07-18"` for the new reservation format.
   */
  listReservations(
    accountId: string,
    options?: { apiVersion?: string },
  ): Promise<PageResponse<Reservation>> {
    return this.http.get<PageResponse<Reservation>>(
      `/v1/accounts/${accountId}/reservations`,
      { apiVersion: options?.apiVersion },
    );
  }

  /** Lists seizures for an account. */
  listSeizures(accountId: string): Promise<Seizure[]> {
    return this.http.get<Seizure[]>(`/v1/accounts/${accountId}/seizures`);
  }

  // ── Person accounts ───────────────────────────────────────────────────────

  /** Lists all accounts for a person. */
  listPersonAccounts(personId: string): Promise<Account[]> {
    return this.http.get<Account[]>(`/v1/persons/${personId}/accounts`);
  }

  /** Retrieves a specific account for a person. */
  getPersonAccount(personId: string, accountId: string): Promise<Account> {
    return this.http.get<Account>(
      `/v1/persons/${personId}/accounts/${accountId}`,
    );
  }

  /** Updates a person's account. */
  updatePersonAccount(
    personId: string,
    accountId: string,
    params: Record<string, unknown>,
  ): Promise<Account> {
    return this.http.patch<Account>(
      `/v1/persons/${personId}/accounts/${accountId}`,
      params,
    );
  }

  // ── Business accounts ─────────────────────────────────────────────────────

  /** Lists all accounts for a business. */
  listBusinessAccounts(businessId: string): Promise<Account[]> {
    return this.http.get<Account[]>(`/v1/businesses/${businessId}/accounts`);
  }

  /** Retrieves a specific account for a business. */
  getBusinessAccount(businessId: string, accountId: string): Promise<Account> {
    return this.http.get<Account>(
      `/v1/businesses/${businessId}/accounts/${accountId}`,
    );
  }

  // ── Account closure requests ──────────────────────────────────────────────

  /** Creates an account closure request. */
  createClosureRequest(
    accountId: string,
    params?: Record<string, unknown>,
  ): Promise<ClosureRequest> {
    return this.http.post<ClosureRequest>(
      `/v1/accounts/${accountId}/closure_requests`,
      params ?? {},
    );
  }

  /** Lists all closure requests. */
  listClosureRequests(): Promise<ClosureRequest[]> {
    return this.http.get<ClosureRequest[]>("/v1/account_closure_requests");
  }

  /** Retrieves a specific closure request. */
  getClosureRequest(requestId: string): Promise<ClosureRequest> {
    return this.http.get<ClosureRequest>(
      `/v1/account_closure_requests/${requestId}`,
    );
  }

  // ── Reference accounts ────────────────────────────────────────────────────

  /**
   * Adds a reference account (external IBAN) to a person's account.
   * Requires a signed SDD mandate first.
   */
  createPersonReferenceAccount(
    personId: string,
    accountId: string,
    params: { iban: string; name?: string },
  ): Promise<ReferenceAccount> {
    return this.http.post<ReferenceAccount>(
      `/v1/persons/${personId}/accounts/${accountId}/reference_accounts`,
      params,
    );
  }

  /** Lists reference accounts for a person's account. */
  listPersonReferenceAccounts(
    personId: string,
    accountId: string,
  ): Promise<ReferenceAccount[]> {
    return this.http.get<ReferenceAccount[]>(
      `/v1/persons/${personId}/accounts/${accountId}/reference_accounts`,
    );
  }

  /** Creates a reference account for a business. */
  createBusinessReferenceAccount(
    businessId: string,
    accountId: string,
    params: { iban: string; name?: string },
  ): Promise<ReferenceAccount> {
    return this.http.post<ReferenceAccount>(
      `/v1/businesses/${businessId}/accounts/${accountId}/reference_accounts`,
      params,
    );
  }

  /** Lists reference accounts for a business account. */
  listBusinessReferenceAccounts(
    businessId: string,
    accountId: string,
  ): Promise<ReferenceAccount[]> {
    return this.http.get<ReferenceAccount[]>(
      `/v1/businesses/${businessId}/accounts/${accountId}/reference_accounts`,
    );
  }

  // ── Fee collection ────────────────────────────────────────────────────────

  /** Debits a fee from a customer's account. Solaris pays out to partner monthly. */
  createFee(
    accountId: string,
    params: { amount: number; currency: string; note?: string },
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/accounts/${accountId}/transactions/fees`,
      params,
    );
  }

  /** Lists fee transactions for an account. */
  listFees(accountId: string): Promise<Record<string, unknown>[]> {
    return this.http.get<Record<string, unknown>[]>(
      `/v1/accounts/${accountId}/transactions/fees`,
    );
  }

  // ── Bank statements ───────────────────────────────────────────────────────

  /** Generates a bank statement (idempotent by date range). */
  createBankStatement(
    accountId: string,
    params: { from_date: string; to_date: string },
  ): Promise<BankStatement> {
    return this.http.post<BankStatement>(
      `/v1/accounts/${accountId}/bank_statements`,
      params,
    );
  }

  /** Lists bank statements for an account. */
  listBankStatements(accountId: string): Promise<BankStatement[]> {
    return this.http.get<BankStatement[]>(
      `/v1/accounts/${accountId}/bank_statements`,
    );
  }

  /** Lists bookings within a specific bank statement. */
  listBankStatementBookings(
    accountId: string,
    statementId: string,
  ): Promise<Booking[]> {
    return this.http.get<Booking[]>(
      `/v1/accounts/${accountId}/bank_statements/${statementId}/bookings`,
    );
  }

  /** Creates a statement of account. */
  createAccountStatement(
    accountId: string,
    params: { interval: string; year: number; period?: number },
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/accounts/${accountId}/statements_of_account`,
      params,
    );
  }

  // ── Fee summary statements ────────────────────────────────────────────────

  /**
   * Creates an on-demand fee summary statement.
   * Triggers `POSTBOX_ITEM_CREATED` webhook when ready.
   */
  createFeeSummaryStatement(
    accountId: string,
    params?: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/accounts/${accountId}/fee_summary_statements`,
      params ?? {},
    );
  }

  /** Lists fee summary statements for an account. */
  listFeeSummaryStatements(
    accountId: string,
  ): Promise<Record<string, unknown>[]> {
    return this.http.get<Record<string, unknown>[]>(
      `/v1/accounts/${accountId}/fee_summary_statements`,
    );
  }

  // ── Messages ──────────────────────────────────────────────────────────────

  /** Lists messages for a person. */
  listPersonMessages(personId: string): Promise<Record<string, unknown>[]> {
    return this.http.get<Record<string, unknown>[]>(
      `/v1/persons/${personId}/messages`,
    );
  }

  /** Retrieves a specific message for a person. */
  getPersonMessage(
    personId: string,
    messageId: string,
  ): Promise<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(
      `/v1/persons/${personId}/messages/${messageId}`,
    );
  }

  // ── Trusted IBANs ─────────────────────────────────────────────────────────

  /**
   * Adds a trusted IBAN. Trusted IBANs bypass 2FA for transfers.
   * Triggers a change request.
   */
  addTrustedIban(
    accountId: string,
    iban: string,
    name?: string,
  ): Promise<TrustedIban> {
    return this.http.post<TrustedIban>(
      `/v1/accounts/${accountId}/trusted_ibans`,
      { iban, name },
    );
  }

  /** Lists trusted IBANs for an account. */
  listTrustedIbans(accountId: string): Promise<TrustedIban[]> {
    return this.http.get<TrustedIban[]>(
      `/v1/accounts/${accountId}/trusted_ibans`,
    );
  }

  /** Deletes a trusted IBAN. Triggers a change request. */
  deleteTrustedIban(accountId: string, ibanId: string): Promise<void> {
    return this.http.delete<void>(
      `/v1/accounts/${accountId}/trusted_ibans/${ibanId}`,
    );
  }

  // ── Virtual IBANs ─────────────────────────────────────────────────────────

  /** Creates a virtual IBAN for an account. */
  createVirtualIban(accountId: string): Promise<VirtualIban> {
    return this.http.post<VirtualIban>(
      `/v1/accounts/${accountId}/virtual_ibans`,
      {},
    );
  }

  /** Lists virtual IBANs for an account. */
  listVirtualIbans(accountId: string): Promise<VirtualIban[]> {
    return this.http.get<VirtualIban[]>(
      `/v1/accounts/${accountId}/virtual_ibans`,
    );
  }

  /** Enables a virtual IBAN. */
  enableVirtualIban(
    accountId: string,
    virtualIbanId: string,
  ): Promise<VirtualIban> {
    return this.http.post<VirtualIban>(
      `/v1/accounts/${accountId}/virtual_ibans/${virtualIbanId}/enable`,
      {},
    );
  }

  /** Disables a virtual IBAN. */
  disableVirtualIban(
    accountId: string,
    virtualIbanId: string,
  ): Promise<VirtualIban> {
    return this.http.post<VirtualIban>(
      `/v1/accounts/${accountId}/virtual_ibans/${virtualIbanId}/disable`,
      {},
    );
  }

  // ── IBAN validation ───────────────────────────────────────────────────────

  /** Validates an IBAN and returns associated bank details. */
  validateIban(iban: string): Promise<IbanLookupResult> {
    return this.http.post<IbanLookupResult>("/v1/iban_lookups", { iban });
  }

  // ── Savings accounts (Tagesgeld) ──────────────────────────────────────────

  /** Maps a savings account to a main current account. */
  mapSavingsAccount(
    mainAccountId: string,
    savingsAccountId: string,
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/accounts/${mainAccountId}/savings_accounts`,
      { savings_account_id: savingsAccountId },
    );
  }

  /** Transfers funds from current to savings account. */
  savingsPayIn(
    mainAccountId: string,
    savingsAccountId: string,
    params: { amount: number; currency: string },
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/accounts/${mainAccountId}/savings_accounts/${savingsAccountId}/pay_in`,
      params,
    );
  }

  /** Transfers funds from savings to current account. */
  savingsPayOut(
    mainAccountId: string,
    savingsAccountId: string,
    params: { amount: number; currency: string },
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/accounts/${mainAccountId}/savings_accounts/${savingsAccountId}/pay_out`,
      params,
    );
  }

  /** Returns interest details for a person's savings account. */
  getPersonInterestDetails(
    personId: string,
    accountId: string,
  ): Promise<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(
      `/v1/persons/${personId}/accounts/${accountId}/interest_details`,
    );
  }

  /** Returns interest details for a business savings account. */
  getBusinessInterestDetails(
    businessId: string,
    accountId: string,
  ): Promise<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(
      `/v1/businesses/${businessId}/accounts/${accountId}/interest_details`,
    );
  }

  // ── Tax exemption orders ──────────────────────────────────────────────────

  /** Creates a tax exemption order (Freistellungsauftrag). */
  createTaxExemption(
    personId: string,
    params: { amount_cents: number; valid_from: string; valid_until?: string },
  ): Promise<TaxExemption> {
    return this.http.post<TaxExemption>(
      `/v1/persons/${personId}/tax_exemptions`,
      params,
    );
  }

  /** Retrieves a tax exemption. */
  getTaxExemption(
    personId: string,
    exemptionId: string,
  ): Promise<TaxExemption> {
    return this.http.get<TaxExemption>(
      `/v1/persons/${personId}/tax_exemptions/${exemptionId}`,
    );
  }

  /** Updates a tax exemption. */
  updateTaxExemption(
    personId: string,
    exemptionId: string,
    params: Partial<{
      amount_cents: number;
      valid_from: string;
      valid_until: string;
    }>,
  ): Promise<TaxExemption> {
    return this.http.patch<TaxExemption>(
      `/v1/persons/${personId}/tax_exemptions/${exemptionId}`,
      params,
    );
  }

  /** Closes a tax exemption order. */
  closeTaxExemption(
    personId: string,
    exemptionId: string,
  ): Promise<TaxExemption> {
    return this.http.post<TaxExemption>(
      `/v1/persons/${personId}/tax_exemptions/${exemptionId}/close`,
      {},
    );
  }

  /**
   * Requests tax exemption utilization data.
   * Triggers `TAX_EXEMPTION_UTILIZATION` webhook when ready.
   */
  requestTaxExemptionUtilization(
    personId: string,
    exemptionId: string,
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/persons/${personId}/tax_exemptions/${exemptionId}/utilization`,
      {},
    );
  }
}
