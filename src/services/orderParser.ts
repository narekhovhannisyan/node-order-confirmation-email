import Stripe from "stripe";
import { env } from "../config/env";

const stripe = new Stripe(env.STRIPE_SECRET_KEY);

export type OrderItem = {
  name: string;
  quantity: number;
  price: string;
};

export type ShippingAddress = {
  name: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
};

export type ParsedOrder = {
  order_id: string;
  recipient_email: string;
  items: OrderItem[];
  total: string;
  shipping_address: ShippingAddress;
};

/**
 * Formats currency value from cents to readable string.
 */
export function formatMoney(amountMinor: number | null, currency: string | null): string {
  const safeAmount = amountMinor ?? 0;
  const safeCurrency = (currency ?? "usd").toUpperCase();
  return `${safeCurrency} ${(safeAmount / 100).toFixed(2)}`;
}

/**
 * Parses order confirmation variables from checkout session event.
 */
export async function parseOrderFromSession(
  session: Record<string, unknown>,
): Promise<ParsedOrder> {
  const sessionId = String(session.id ?? "");
  if (!sessionId) {
    throw new Error("Checkout session id is missing.");
  }

  const lineItems = await stripe.checkout.sessions.listLineItems(sessionId, {
    limit: 100,
  });

  const items: OrderItem[] = lineItems.data.map((item) => ({
    name: item.description ?? "Item",
    quantity: item.quantity ?? 1,
    price: formatMoney(item.amount_total, item.currency),
  }));

  const shipping = (session as {
    shipping_details?: {
      name?: string;
      address?: {
        line1?: string;
        line2?: string;
        city?: string;
        state?: string;
        postal_code?: string;
        country?: string;
      };
    };
  }).shipping_details;
  const shippingAddress: ShippingAddress = {
    name: shipping?.name ?? "N/A",
    line1: shipping?.address?.line1 ?? "N/A",
    line2: shipping?.address?.line2 ?? "",
    city: shipping?.address?.city ?? "N/A",
    state: shipping?.address?.state ?? "",
    postal_code: shipping?.address?.postal_code ?? "",
    country: shipping?.address?.country ?? "N/A",
  };

  const recipientEmail =
    (session as { customer_details?: { email?: string } }).customer_details?.email ??
    (session as { customer_email?: string }).customer_email ??
    env.MAIL_ORDER_RECIPIENT ??
    "";

  if (!recipientEmail) {
    throw new Error("No recipient email available for order confirmation.");
  }

  return {
    order_id: sessionId,
    recipient_email: recipientEmail,
    items,
    total: formatMoney(
      (session as { amount_total?: number | null }).amount_total ?? null,
      (session as { currency?: string | null }).currency ?? null,
    ),
    shipping_address: shippingAddress,
  };
}
