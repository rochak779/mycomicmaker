// Billing rules shared by the edge functions. No imports, so the app's vitest
// suite can test them (src/test/billing.test.ts).

interface StripeLike {
  customers: { list(params: { email: string; limit: number }): PromiseLike<{ data: { id: string }[] }> };
  subscriptions: {
    list(params: { customer: string; status: "all"; limit: number }): PromiseLike<{ data: { status: string }[] }>;
  };
}

/** What makes a paid checkout count only once. Subscription checkouts have no payment intent. */
export function paymentKey(session: { id: string; payment_intent?: string | { id: string } | null }): string {
  const intent = session.payment_intent;
  return (typeof intent === "string" ? intent : intent?.id) ?? session.id;
}

export function isSubscriptionActive(subscription: { status: string }): boolean {
  return subscription.status === "active" || subscription.status === "trialing";
}

/** Asks Stripe, not our database. An email can have more than one Stripe customer. */
export async function isSubscribedInStripe(stripe: StripeLike, email: string): Promise<boolean> {
  const customers = await stripe.customers.list({ email, limit: 100 });
  for (const { id } of customers.data) {
    const subscriptions = await stripe.subscriptions.list({ customer: id, status: "all", limit: 100 });
    if (subscriptions.data.some(isSubscriptionActive)) return true;
  }
  return false;
}
