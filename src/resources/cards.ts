import type { HttpClient } from "../utils/http.js";
import type {
  Card,
  CardType,
  CardLimits,
  CardAuthorization,
  CardToken,
  WalletType,
  CreditCardApplication,
  PageResponse,
  ListParams,
} from "../types/index.js";

export class CardsResource {
  constructor(private readonly http: HttpClient) {}

  // ── Card issuance ─────────────────────────────────────────────────────────

  /** Issues a new card for a person. */
  createPersonCard(
    personId: string,
    accountId: string,
    params: { type: CardType; line_1: string },
  ): Promise<Card> {
    return this.http.post<Card>(
      `/v1/persons/${personId}/accounts/${accountId}/cards`,
      params,
    );
  }

  /** Lists all cards for a person's account. */
  listPersonCards(
    personId: string,
    accountId: string,
    params?: ListParams,
  ): Promise<PageResponse<Card>> {
    return this.http.listPage<Card>(
      `/v1/persons/${personId}/accounts/${accountId}/cards`,
      params,
    );
  }

  /** Retrieves a specific card for a person. */
  getPersonCard(
    personId: string,
    accountId: string,
    cardId: string,
  ): Promise<Card> {
    return this.http.get<Card>(
      `/v1/persons/${personId}/accounts/${accountId}/cards/${cardId}`,
    );
  }

  /** Issues a card for a business account. */
  createBusinessCard(
    businessId: string,
    accountId: string,
    params: { type: CardType; line_1: string },
  ): Promise<Card> {
    return this.http.post<Card>(
      `/v1/businesses/${businessId}/accounts/${accountId}/cards`,
      params,
    );
  }

  /** Lists all cards for a business account. */
  listBusinessCards(
    businessId: string,
    accountId: string,
    params?: ListParams,
  ): Promise<PageResponse<Card>> {
    return this.http.listPage<Card>(
      `/v1/businesses/${businessId}/accounts/${accountId}/cards`,
      params,
    );
  }

  // ── Card lifecycle ────────────────────────────────────────────────────────

  /** Activates a card. */
  activate(cardId: string): Promise<Card> {
    return this.http.post<Card>(`/v1/cards/${cardId}/activate`, {});
  }

  /** Blocks a card (temporary). */
  block(cardId: string, params?: Record<string, unknown>): Promise<Card> {
    return this.http.post<Card>(`/v1/cards/${cardId}/block`, params ?? {});
  }

  /** Unblocks a previously blocked card. */
  unblock(cardId: string): Promise<Card> {
    return this.http.post<Card>(`/v1/cards/${cardId}/unblock`, {});
  }

  /** Reports a card as lost. */
  reportLost(cardId: string, params?: Record<string, unknown>): Promise<Card> {
    return this.http.post<Card>(
      `/v1/cards/${cardId}/report_lost`,
      params ?? {},
    );
  }

  /** Reports a card as stolen. */
  reportStolen(
    cardId: string,
    params?: Record<string, unknown>,
  ): Promise<Card> {
    return this.http.post<Card>(
      `/v1/cards/${cardId}/report_stolen`,
      params ?? {},
    );
  }

  /** Permanently closes a card. */
  close(cardId: string): Promise<Card> {
    return this.http.post<Card>(`/v1/cards/${cardId}/close`, {});
  }

  /** Updates card attributes (e.g. `line_1` name). */
  update(cardId: string, params: Partial<{ line_1: string }>): Promise<Card> {
    return this.http.patch<Card>(`/v1/cards/${cardId}`, params);
  }

  /** Changes the PIN of a card. */
  changePin(cardId: string, params: { pin: string }): Promise<Card> {
    return this.http.post<Card>(`/v1/cards/${cardId}/change_pin`, params);
  }

  // ── Card limits ───────────────────────────────────────────────────────────

  /** Retrieves spending limits for a card. */
  getLimits(cardId: string): Promise<CardLimits> {
    return this.http.get<CardLimits>(`/v1/cards/${cardId}/limits`);
  }

  /** Updates spending limits for a card. */
  updateLimits(cardId: string, params: CardLimits): Promise<CardLimits> {
    return this.http.put<CardLimits>(`/v1/cards/${cardId}/limits`, params);
  }

  // ── 3DS authorizations ────────────────────────────────────────────────────

