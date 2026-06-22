import type { HttpClient } from "../utils/http.js";
import type {
  Loan,
  RepaymentSchedule,
  DunningCase,
  ConsumerLoanApplication,
  CreateConsumerLoanApplicationParams,
  LoanOffer,
  OverdraftApplication,
  SplitpayPlan,
  AccountSnapshot,
  TradeFinanceApplication,
  Trade,
  PageResponse,
  ListParams,
} from "../types/index.js";

export class LendingResource {
  constructor(private readonly http: HttpClient) {}

  // ── Loan servicing ────────────────────────────────────────────────────────

  /** Lists all loans across all customers. */
  listLoans(
    params?: ListParams & { status?: string },
  ): Promise<PageResponse<Loan>> {
    const { status, ...listParams } = params ?? {};
    return this.http.listPage<Loan>("/v1/loans", listParams, {
      query: status ? { status } : undefined,
    });
  }

  /** Retrieves a specific loan. */
  getLoan(loanId: string): Promise<Loan> {
    return this.http.get<Loan>(`/v1/loans/${loanId}`);
  }

  /**
   * Returns the full repayment schedule for a loan.
   * Includes balance, fees, penalties, interest, and installments.
   */
  getRepaymentSchedule(loanId: string): Promise<RepaymentSchedule> {
    return this.http.get<RepaymentSchedule>(
      `/v1/loans/${loanId}/repayment_schedule`,
    );
  }

  /** Returns the full repayment history (all past SDD/SCT transactions). */
  getRepaymentHistory(loanId: string): Promise<Record<string, unknown>[]> {
    return this.http.get<Record<string, unknown>[]>(
      `/v1/loans/${loanId}/repayment_history`,
    );
  }

