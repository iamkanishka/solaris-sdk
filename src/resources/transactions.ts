import type { HttpClient } from "../utils/http.js";
import type {
  CashOperation,
  CashOperationType,
  CashOperationStatus,
  InstantTopUp,
  PartnerRemittance,
  TransferRequest,
  PageResponse,
  ListParams,
} from "../types/index.js";

export class TransactionsResource {
  constructor(private readonly http: HttpClient) {}

  // ── Cash operations (Viacash) ─────────────────────────────────────────────

  /**
   * Creates a cash operation barcode for in/out at Viacash retailers.
   * Requires a change request. One active operation per type per person.
   */
  createCashOperation(
    accountId: string,
    params: {
      operation_type: CashOperationType;
      amount: number;
      currency: string;
    },
  ): Promise<CashOperation> {
    return this.http.post<CashOperation>(
      `/v1/accounts/${accountId}/cash_operations`,
      params,
    );
  }

  /** Retrieves a specific cash operation. */
  getCashOperation(
    accountId: string,
    operationId: string,
  ): Promise<CashOperation> {
    return this.http.get<CashOperation>(
      `/v1/accounts/${accountId}/cash_operations/${operationId}`,
    );
  }

  /** Lists cash operations for an account. */
  listCashOperations(
    accountId: string,
    params?: ListParams,
  ): Promise<PageResponse<CashOperation>> {
    return this.http.listPage<CashOperation>(
      `/v1/accounts/${accountId}/cash_operations`,
      params,
    );
  }

  /**
   * Cancels a cash operation. Only possible for PENDING or CREATED status.
   * Triggers `CASH_OPERATION_STATUS_CHANGED` webhook.
   */
  cancelCashOperation(accountId: string, operationId: string): Promise<void> {
    return this.http.delete<void>(
      `/v1/accounts/${accountId}/cash_operations/${operationId}`,
    );
  }

  /**
   * **Sandbox only.** Manually sets a cash operation status for testing.
   */
  sandboxSetCashOperationStatus(
    accountId: string,
    operationId: string,
    status: CashOperationStatus,
  ): Promise<CashOperation> {
    return this.http.patch<CashOperation>(
      `/v1/accounts/${accountId}/cash_operations/${operationId}`,
      { status },
    );
  }

  // ── Instant top-ups (card-based funding) ──────────────────────────────────

  /**
   * Creates an instant top-up via card acquirer (e.g. Stripe).
   * Returns a `client_secret` for use with Stripe PaymentIntent.
   */
  createInstantTopUp(
    accountId: string,
    params: {
      amount: number;
      currency: string;
      payment_method_id?: string;
    },
  ): Promise<InstantTopUp> {
    return this.http.post<InstantTopUp>(
      `/v1/accounts/${accountId}/instant_top_ups`,
      params,
    );
  }

  /** Lists instant top-ups for an account. */
  listInstantTopUps(
    accountId: string,
    params?: ListParams,
  ): Promise<PageResponse<InstantTopUp>> {
    return this.http.listPage<InstantTopUp>(
      `/v1/accounts/${accountId}/instant_top_ups`,
      params,
    );
  }

  /** Retrieves a specific instant top-up. */
  getInstantTopUp(accountId: string, topUpId: string): Promise<InstantTopUp> {
    return this.http.get<InstantTopUp>(
      `/v1/accounts/${accountId}/instant_top_ups/${topUpId}`,
    );
  }

  /** Cancels an instant top-up. */
  cancelInstantTopUp(accountId: string, topUpId: string): Promise<void> {
    return this.http.delete<void>(
      `/v1/accounts/${accountId}/instant_top_ups/${topUpId}`,
    );
  }

  /** Lists saved instant top-up payment methods for a person. */
  listTopUpPaymentMethods(
    personId: string,
  ): Promise<Record<string, unknown>[]> {
    return this.http.get<Record<string, unknown>[]>(
      `/v1/persons/${personId}/instant_top_up_payment_methods`,
    );
  }

  /** Deletes a stored top-up payment method. */
  deleteTopUpPaymentMethod(personId: string, methodId: string): Promise<void> {
    return this.http.delete<void>(
      `/v1/persons/${personId}/instant_top_up_payment_methods/${methodId}`,
    );
  }

  // ── Intra-customer transfers ───────────────────────────────────────────────

