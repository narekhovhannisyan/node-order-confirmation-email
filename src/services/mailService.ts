import { MailtrapClient } from "mailtrap";
import { env } from "../config/env";
import type { ParsedOrder } from "./orderParser";

const client = new MailtrapClient({
  token: env.MAILTRAP_API_TOKEN,
});

/**
 * Sends order confirmation email using Mailtrap template API.
 */
export async function sendOrderConfirmationEmail(order: ParsedOrder) {
  await client.send({
    from: {
      email: env.MAIL_FROM_ADDRESS,
      name: env.MAIL_FROM_NAME,
    },
    to: [{ email: order.recipient_email }],
    template_uuid: env.MAILTRAP_TEMPLATE_UUID,
    template_variables: {
      order_id: order.order_id,
      items: order.items,
      total: order.total,
      shipping_address: order.shipping_address,
    },
    category: "order-confirmation",
  });
}
