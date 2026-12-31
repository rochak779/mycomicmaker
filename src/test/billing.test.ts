import { describe, expect, it, vi } from "vitest";
import {
  isSubscribedInStripe,
  isSubscriptionActive,
  paymentKey,
} from "../../supabase/functions/_shared/billing.ts";

describe("paymentKey", () => {
  it("uses the payment intent for one-off purchases", () => {
    expect(paymentKey({ id: "cs_1", payment_intent: "pi_1" })).toBe("pi_1");
  });

  it("falls back to the session for subscription checkouts, which have no payment intent", () => {
    expect(paymentKey({ id: "cs_1", payment_intent: null })).toBe("cs_1");
  });
});

describe("isSubscriptionActive", () => {
  it.each([
    ["active", true],
    ["trialing", true],
    ["canceled", false],
    ["unpaid", false],
    ["past_due", false],
  ])("%s -> %s", (status, expected) => {
    expect(isSubscriptionActive({ status })).toBe(expected);
  });
});

function fakeStripe(subscriptions: Record<string, string[]>) {
  return {
    customers: {
      list: vi.fn(async () => ({ data: Object.keys(subscriptions).map((id) => ({ id })) })),
    },
    subscriptions: {
      list: vi.fn(async ({ customer }: { customer: string }) => ({
        data: subscriptions[customer].map((status) => ({ status })),
      })),
    },
  };
}

describe("isSubscribedInStripe", () => {
  it("is false when Stripe has never seen this email", async () => {
    expect(await isSubscribedInStripe(fakeStripe({}), "a@example.com")).toBe(false);
  });

  it("is false when every subscription has ended", async () => {
    const stripe = fakeStripe({ cus_1: ["canceled", "unpaid"] });
    expect(await isSubscribedInStripe(stripe, "a@example.com")).toBe(false);
  });

  it("finds the paying customer when one email has several Stripe customers", async () => {
    const stripe = fakeStripe({ cus_old: ["canceled"], cus_new: ["active"] });
    expect(await isSubscribedInStripe(stripe, "a@example.com")).toBe(true);
    expect(stripe.customers.list).toHaveBeenCalledWith({ email: "a@example.com", limit: 100 });
  });
});
