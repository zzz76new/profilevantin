import { getServerEnv } from '@/lib/env';

export interface NotificationInput {
  name: string;
  email: string;
  message: string;
  ip: string;
  submittedAt: string;
}

export interface NotificationResult {
  channel: 'telegram' | 'discord' | 'resend';
}

function formatPlainMessage(input: NotificationInput): string {
  return [
    'Tin nhắn mới từ Profile Văn Tín',
    '────────────────────',
    `Người gửi: ${input.name}`,
    `Email: ${input.email}`,
    `Thời gian: ${input.submittedAt}`,
    '',
    'Nội dung:',
    input.message,
  ].join('\n');
}

export async function sendContactNotification(
  input: NotificationInput
): Promise<NotificationResult | null> {
  const env = getServerEnv();
  const text = formatPlainMessage(input);

  // 1) Telegram Bot API (plain text — tránh markdown injection)
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    const res = await fetch(
      `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        redirect: 'error',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          text,
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!res.ok) {
      throw new Error(`Telegram HTTP ${res.status}`);
    }
    return { channel: 'telegram' };
  }

  // 2) Discord Webhook
  if (env.DISCORD_WEBHOOK_URL) {
    const res = await fetch(env.DISCORD_WEBHOOK_URL, {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: text.slice(0, 1900),
        allowed_mentions: { parse: [] },
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      throw new Error(`Discord HTTP ${res.status}`);
    }
    return { channel: 'discord' };
  }

  // 3) Resend Email API
  if (env.RESEND_API_KEY && env.CONTACT_FROM_EMAIL && env.CONTACT_TO_EMAIL) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      redirect: 'error',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.CONTACT_FROM_EMAIL,
        to: [env.CONTACT_TO_EMAIL],
        reply_to: input.email,
        subject: `[Profile Văn Tín] Liên hệ từ ${input.name}`,
        text,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      throw new Error(`Resend HTTP ${res.status}`);
    }
    return { channel: 'resend' };
  }

  return null;
}