  /**
   * Transfers funds between a customer's own accounts.
   * Does not require a change request.
   */
  createIntraCustomerTransfer(params: {
    sender_account_id: string;
    receiver_account_id: string;
    amount: number;
    currency: string;
    reference?: string;
  }): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      "/v1/intra_customer_transfers",
      params,
    );
  }

  // ── Partner remittances ───────────────────────────────────────────────────

  /** Creates a partner remittance. Requires a change request. */
  createPartnerRemittance(params: {
    account_id: string;
    amount: number;
    currency: string;
    description?: string;
  }): Promise<PartnerRemittance> {
    return this.http.post<PartnerRemittance>("/v1/partner_remittances", params);
  }

  /** Retrieves a partner remittance. */
  getPartnerRemittance(remittanceId: string): Promise<PartnerRemittance> {
    return this.http.get<PartnerRemittance>(
      `/v1/partner_remittances/${remittanceId}`,
    );
  }

  /** Lists all partner remittances. */
  listPartnerRemittances(
    params?: ListParams,
  ): Promise<PageResponse<PartnerRemittance>> {
    return this.http.listPage<PartnerRemittance>(
      "/v1/partner_remittances",
      params,
    );
  }

  /**
   * Refunds a partner remittance. Status must be COMPLETED.
   * Triggers a BOOKING webhook on success.
   */
  refundPartnerRemittance(remittanceId: string): Promise<PartnerRemittance> {
    return this.http.post<PartnerRemittance>(
      `/v1/partner_remittances/${remittanceId}/refund`,
      {},
    );
  }

  // ── Reference account payouts ─────────────────────────────────────────────

  /** Initiates a payout to a person's reference account. Requires change request. */
  createPersonReferencePayout(
    personId: string,
    accountId: string,
    params: { amount: number; currency: string; reference?: string },
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/persons/${personId}/accounts/${accountId}/transactions/reference_account_payout`,
      params,
    );
  }

  /** Initiates a payout to a business's reference account. */
  createBusinessReferencePayout(
    businessId: string,
    accountId: string,
    params: { amount: number; currency: string; reference?: string },
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/businesses/${businessId}/accounts/${accountId}/transactions/reference_account_payout`,
      params,
    );
  }

  /** Initiates a reference account payout by account ID (generic). */
  createReferencePayout(
    accountId: string,
    params: { amount: number; currency: string; reference?: string },
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/accounts/${accountId}/transactions/reference_account_payout`,
      params,
    );
  }

  // ── Transfer requests ─────────────────────────────────────────────────────

  /** Creates a reservation and transfer request atomically. */
  createTransferRequest(params: {
    account_id: string;
    amount: number;
    currency: string;
  }): Promise<TransferRequest> {
    return this.http.post<TransferRequest>("/v1/transfer_requests", params);
  }

  /** Executes a transfer request (can be partial). */
  executeTransferRequest(
    requestId: string,
    params?: Record<string, unknown>,
  ): Promise<TransferRequest> {
    return this.http.post<TransferRequest>(
      `/v1/transfer_requests/${requestId}/execute`,
      params ?? {},
    );
  }

  /** Resolves (releases) a transfer request reservation. */
  resolveTransferRequest(requestId: string): Promise<TransferRequest> {
    return this.http.post<TransferRequest>(
      `/v1/transfer_requests/${requestId}/resolve`,
      {},
    );
  }

  // ── Prepaid accounts ──────────────────────────────────────────────────────

  /** Tops up a prepaid card from a pooling account. */
  prepaidTopUp(
    accountId: string,
    params: { amount: number; currency: string },
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/accounts/${accountId}/transactions/prepaid_top_up`,
      params,
    );
  }

  /** Pays out from a prepaid card. */
  prepaidPayOut(
    accountId: string,
    params: { amount: number; currency: string },
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/accounts/${accountId}/transactions/prepaid_pay_out`,
      params,
    );
  }

  /** Transfers between EMONEY_PREPAID_POOLING and EMONEY_PARKING accounts. */
  prepaidTransfer(
    accountId: string,
    params: { amount: number; currency: string; target_account_id: string },
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/accounts/${accountId}/transactions/prepaid_transfer`,
      params,
    );
  }

  // ── Clearing transactions ─────────────────────────────────────────────────

  /** Lists clearing profiles. */
  listClearingProfiles(): Promise<Record<string, unknown>[]> {
    return this.http.get<Record<string, unknown>[]>("/v1/clearing_profiles");
  }

  /** Creates a credit clearing transaction. */
  createClearingCredit(
    accountId: string,
    params: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/accounts/${accountId}/transactions/clearing_credit`,
      params,
    );
  }

  /** Creates a debit clearing transaction. */
  createClearingDebit(
    accountId: string,
    params: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `/v1/accounts/${accountId}/transactions/clearing_debit`,
      params,
    );
  }
}
