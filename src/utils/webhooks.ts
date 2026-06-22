import type { WebhookEvent, WebhookEventType } from "../types/index.js";
import { SolarisError } from "./error.js";

/**
 * Verifies a Solaris webhook HMAC-SHA256 signature using the Web Crypto API.
 * Works in Node.js ≥ 18, Deno, Bun, and all modern browsers.
 *
 * @param rawBody   - Raw request body bytes (must not be JSON-parsed first)
 * @param signature - Value of the `solaris-webhook-signature` header
 * @param secret    - Your webhook secret from the Solaris partner portal
 *
 * @throws {SolarisError} with code "invalid_params" if signature is missing
 * @throws {SolarisError} with code "forbidden" if signature does not match
 *
 * @example
 * ```ts
 * // Express / Node.js
 * app.post("/webhooks/solaris", express.raw({ type: "*\/*" }), async (req, res) => {
 *   const sig = req.headers["solaris-webhook-signature"] as string;
 *   await verifyWebhookSignature(req.body, sig, process.env.SOLARIS_WEBHOOK_SECRET!);
 *   const event = parseWebhookEvent(JSON.parse(req.body.toString()));
 *   handleEvent(event);
 *   res.sendStatus(200);
 * });
 * ```
 */
export async function verifyWebhookSignature(
  rawBody: Buffer | Uint8Array | string,
  signature: string | null | undefined,
  secret: string,
): Promise<void> {
  if (!signature) {
    throw new SolarisError({
      code: "invalid_params",
      message: "Missing solaris-webhook-signature header",
    });
  }

  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);

  // Normalise to a clean Uint8Array slice. Node.js Buffer is a Uint8Array subclass,
  // so the second branch covers both. We slice rather than using .buffer directly
  // because Buffer may sit at a non-zero byteOffset inside a shared ArrayBuffer.
  let messageData: Uint8Array;
  if (typeof rawBody === "string") {
    messageData = encoder.encode(rawBody);
  } else {
    // Covers both Uint8Array and Node.js Buffer (which is a Uint8Array subclass)
    messageData = new Uint8Array(
      rawBody.buffer,
      rawBody.byteOffset,
      rawBody.byteLength,
    );
  }

  // ArrayBuffer.prototype.slice() always returns a plain ArrayBuffer at runtime, but
  // the TS DOM lib widens the return type to ArrayBuffer | SharedArrayBuffer. The
  // casts below are load-bearing: crypto.subtle.importKey / verify require ArrayBuffer.
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
  const keyBuffer = keyData.buffer.slice(
    keyData.byteOffset,
    keyData.byteOffset + keyData.byteLength,
  ) as ArrayBuffer;

  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyBuffer,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );

  // Decode the hex signature to bytes.
  const sigBytes = hexToBytes(signature.toLowerCase());

  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
  const sigBuffer = sigBytes.buffer.slice(
    sigBytes.byteOffset,
    sigBytes.byteOffset + sigBytes.byteLength,
  ) as ArrayBuffer;

  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
  const msgBuffer = messageData.buffer.slice(
    messageData.byteOffset,
    messageData.byteOffset + messageData.byteLength,
  ) as ArrayBuffer;

  const valid = await crypto.subtle.verify(
    "HMAC",
    cryptoKey,
    sigBuffer,
    msgBuffer,
  );

  if (!valid) {
    throw new SolarisError({
      code: "forbidden",
      message: "Webhook signature verification failed",
    });
  }
}

/**
 * Parses a raw webhook payload into a typed `WebhookEvent`.
 * Does NOT verify the signature — call `verifyWebhookSignature` first.
 */
export function parseWebhookEvent(
  payload: Record<string, unknown>,
): WebhookEvent {
  const eventType =
    (payload["event"] as string | undefined) ??
    (payload["event_type"] as string | undefined) ??
    "UNKNOWN";

  return {
    event_type: eventType as WebhookEventType,
    delivery_id: (payload["delivery_id"] as string | undefined) ?? "",
    payload,
    received_at: new Date(),
  };
}

/**
 * Verifies the signature AND parses the event in one step.
 */
export async function verifyAndParseWebhook(
  rawBody: Buffer | Uint8Array | string,
  signature: string | null | undefined,
  secret: string,
): Promise<WebhookEvent> {
  await verifyWebhookSignature(rawBody, signature, secret);
  const bodyString =
    typeof rawBody === "string" ? rawBody : new TextDecoder().decode(rawBody);
  const payload = JSON.parse(bodyString) as Record<string, unknown>;
  return parseWebhookEvent(payload);
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

/** All known Solaris webhook event types */
export const KNOWN_EVENT_TYPES: readonly string[] = [
  "IDENTIFICATION",
  "PERSON_CHANGED",
  "BOOKING",
  "SCA_CHALLENGE",
  "INSTANT_SEPA_CREDIT_TRANSFER_FAILED",
  "CASH_OPERATION_STATUS_CHANGED",
  "CONSUMER_LOAN_APPLICATION",
  "CREDIT_CARD_APPLICATION",
  "BUSINESS_IDENTIFICATION",
  "POSTBOX_ITEM_CREATED",
  "TAX_EXEMPTION_UTILIZATION",
  "ACCOUNT_SNAPSHOT_COMPLETED",
  "ACCOUNT_CLOSURE_REQUEST",
  "TRADE_FINANCE_APPLICATION",
  "TRADE_FINANCE_TRADE",
  "SIGNING_COMPLETED",
  "CARD_FRAUD_CASE_PENDING",
  "CARD_FRAUD_CASE_TIMEOUT",
  "OVERDRAFT_APPLICATION",
  "SPLITPAY_PLAN",
];