  /**
   * Retrieves a pending 3DS challenge for a card authorization.
   * Usually triggered after receiving `SCA_CHALLENGE` webhook.
   */
  getAuthorization(authorizationId: string): Promise<CardAuthorization> {
    return this.http.get<CardAuthorization>(
      `/v1/card_authorizations/${authorizationId}`,
    );
  }

  /**
   * Authorizes (approves) a 3DS card authorization challenge.
   */
  authorizeChallenge(
    authorizationId: string,
    params: Record<string, unknown>,
  ): Promise<CardAuthorization> {
    return this.http.post<CardAuthorization>(
      `/v1/card_authorizations/${authorizationId}/authorize`,
      params,
    );
  }

  /** Declines a 3DS card authorization challenge. */
  declineChallenge(
    authorizationId: string,
    params?: Record<string, unknown>,
  ): Promise<CardAuthorization> {
    return this.http.post<CardAuthorization>(
      `/v1/card_authorizations/${authorizationId}/decline`,
      params ?? {},
    );
  }

  // ── Tokenization (Apple Pay / Google Pay) ─────────────────────────────────

  /** Initiates card tokenization for a digital wallet. */
  createToken(
    cardId: string,
    params: {
      wallet_type: WalletType;
      nonce?: string;
      nonce_signature?: string;
    },
  ): Promise<CardToken> {
    return this.http.post<CardToken>(`/v1/cards/${cardId}/tokens`, params);
  }

  /** Lists tokenization records for a card. */
  listTokens(cardId: string): Promise<CardToken[]> {
    return this.http.get<CardToken[]>(`/v1/cards/${cardId}/tokens`);
  }

  /** Retrieves a specific card token. */
  getToken(cardId: string, tokenId: string): Promise<CardToken> {
    return this.http.get<CardToken>(`/v1/cards/${cardId}/tokens/${tokenId}`);
  }

  /** Suspends a card token (e.g. when the device is lost). */
  suspendToken(cardId: string, tokenId: string): Promise<CardToken> {
    return this.http.post<CardToken>(
      `/v1/cards/${cardId}/tokens/${tokenId}/suspend`,
      {},
    );
  }

  /** Resumes a suspended card token. */
  resumeToken(cardId: string, tokenId: string): Promise<CardToken> {
    return this.http.post<CardToken>(
      `/v1/cards/${cardId}/tokens/${tokenId}/resume`,
      {},
    );
  }

  /** Revokes (deletes) a card token. */
  deleteToken(cardId: string, tokenId: string): Promise<void> {
    return this.http.delete<void>(`/v1/cards/${cardId}/tokens/${tokenId}`);
  }

  // ── Credit cards ──────────────────────────────────────────────────────────

  /**
   * Applies for a business credit card.
   * Monitor `CREDIT_CARD_APPLICATION` webhook for status changes.
   */
  createCreditCardApplication(
    businessId: string,
    params: Record<string, unknown>,
  ): Promise<CreditCardApplication> {
    return this.http.post<CreditCardApplication>(
      `/v1/businesses/${businessId}/credit_card_applications`,
      params,
    );
  }

  /** Retrieves a credit card application status. */
  getCreditCardApplication(
    businessId: string,
    applicationId: string,
  ): Promise<CreditCardApplication> {
    return this.http.get<CreditCardApplication>(
      `/v1/businesses/${businessId}/credit_card_applications/${applicationId}`,
    );
  }

  // ── Sandbox helpers ───────────────────────────────────────────────────────

  /**
   * **Sandbox only.** Simulates a card authorization to test the 3DS flow.
   * Triggers an `SCA_CHALLENGE` webhook.
   */
  sandboxSimulateAuthorization(
    cardId: string,
    params: { amount: number; currency: string },
  ): Promise<CardAuthorization> {
    return this.http.post<CardAuthorization>(
      `/v1/cards/${cardId}/test_authorization`,
      params,
    );
  }

  /** **Sandbox only.** Simulates a card settlement. */
  sandboxSimulateSettlement(
    authorizationId: string,
    params?: Record<string, unknown>,
  ): Promise<CardAuthorization> {
    return this.http.post<CardAuthorization>(
      `/v1/card_authorizations/${authorizationId}/test_settlement`,
      params ?? {},
    );
  }

  /** **Sandbox only.** Simulates card authorization expiry. */
  sandboxSimulateExpiry(authorizationId: string): Promise<CardAuthorization> {
    return this.http.post<CardAuthorization>(
      `/v1/card_authorizations/${authorizationId}/test_expiry`,
      {},
    );
  }
}
