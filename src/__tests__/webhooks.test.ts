import { describe, it, expect } from "vitest";
import {
  verifyWebhookSignature,
  parseWebhookEvent,
  verifyAndParseWebhook,
  KNOWN_EVENT_TYPES,
} from "../utils/webhooks.js";
import { SolarisError } from "../utils/error.js";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const SECRET = "test_webhook_secret_32chars_long!!";
const PAYLOAD = JSON.stringify({
  event: "BOOKING",
  delivery_id: "del_abc123",
  booking: { id: "cboo_xyz" },
});

async function computeSignature(body: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(body));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("verifyWebhookSignature", () => {
  it("accepts a valid HMAC-SHA256 signature", async () => {
    const sig = await computeSignature(PAYLOAD, SECRET);
    await expect(
      verifyWebhookSignature(PAYLOAD, sig, SECRET),
    ).resolves.toBeUndefined();
  });

  it("accepts signature in uppercase hex", async () => {
    const sig = (await computeSignature(PAYLOAD, SECRET)).toUpperCase();
    await expect(
      verifyWebhookSignature(PAYLOAD, sig, SECRET),
    ).resolves.toBeUndefined();
  });

  it("accepts Buffer payload", async () => {
    const buf = Buffer.from(PAYLOAD, "utf8");
    const sig = await computeSignature(PAYLOAD, SECRET);
    await expect(
      verifyWebhookSignature(buf, sig, SECRET),
    ).resolves.toBeUndefined();
  });

  it("accepts Uint8Array payload", async () => {
    const bytes = new TextEncoder().encode(PAYLOAD);
    const sig = await computeSignature(PAYLOAD, SECRET);
    await expect(
      verifyWebhookSignature(bytes, sig, SECRET),
    ).resolves.toBeUndefined();
  });

  it("throws SolarisError with invalid_params for null signature", async () => {
    await expect(
      verifyWebhookSignature(PAYLOAD, null, SECRET),
    ).rejects.toMatchObject({
      code: "invalid_params",
    });
  });

  it("throws SolarisError with invalid_params for undefined signature", async () => {
    await expect(
      verifyWebhookSignature(PAYLOAD, undefined, SECRET),
    ).rejects.toMatchObject({
      code: "invalid_params",
    });
  });

  it("throws SolarisError with invalid_params for empty signature", async () => {
    await expect(
      verifyWebhookSignature(PAYLOAD, "", SECRET),
    ).rejects.toMatchObject({
      code: "invalid_params",
    });
  });

  it("throws SolarisError with forbidden for wrong signature", async () => {
    await expect(
      verifyWebhookSignature(PAYLOAD, "deadbeef00112233", SECRET),
    ).rejects.toMatchObject({ code: "forbidden" });
  });

  it("throws SolarisError with forbidden for tampered body", async () => {
    const sig = await computeSignature(PAYLOAD, SECRET);
    const tampered = PAYLOAD + " ";
    await expect(
      verifyWebhookSignature(tampered, sig, SECRET),
    ).rejects.toMatchObject({
      code: "forbidden",
    });
  });

  it("throws SolarisError with forbidden for wrong secret", async () => {
    const sig = await computeSignature(PAYLOAD, "wrong_secret");
    await expect(
      verifyWebhookSignature(PAYLOAD, sig, SECRET),
    ).rejects.toMatchObject({
      code: "forbidden",
    });
  });

  it("thrown errors are instances of SolarisError", async () => {
    await expect(
      verifyWebhookSignature(PAYLOAD, null, SECRET),
    ).rejects.toBeInstanceOf(SolarisError);
  });
});

describe("parseWebhookEvent", () => {
  it("parses event using 'event' key", () => {
    const payload = { event: "BOOKING", delivery_id: "del_1", booking: {} };
    const event = parseWebhookEvent(payload);
    expect(event.event_type).toBe("BOOKING");
    expect(event.delivery_id).toBe("del_1");
    expect(event.payload).toBe(payload);
    expect(event.received_at).toBeInstanceOf(Date);
  });

  it("parses event using 'event_type' key (alternate format)", () => {
    const payload = { event_type: "IDENTIFICATION", delivery_id: "del_2" };
    const event = parseWebhookEvent(payload);
    expect(event.event_type).toBe("IDENTIFICATION");
  });

  it("defaults to UNKNOWN for missing event key", () => {
    const event = parseWebhookEvent({ delivery_id: "del_3" });
    expect(event.event_type).toBe("UNKNOWN");
  });

  it("defaults to empty string for missing delivery_id", () => {
    const event = parseWebhookEvent({ event: "BOOKING" });
    expect(event.delivery_id).toBe("");
  });

  it("sets received_at to current time", () => {
    const before = new Date();
    const event = parseWebhookEvent({ event: "BOOKING" });
    const after = new Date();
    expect(event.received_at.getTime()).toBeGreaterThanOrEqual(
      before.getTime(),
    );
    expect(event.received_at.getTime()).toBeLessThanOrEqual(after.getTime());
  });
});

describe("verifyAndParseWebhook", () => {
  it("verifies and parses a valid webhook", async () => {
    const sig = await computeSignature(PAYLOAD, SECRET);
    const event = await verifyAndParseWebhook(PAYLOAD, sig, SECRET);
    expect(event.event_type).toBe("BOOKING");
    expect(event.delivery_id).toBe("del_abc123");
  });

  it("throws on invalid signature before parsing", async () => {
    await expect(
      verifyAndParseWebhook(PAYLOAD, "badsig", SECRET),
    ).rejects.toMatchObject({ code: "forbidden" });
  });

  it("accepts Buffer payload", async () => {
    const buf = Buffer.from(PAYLOAD, "utf8");
    const sig = await computeSignature(PAYLOAD, SECRET);
    const event = await verifyAndParseWebhook(buf, sig, SECRET);
    expect(event.event_type).toBe("BOOKING");
  });

  it("accepts Uint8Array payload", async () => {
    const bytes = new TextEncoder().encode(PAYLOAD);
    const sig = await computeSignature(PAYLOAD, SECRET);
    const event = await verifyAndParseWebhook(bytes, sig, SECRET);
    expect(event.event_type).toBe("BOOKING");
  });
});

describe("KNOWN_EVENT_TYPES", () => {
  it("is a non-empty array of strings", () => {
    expect(Array.isArray(KNOWN_EVENT_TYPES)).toBe(true);
    expect(KNOWN_EVENT_TYPES.length).toBeGreaterThan(0);
    expect(KNOWN_EVENT_TYPES.every((t) => typeof t === "string")).toBe(true);
  });

  it("includes all critical event types", () => {
    const required = [
      "BOOKING",
      "IDENTIFICATION",
      "SCA_CHALLENGE",
      "PERSON_CHANGED",
      "CONSUMER_LOAN_APPLICATION",
      "INSTANT_SEPA_CREDIT_TRANSFER_FAILED",
      "TRADE_FINANCE_TRADE",
    ];
    for (const t of required) {
      expect(KNOWN_EVENT_TYPES).toContain(t);
    }
  });
});
