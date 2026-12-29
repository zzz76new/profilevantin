import { z } from 'zod';

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z
    .string()
    .url()
    .default('http://localhost:3000')
    .transform((v) => v.replace(/\/+$/, '')),
});

export const publicEnv = publicEnvSchema.parse({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
});

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  TELEGRAM_BOT_TOKEN: z.string().trim().min(1).optional(),
  TELEGRAM_CHAT_ID: z.string().trim().min(1).optional(),
  DISCORD_WEBHOOK_URL: z
    .string()
    .trim()
    .url()
    .refine(
      (u) =>
        u.startsWith('https://discord.com/api/webhooks/') ||
        u.startsWith('https://discordapp.com/api/webhooks/'),
      {
        message: 'Discord webhook phải là HTTPS URL hợp lệ.',
      }
    )
    .optional(),
  RESEND_API_KEY: z.string().trim().min(1).optional(),
  CONTACT_FROM_EMAIL: z.string().trim().email().optional(),
  CONTACT_TO_EMAIL: z.string().trim().email().optional(),
  UPSTASH_REDIS_REST_URL: z
    .string()
    .trim()
    .url()
    .refine((u) => u.startsWith('https://'), 'Upstash URL phải dùng HTTPS.')
    .optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().trim().min(1).optional(),
  SUPABASE_URL: z
    .string()
    .trim()
    .url()
    .refine((u) => u.startsWith('https://'), 'Supabase URL phải dùng HTTPS.')
    .optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().trim().min(1).optional(),
  SUPABASE_ANON_KEY: z.string().trim().min(1).optional(),
  ADMIN_PASSCODE: z.string().trim().min(6).max(128).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedServerEnv: ServerEnv | null = null;

function emptyToUndefined(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function getServerEnv(): ServerEnv {
  if (typeof window !== 'undefined') {
    throw new Error('getServerEnv() chỉ được phép gọi phía server.');
  }
  if (cachedServerEnv) return cachedServerEnv;

  const supabaseUrl =
    emptyToUndefined(process.env.SUPABASE_URL) ??
    emptyToUndefined(process.env.NEXT_PUBLIC_SUPABASE_URL);

  const supabaseServiceKey =
    emptyToUndefined(process.env.SUPABASE_SERVICE_ROLE_KEY) ??
    emptyToUndefined(process.env.SUPABASE_SECRET_KEY);

  const supabaseAnonKey =
    emptyToUndefined(process.env.SUPABASE_ANON_KEY) ??
    emptyToUndefined(process.env.SUPABASE_PUBLISHABLE_KEY) ??
    emptyToUndefined(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ??
    emptyToUndefined(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  const parsed = serverEnvSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV,
    TELEGRAM_BOT_TOKEN: emptyToUndefined(process.env.TELEGRAM_BOT_TOKEN),
    TELEGRAM_CHAT_ID: emptyToUndefined(process.env.TELEGRAM_CHAT_ID),
    DISCORD_WEBHOOK_URL: emptyToUndefined(process.env.DISCORD_WEBHOOK_URL),
    RESEND_API_KEY: emptyToUndefined(process.env.RESEND_API_KEY),
    CONTACT_FROM_EMAIL: emptyToUndefined(process.env.CONTACT_FROM_EMAIL),
    CONTACT_TO_EMAIL: emptyToUndefined(process.env.CONTACT_TO_EMAIL),
    UPSTASH_REDIS_REST_URL: emptyToUndefined(process.env.UPSTASH_REDIS_REST_URL),
    UPSTASH_REDIS_REST_TOKEN: emptyToUndefined(process.env.UPSTASH_REDIS_REST_TOKEN),
    SUPABASE_URL: supabaseUrl,
    SUPABASE_SERVICE_ROLE_KEY: supabaseServiceKey,
    SUPABASE_ANON_KEY: supabaseAnonKey,
    ADMIN_PASSCODE: emptyToUndefined(process.env.ADMIN_PASSCODE),
  });

  if (!parsed.success) {
    console.error('[env] Biến môi trường server không hợp lệ:', parsed.error.flatten().fieldErrors);
    return serverEnvSchema.parse({ NODE_ENV: process.env.NODE_ENV ?? 'production' });
  }

  cachedServerEnv = parsed.data;
  return cachedServerEnv;
}