  /** Returns the active signed mandate for a credit line. */
  getCreditLineMandate(creditLineId: string): Promise<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(
      `/v1/credit_lines/${creditLineId}/active_mandate`,
    );
  }

  // ── Dunning cases ─────────────────────────────────────────────────────────

  /** Lists all dunning cases across all customers. */
  listDunningCases(params?: ListParams): Promise<PageResponse<DunningCase>> {
    return this.http.listPage<DunningCase>("/v1/dunning_cases", params);
  }

  /** Retrieves a specific dunning case. */
  getDunningCase(dunningCaseId: string): Promise<DunningCase> {
    return this.http.get<DunningCase>(`/v1/dunning_cases/${dunningCaseId}`);
  }

  /** Lists notifications for a dunning case. */
  listDunningNotifications(
    dunningCaseId: string,
  ): Promise<Record<string, unknown>[]> {
    return this.http.get<Record<string, unknown>[]>(
      `/v1/dunning_cases/${dunningCaseId}/notifications`,
    );
  }

  // ── Consumer loans ────────────────────────────────────────────────────────

  /**
   * Returns a non-binding offer based on self-declared financial info.
   * No person record required — useful for pre-qualification UX.
   */
  getAnonymousOffer(params: {
    amount: number;
    currency: string;
    term_months: number;
    monthly_income_cents: number;
    employment_status: string;
  }): Promise<LoanOffer[]> {
    return this.http.post<LoanOffer[]>(
      "/v1/anonymous_consumer_loan_offers",
      params,
    );
  }

  /** Returns representative 2/3 interest rates per loan term (regulatory disclosure). */
  getTwoThirdsRates(): Promise<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(
      "/v1/consumer_loans/two_thirds_rates",
    );
  }

  /**
   * Creates a consumer loan application. Triggers credit scoring.
   * Monitor `CONSUMER_LOAN_APPLICATION` webhook for status transitions.
   */
  createConsumerLoanApplication(
    personId: string,
    params: CreateConsumerLoanApplicationParams,
  ): Promise<ConsumerLoanApplication> {
    return this.http.post<ConsumerLoanApplication>(
      `/v1/persons/${personId}/consumer_loan_applications`,
      params,
    );
  }

  /** Retrieves a consumer loan application. */
  getConsumerLoanApplication(
    personId: string,
    applicationId: string,
  ): Promise<ConsumerLoanApplication> {
    return this.http.get<ConsumerLoanApplication>(
      `/v1/persons/${personId}/consumer_loan_applications/${applicationId}`,
    );
  }

  /** Skips the account snapshot step (when customer declines to share data). */
  skipAccountSnapshot(
    personId: string,
    applicationId: string,
  ): Promise<ConsumerLoanApplication> {
    return this.http.put<ConsumerLoanApplication>(
      `/v1/persons/${personId}/consumer_loan_applications/${applicationId}/skip_account_snapshot`,
      {},
    );
  }

  /** Links an account snapshot for final credit scoring. */
  linkAccountSnapshot(
    personId: string,
    applicationId: string,
    snapshotId: string,
  ): Promise<ConsumerLoanApplication> {
    return this.http.put<ConsumerLoanApplication>(
      `/v1/persons/${personId}/consumer_loan_applications/${applicationId}/account_snapshot`,
      { account_snapshot_id: snapshotId },
    );
  }

  /** Uploads a purchase contract for a financed good. */
  async uploadPurchaseContract(
    personId: string,
    applicationId: string,
    file: Blob | Uint8Array | ArrayBuffer,
    filename = "contract.pdf",
  ): Promise<ConsumerLoanApplication> {
    const form = new FormData();
    const blob =
      file instanceof Blob
        ? file
        : new Blob([file as ArrayBuffer], { type: "application/pdf" });
    form.append("file", blob, filename);
    return this.http.upload<ConsumerLoanApplication>(
      `/v1/persons/${personId}/consumer_loan_applications/${applicationId}/upload_purchase_contract`,
      form,
    );
  }

  /** Subsidizes a loan offer to reduce the interest rate. */
  subsidizeOffer(
    personId: string,
    applicationId: string,
    offerId: string,
    params: Record<string, unknown>,
  ): Promise<LoanOffer> {
    return this.http.post<LoanOffer>(
      `/v1/persons/${personId}/consumer_loan_applications/${applicationId}/offers/${offerId}/subsidize`,
      params,
    );
  }

  /**
   * Downloads the SECCI pre-contract PDF for a loan offer.
   * **Required by EU Consumer Credit Directive** — must be shown to the customer before signing.
   */
  getSECCI(
    personId: string,
    applicationId: string,
    offerId: string,
  ): Promise<ArrayBuffer> {
    return this.http.get<ArrayBuffer>(
      `/v1/persons/${personId}/consumer_loan_applications/${applicationId}/offers/${offerId}/pre_contract`,
    );
  }

  /**
   * Downloads the final loan contract PDF for e-signing.
   * Only available after SECCI has been presented.
   */
  getContract(
    personId: string,
    applicationId: string,
    offerId: string,
  ): Promise<ArrayBuffer> {
    return this.http.get<ArrayBuffer>(
      `/v1/persons/${personId}/consumer_loan_applications/${applicationId}/offers/${offerId}/contract`,
    );
  }

  /**
   * Creates the loan and initiates payout.
   * Final step — after the customer has reviewed SECCI and signed the contract.
   */
  createLoan(
    personId: string,
    applicationId: string,
    params: { offer_id: string; signing_id?: string },
  ): Promise<Loan> {
    return this.http.put<Loan>(
      `/v1/persons/${personId}/consumer_loan_applications/${applicationId}/consumer_loan`,
      params,
    );
  }

  // ── Overdraft ─────────────────────────────────────────────────────────────

  /** Creates an overdraft application for a person. */
  createOverdraftApplication(
    personId: string,
    params: Record<string, unknown>,
  ): Promise<OverdraftApplication> {
    return this.http.post<OverdraftApplication>(
      `/v1/persons/${personId}/overdraft_applications`,
      params,
    );
  }

  /** Retrieves an overdraft application. */
  getOverdraftApplication(
    personId: string,
    applicationId: string,
  ): Promise<OverdraftApplication> {
    return this.http.get<OverdraftApplication>(
      `/v1/persons/${personId}/overdraft_applications/${applicationId}`,
    );
  }

  /** Lists overdraft applications for a person. */
  listOverdraftApplications(personId: string): Promise<OverdraftApplication[]> {
    return this.http.get<OverdraftApplication[]>(
      `/v1/persons/${personId}/overdraft_applications`,
    );
  }

  /** Retrieves the current overdraft facility for an account. */
  getOverdraft(
    personId: string,
    accountId: string,
  ): Promise<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(
      `/v1/persons/${personId}/accounts/${accountId}/overdraft`,
    );
  }

  /** Activates a granted overdraft on an account. */
  activateOverdraft(
    personId: string,
    accountId: string,
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/persons/${personId}/accounts/${accountId}/overdraft/activate`,
      {},
    );
  }

  // ── Splitpay (BNPL) ───────────────────────────────────────────────────────

  /** Creates a Splitpay installment plan for an eligible booking. */
  createSplitpayPlan(
    personId: string,
    bookingId: string,
    params: { installments: number },
  ): Promise<SplitpayPlan> {
    return this.http.post<SplitpayPlan>(
      `/v1/persons/${personId}/bookings/${bookingId}/splitpay_plans`,
      params,
    );
  }

  /** Retrieves a Splitpay plan. */
  getSplitpayPlan(
    personId: string,
    bookingId: string,
    planId: string,
  ): Promise<SplitpayPlan> {
    return this.http.get<SplitpayPlan>(
      `/v1/persons/${personId}/bookings/${bookingId}/splitpay_plans/${planId}`,
    );
  }

  /** Lists Splitpay plans for a person. */
  listSplitpayPlans(personId: string): Promise<SplitpayPlan[]> {
    return this.http.get<SplitpayPlan[]>(
      `/v1/persons/${personId}/splitpay_plans`,
    );
  }

  /** Returns eligible bookings for Splitpay. */
  listSplitpayEligibleBookings(
    personId: string,
  ): Promise<Record<string, unknown>[]> {
    return this.http.get<Record<string, unknown>[]>(
      `/v1/persons/${personId}/splitpay_eligible_bookings`,
    );
  }

  /** Cancels a Splitpay plan. */
  cancelSplitpayPlan(personId: string, planId: string): Promise<SplitpayPlan> {
    return this.http.post<SplitpayPlan>(
      `/v1/persons/${personId}/splitpay_plans/${planId}/cancel`,
      {},
    );
  }

  // ── Account snapshots ─────────────────────────────────────────────────────

  /**
   * Creates an account snapshot session.
   * Returns a `url` to redirect the customer to connect their bank.
   */
  createAccountSnapshot(
    personId: string,
    params: { redirect_url?: string },
  ): Promise<AccountSnapshot> {
    return this.http.post<AccountSnapshot>(
      `/v1/persons/${personId}/account_snapshots`,
      params,
    );
  }

  /** Retrieves an account snapshot. */
  getAccountSnapshot(
    personId: string,
    snapshotId: string,
  ): Promise<AccountSnapshot> {
    return this.http.get<AccountSnapshot>(
      `/v1/persons/${personId}/account_snapshots/${snapshotId}`,
    );
  }

  /** Lists account snapshots for a person. */
  listAccountSnapshots(personId: string): Promise<AccountSnapshot[]> {
    return this.http.get<AccountSnapshot[]>(
      `/v1/persons/${personId}/account_snapshots`,
    );
  }

  // ── Trade finance ─────────────────────────────────────────────────────────

  /**
   * Applies for a trade finance credit line for a business.
   * Applications are manually reviewed by Solaris.
   */
  createTradeFinanceApplication(
    businessId: string,
    params: {
      requested_credit_limit?: number;
      currency?: string;
      purpose?: string;
    },
  ): Promise<TradeFinanceApplication> {
    return this.http.post<TradeFinanceApplication>(
      `/v1/businesses/${businessId}/trade_finance_applications`,
      params,
    );
  }

  /** Retrieves a trade finance application. */
  getTradeFinanceApplication(
    businessId: string,
    applicationId: string,
  ): Promise<TradeFinanceApplication> {
    return this.http.get<TradeFinanceApplication>(
      `/v1/businesses/${businessId}/trade_finance_applications/${applicationId}`,
    );
  }

  /** Attaches pre-uploaded documents to a trade finance application. */
  attachTradeFinanceApplicationDocument(
    businessId: string,
    applicationId: string,
    params: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/businesses/${businessId}/trade_finance_applications/${applicationId}/documents`,
      params,
    );
  }

  /**
   * Attaches a business account to the trade credit line.
   * Required before creating trades.
   */
  attachTradeFinanceAccount(
    businessId: string,
    accountId: string,
  ): Promise<Record<string, unknown>> {
    return this.http.patch<Record<string, unknown>>(
      `/v1/businesses/${businessId}/trade_credit_line`,
      { account_id: accountId },
    );
  }

  /** Creates a trade against the business's approved credit line. */
  createTrade(
    businessId: string,
    params: {
      amount: number;
      currency: string;
      supplier_name?: string;
      invoice_number?: string;
    },
  ): Promise<Trade> {
    return this.http.post<Trade>(
      `/v1/businesses/${businessId}/trade_credit_line/trades`,
      params,
    );
  }

  /** Retrieves a specific trade. */
  getTrade(businessId: string, tradeId: string): Promise<Trade> {
    return this.http.get<Trade>(
      `/v1/businesses/${businessId}/trade_credit_line/trades/${tradeId}`,
    );
  }

  /** Lists all trades for a business. */
  listTrades(businessId: string): Promise<Trade[]> {
    return this.http.get<Trade[]>(
      `/v1/businesses/${businessId}/trade_credit_line/trades`,
    );
  }

  /** Attaches an invoice or supporting document to a trade. */
  attachTradeDocument(
    businessId: string,
    tradeId: string,
    params: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/businesses/${businessId}/trade_credit_line/trades/${tradeId}/documents`,
      params,
    );
  }

  /**
   * Adds a payback plan to a trade.
   * Triggers payout to the supplier and sets repayment dates.
   */
  setPaybackPlan(
    businessId: string,
    tradeId: string,
    params: {
      repayment_date: string;
      disbursement_date: string;
    },
  ): Promise<Trade> {
    return this.http.put<Trade>(
      `/v1/businesses/${businessId}/trade_credit_line/trades/${tradeId}/payback_plan`,
      params,
    );
  }
}
