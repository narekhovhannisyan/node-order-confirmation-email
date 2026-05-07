import type { Request, Response } from "express";
import Stripe from "stripe";
import { env } from "../config/env";
import { sendOrderConfirmationEmail } from "../services/mailService";
import { parseOrderFromSession } from "../services/orderParser";
import { hasProcessedEvent, markProcessedEvent } from "../services/processedEventCache";

export const stripe = new Stripe(env.STRIPE_SECRET_KEY);
/**
 * Handles Stripe webhook events for order confirmations.
 */
export async function handleStripeWebhook(req: Request, res: Response) {
  const signature = req.header("stripe-signature");
  if (!signature) {
    return res.status(400).json({ message: "Missing Stripe signature header." });
  }

  let event: ReturnType<typeof stripe.webhooks.constructEvent>;
  try {
    event = stripe.webhooks.constructEvent(
      req.body as Buffer,
      signature,
      env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid signature.";
    return res.status(400).json({ message: `Invalid webhook signature: ${message}` });
  }

  if (event.type !== "checkout.session.completed") {
    return res.status(200).json({ status: "ignored", event_type: event.type });
  }

  if (hasProcessedEvent(event.id)) {
    return res.status(200).json({ status: "already processed", event_id: event.id });
  }

  try {
    const session = event.data.object as unknown as Record<string, unknown>;
    const parsedOrder = await parseOrderFromSession(session);
    await sendOrderConfirmationEmail(parsedOrder);
    markProcessedEvent(event.id);

    return res.status(200).json({ status: "success", event_id: event.id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown processing error.";
    console.error("Webhook processing failed", {
      eventId: event.id,
      message,
    });
    return res.status(500).json({
      message: "Webhook processing failed. Stripe should retry this event.",
    });
  }
}
