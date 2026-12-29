'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Send,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Copy,
  Check,
  Loader2,
} from 'lucide-react';
import { OWNER_PROFILE } from '@/data/ecosystem';
import { useSound } from '@/components/providers/SoundProvider';
import { LiquidCard } from '@/components/ui/LiquidCard';
import { contactPayloadSchema } from '@/lib/validators';
import { cn } from '@/lib/utils';

type FormStatus = 'idle' | 'submitting' | 'success' | 'error';

interface FieldErrors {
  name?: string[];
  email?: string[];
  message?: string[];
}

export function ContactSection() {
  const pending = useRef(false);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot ẩn
  const [status, setStatus] = useState<FormStatus>('idle');
  const [feedback, setFeedback] = useState<string>('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [copiedUrl, setCopiedUrl] = useState(false);
  const startedAtRef = useRef<number>(Date.now());
  const { play } = useSound();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending.current) return;
    const payload = { name, email, message, website, startedAt: startedAtRef.current };
    const validation = contactPayloadSchema.safeParse(payload);
    if (!validation.success) {
      const fields = validation.error.flatten().fieldErrors;
      setFieldErrors(fields);
      setFeedback('Kiểm tra lại các ô được đánh dấu trong biểu mẫu.');
      setStatus('error');
      const first = (['name', 'email', 'message'] as const).find((key) => fields[key]?.length);
      if (first) document.getElementById('contact-' + first)?.focus();
      return;
    }
    if (Date.now() - startedAtRef.current < 2000) {
      setStatus('error');
      setFeedback('Hãy đợi vài giây rồi gửi lại.');
      return;
    }
    pending.current = true;
    setStatus('submitting');
    setFeedback('');
    setFieldErrors({});
    play('click');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        mode: 'same-origin',
        credentials: 'same-origin',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(15000),
      });

      const json = await response.json();
      if (!response.ok || !json.ok) {
        const feedbackByStatus: Record<number, string> = {
          400: 'Kiểm tra lại nội dung và thử gửi sau vài giây.',
          409: 'Bạn đã gửi tin nhắn này gần đây.',
          429: 'Bạn gửi quá nhanh. Vui lòng thử lại sau ít phút.',
        };
        setStatus('error');
        setFeedback(feedbackByStatus[response.status] ?? 'Chưa gửi được tin nhắn. Bạn có thể thử lại sau hoặc nhắn qua Telegram.');
        play('error');
        return;
      }

      setStatus('success');
      setFeedback('Tin nhắn đã được gửi thành công. Tín sẽ phản hồi bạn sớm nhất có thể.');
      setName('');
      setEmail('');
      setMessage('');
      setWebsite('');
      startedAtRef.current = Date.now();
      play('success');
    } catch {
      setStatus('error');
      setFeedback('Lỗi kết nối mạng. Vui lòng kiểm tra đường truyền và thử lại.');
      play('error');
    } finally {
      pending.current = false;
    }
  };

  const handleCopyProfile = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      play('success');
      window.setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      play('error');
    }
  };

  const socialRows = [
    {
      label: 'Telegram',
      meta: `${OWNER_PROFILE.links.telegramHandle} · Hỏi giá & hỗ trợ`,
      href: OWNER_PROFILE.links.telegram,
    },
    {
      label: 'ZzzStream',
      meta: 'zzzstream.vercel.app',
      href: OWNER_PROFILE.links.zzzstream,
    },
    {
      label: 'TikTok',
      meta: OWNER_PROFILE.links.tiktokHandle,
      href: OWNER_PROFILE.links.tiktok,
    },
    {
      label: 'GitHub',
      meta: 'github.com/zzz76new',
      href: OWNER_PROFILE.links.github,
    },
  ];

  return (
    <section
      id="contact"
      className="cv-section mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-16 sm:px-8 md:py-20"
    >
      <div className="mb-8">
        <h2
          className="font-semibold tracking-[-0.025em] text-ink-primary"
          style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.4rem)', lineHeight: 1.15 }}
        >
          Liên hệ
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form column */}
        <LiquidCard interactiveTilt={false} className="p-6 sm:p-8 lg:col-span-7">
          <form
            action="/api/contact"
            method="post"
            onSubmit={handleSubmit}
            noValidate
            aria-busy={status === 'submitting'}
            className="space-y-5"
          >
            {/* Honeypot ẩn chống bot */}
            <div className="hp-field" aria-hidden="true">
              <label htmlFor="contact-website">Website</label>
              <input
                id="contact-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <label
                  htmlFor="contact-name"
                  className="block text-[13px] font-medium text-ink-primary/90"
                >
                  Tên của bạn
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  required
                  maxLength={80}
                  autoComplete="name"
                  value={name}
                  readOnly={status === 'submitting'}
                  onChange={(e) => {
                    setName(e.target.value);
                    setStatus('idle');
                    setFieldErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  aria-describedby={fieldErrors.name?.length ? 'name-error' : undefined}
                  placeholder="Nguyễn Văn A"
                  aria-invalid={Boolean(fieldErrors.name?.length)}
                  className={cn(
                    'min-h-[48px] w-full rounded-xl border bg-white/[0.04] px-3.5 text-base text-ink-primary placeholder:text-ink-muted transition-colors focus:border-skyaccent/70 focus:bg-white/[0.06] focus:outline-none sm:text-sm',
                    fieldErrors.name?.length ? 'border-rose-400/70' : 'border-white/15'
                  )}
                />
                {fieldErrors.name?.[0] && (
                  <p id="name-error" className="text-xs text-rose-300">
                    {fieldErrors.name[0]}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="contact-email"
                  className="block text-[13px] font-medium text-ink-primary/90"
                >
                  Email
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  maxLength={120}
                  autoComplete="email"
                  value={email}
                  readOnly={status === 'submitting'}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setStatus('idle');
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  aria-describedby={fieldErrors.email?.length ? 'email-error' : undefined}
                  placeholder="ban@domain.com"
                  aria-invalid={Boolean(fieldErrors.email?.length)}
                  className={cn(
                    'min-h-[48px] w-full rounded-xl border bg-white/[0.04] px-3.5 text-base text-ink-primary placeholder:text-ink-muted transition-colors focus:border-skyaccent/70 focus:bg-white/[0.06] focus:outline-none sm:text-sm',
                    fieldErrors.email?.length ? 'border-rose-400/70' : 'border-white/15'
                  )}
                />
                {fieldErrors.email?.[0] && (
                  <p id="email-error" className="text-xs text-rose-300">
                    {fieldErrors.email[0]}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="contact-message"
                  className="block text-[13px] font-medium text-ink-primary/90"
                >
                  Nội dung
                </label>
                <span
                  id="message-hint"
                  className="font-mono text-xs tabular-nums text-ink-secondary"
                >
                  {message.length < 10
                    ? `${message.length}/1500 · Tối thiểu 10`
                    : `${message.length}/1500`}
                </span>
              </div>
              <textarea
                id="contact-message"
                name="message"
                required
                rows={4}
                maxLength={1500}
                value={message}
                readOnly={status === 'submitting'}
                onChange={(e) => {
                  setMessage(e.target.value);
                  setStatus('idle');
                  setFieldErrors((prev) => ({ ...prev, message: undefined }));
                }}
                aria-describedby={fieldErrors.message?.length ? 'message-error' : 'message-hint'}
                placeholder="Nhập nội dung bạn muốn trao đổi..."
                aria-invalid={Boolean(fieldErrors.message?.length)}
                className={cn(
                  'w-full resize-none rounded-xl border bg-white/[0.04] px-3.5 py-3 text-base leading-relaxed text-ink-primary placeholder:text-ink-muted transition-colors focus:border-skyaccent/70 focus:bg-white/[0.06] focus:outline-none sm:text-sm',
                  fieldErrors.message?.length ? 'border-rose-400/70' : 'border-white/15'
                )}
              />
              {fieldErrors.message?.[0] && (
                <p id="message-error" className="text-xs text-rose-300">
                  {fieldErrors.message[0]}
                </p>
              )}
            </div>

            {status === 'success' && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-3 text-xs leading-relaxed text-emerald-100"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{feedback}</span>
              </div>
            )}

            {status === 'error' && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-3 text-xs leading-relaxed text-rose-100"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p>{feedback}</p>
                  {!Object.values(fieldErrors).some((errors) => errors?.length) && (
                    <a
                      href={OWNER_PROFILE.links.telegram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
                    >
                      Nhắn Telegram {OWNER_PROFILE.links.telegramHandle} ↗
                    </a>
                  )}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={!ready || status === 'submitting'}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-skyaccent px-6 text-sm font-semibold text-[#09090b] transition-colors hover:bg-skyaccent-soft disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {status === 'submitting' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Đang gửi...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Gửi tin nhắn</span>
                </>
              )}
            </button>
          </form>
        </LiquidCard>

        {/* Direct channels column */}
        <LiquidCard interactiveTilt={false} className="p-6 sm:p-8 lg:col-span-5">
          <div className="flex h-full flex-col justify-between gap-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold tracking-tight text-ink-primary">
                Kênh trực tiếp
              </h3>
              <div className="space-y-2.5">
                {socialRows.map((row) => (
                  <a
                    key={row.label}
                    href={row.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onMouseEnter={() => play('hover')}
                    onClick={() => play('click')}
                    className="group/link flex min-h-[56px] items-center justify-between gap-3 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-3 transition-colors hover:border-skyaccent-soft/35 hover:bg-white/[0.07]"
                  >
                    <div>
                      <p className="text-sm font-semibold text-ink-primary">{row.label}</p>
                      <p className="font-mono text-xs text-ink-secondary">{row.meta}</p>
                    </div>
                    <ExternalLink
                      className="h-4 w-4 text-ink-secondary transition-transform duration-300 ease-optical group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5 group-hover/link:text-skyaccent"
                      aria-hidden="true"
                    />
                  </a>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyProfile}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-4 text-xs font-medium text-ink-primary transition-colors hover:border-skyaccent-soft/35 hover:bg-white/[0.08]"
            >
              {copiedUrl ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  <span>Đã sao chép liên kết trang</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Sao chép liên kết trang</span>
                </>
              )}
            </button>
          </div>
        </LiquidCard>
      </div>
    </section>
  );
}
