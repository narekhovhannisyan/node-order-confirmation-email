import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  APP_BASE_URL: z.string().url(),
  STRIPE_SECRET_KEY: z.string().min(1),
  STRIPE_WEBHOOK_SECRET: z.string().min(1),
  MAILTRAP_API_TOKEN: z.string().min(1),
  MAILTRAP_TEMPLATE_UUID: z.string().min(1),
  MAIL_FROM_ADDRESS: z.string().email(),
  MAIL_FROM_NAME: z.string().min(1),
  MAIL_ORDER_RECIPIENT: z.string().email().optional(),
});

export const env = envSchema.parse(process.env);
