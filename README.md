# Node E-commerce: Order Confirmation Email

Production-style Node.js/TypeScript Stripe webhook service that verifies `checkout.session.completed` events and sends order confirmation emails through Mailtrap Template API.

## How It Works

1. Stripe sends an event to `POST /api/stripe/webhook`.
2. App verifies Stripe signature using raw request body and webhook secret.
3. Non-`checkout.session.completed` events are ignored with `200`.
4. Duplicate event IDs are skipped via in-memory cache (`200 already processed`).
5. App fetches line items from Stripe and parses `order_id`, `items`, `total`, and `shipping_address`.
6. App sends order confirmation via Mailtrap Template API variables map.
7. Event is marked processed only after successful email send.
8. Mail failure returns `500` so Stripe retries.

## Project Structure

```text
.
├── src/
│   ├── app.ts                    # Express app bootstrap
│   ├── server.ts                 # HTTP server entry
│   ├── config/
│   │   └── env.ts                # Zod-validated environment config
│   ├── lib/
│   │   └── request.ts            # Raw body helper for Stripe signatures
│   ├── routes/
│   │   └── stripeWebhook.ts      # Stripe webhook endpoint handler
│   ├── services/
│   │   ├── processedEventCache.ts # In-memory dedup cache
│   │   ├── stripeService.ts      # Stripe event parsing and line-item loading
│   │   └── mailService.ts        # Mailtrap send logic
│   └── types/
│       └── order.ts              # Order-related TypeScript types
├── README.md
└── package.json
```

## Stack

- TypeScript
- Express
- Stripe npm SDK
- Mailtrap npm SDK
- Zod + dotenv

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure environment:

```bash
cp .env.example .env
```

3. Set env values:

```env
PORT=3000
APP_BASE_URL=http://localhost:3000

STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

MAILTRAP_API_TOKEN=your_mailtrap_api_token
MAILTRAP_TEMPLATE_UUID=your_mailtrap_template_uuid
MAIL_FROM_ADDRESS=orders@yourdomain.com
MAIL_FROM_NAME=Order Desk
MAIL_ORDER_RECIPIENT=you@example.com
```

4. Start app:

```bash
npm run dev
```

## Stripe Test Mode Setup

1. Create test product and price in Stripe Dashboard.
2. Install Stripe CLI:

```bash
brew install stripe/stripe-cli/stripe
stripe login
```

3. Forward events to local app:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Copy the printed `whsec_...` value into `STRIPE_WEBHOOK_SECRET`.

4. Trigger event:

```bash
stripe trigger checkout.session.completed
```

## Endpoint behavior

- `400` invalid or missing Stripe signature
- `200` ignored unsupported event types
- `200` duplicate event already processed
- `500` send/parsing failure so Stripe retries

## Mailtrap Template Variables

Template receives:

- `order_id`
- `items`
- `total`
- `shipping_address`

## Notes

- Dedup cache is in-memory (24h window), reset on process restart.
- Recipient fallback: `customer_details.email` -> `customer_email` -> `MAIL_ORDER_RECIPIENT`.

## Verification

- `npm run build` passes
- Webhook verifies signatures
- Line items fetched via `stripe.checkout.sessions.listLineItems`
- Mail failures return `500` for retries
