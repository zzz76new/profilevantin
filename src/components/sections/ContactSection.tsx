'use client';

import { useRef, useState } from 'react';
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
import { cn } from '@/lib/utils';

type FormStatus = 'idle' | 'submitting' | 'success' | 'error';

interface FieldErrors {
  name?: string[];
  email?: string[];
  message?: string[];
}

export function ContactSection() {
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
    setStatus('submitting');
    setFeedback('');
    setFieldErrors({});
    play('click');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          email,
          message,
          website,
          startedAt: startedAtRef.current,
        }),
      });

      const json = (await response.json()) as {
        ok: boolean;
        data?: { message?: string };
        error?: { message?: string; fieldErrors?: FieldErrors };
      };

      if (!response.ok || !json.ok) {
        setStatus('error');
        setFeedback(json.error?.message ?? 'Không thể gửi tin nhắn lúc này. Vui lòng thử lại.');
        if (json.error?.fieldErrors) {
          setFieldErrors(json.error.fieldErrors);
        }
        play('error');
        return;
      }

      setStatus('success');
      setFeedback(
        json.data?.message ?? 'Tin nhắn đã được gửi thành công. Tín sẽ phản hồi sớm nhất.'
      );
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
      className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-20 sm:px-8 md:py-24"
    >
      <div className="mb-10 space-y-2.5">
        <h2
          className="font-semibold tracking-[-0.025em] text-ink-primary"
          style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.5rem)', lineHeight: 1.15 }}
        >
          Kết nối &amp; trao đổi
        </h2>
        <p className="max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-base">
          Góp ý về ZzzStream, hợp tác dự án phần mềm hoặc đơn giản là gửi một lời chào — tin nhắn
          được bảo vệ bằng rate-limit và xác thực nhiều lớp.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form column */}
        <LiquidCard interactiveTilt={false} className="p-6 sm:p-8 lg:col-span-7">
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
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
                <label htmlFor="contact-name" className="block text-xs font-medium text-ink-secondary">
                  Họ và tên
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  required
                  maxLength={80}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  aria-invalid={Boolean(fieldErrors.name?.length)}
                  className={cn(
                    'min-h-[46px] w-full rounded-xl border bg-white/[0.03] px-3.5 text-sm text-ink-primary placeholder:text-ink-muted/80 transition-colors focus:border-skyaccent/60 focus:bg-white/[0.05] focus:outline-none',
                    fieldErrors.name?.length ? 'border-rose-400/60' : 'border-white/10'
                  )}
                />
                {fieldErrors.name?.[0] && (
                  <p className="text-xs text-rose-300">{fieldErrors.name[0]}</p>
                )}
              </div>

              <div className="space-y-2">
                <label htmlFor="contact-email" className="block text-xs font-medium text-ink-secondary">
                  Email phản hồi
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  maxLength={120}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ban@domain.com"
                  aria-invalid={Boolean(fieldErrors.email?.length)}
                  className={cn(
                    'min-h-[46px] w-full rounded-xl border bg-white/[0.03] px-3.5 text-sm text-ink-primary placeholder:text-ink-muted/80 transition-colors focus:border-skyaccent/60 focus:bg-white/[0.05] focus:outline-none',
                    fieldErrors.email?.length ? 'border-rose-400/60' : 'border-white/10'
                  )}
                />
                {fieldErrors.email?.[0] && (
                  <p className="text-xs text-rose-300">{fieldErrors.email[0]}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  Nội dung tin nhắn
                </label>
                <span className="font-mono text-[10px] tabular-nums text-ink-muted">
                  {message.length}/1500
                </span>
              </div>
              <textarea
                id="contact-message"
                name="message"
                required
                rows={4}
                maxLength={1500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Chia sẻ ngắn gọn điều bạn muốn trao đổi..."
                aria-invalid={Boolean(fieldErrors.message?.length)}
                className={cn(
                  'w-full resize-none rounded-xl border bg-white/[0.03] px-3.5 py-3 text-sm leading-relaxed text-ink-primary placeholder:text-ink-muted/80 transition-colors focus:border-skyaccent/60 focus:bg-white/[0.05] focus:outline-none',
                  fieldErrors.message?.length ? 'border-rose-400/60' : 'border-white/10'
                )}
              />
              {fieldErrors.message?.[0] && (
                <p className="text-xs text-rose-300">{fieldErrors.message[0]}</p>
              )}
            </div>

            {status === 'success' && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 text-xs leading-relaxed text-emerald-200"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{feedback}</span>
              </div>
            )}

            {status === 'error' && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-xs leading-relaxed text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{feedback}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={status === 'submitting'}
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
                    className="group/link flex min-h-[54px] items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 py-3 transition-colors hover:border-skyaccent-soft/30 hover:bg-white/[0.055]"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink-primary">{row.label}</p>
                      <p className="font-mono text-[11px] text-ink-muted">{row.meta}</p>
                    </div>
                    <ExternalLink
                      className="h-4 w-4 text-ink-muted transition-transform duration-300 ease-optical group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5 group-hover/link:text-skyaccent"
                      aria-hidden="true"
                    />
                  </a>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyProfile}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 text-xs font-medium text-ink-secondary transition-colors hover:border-skyaccent-soft/25 hover:text-ink-primary"
            >
              {copiedUrl ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  <span>Đã sao chép liên kết trang</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Sao chép liên kết Profile</span>
                </>
              )}
            </button>
          </div>
        </LiquidCard>
      </div>
    </section>
  );
}
