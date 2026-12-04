import React, { useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import { getBuiltinCaptcha, getCaptchaConfig } from '../api';

export interface CaptchaValue {
  captchaToken: string;
  captchaAnswer: string;
}

interface Props {
  onReady?: (complete: boolean) => void;
  onChange: (value: CaptchaValue) => void;
  resetSignal?: number;
}

declare global {
  interface Window {
    turnstile?: any;
    grecaptcha?: any;
  }
}

/**
 * Renders either the built-in SVG math CAPTCHA (default, no keys needed)
 * or a Cloudflare Turnstile / Google reCAPTCHA widget when configured.
 * The answer/token are surfaced via onChange and verified server-side.
 */
export default function Captcha({ onChange, onReady, resetSignal }: Props) {
  const [provider, setProvider] = useState<'turnstile' | 'recaptcha' | 'builtin' | null>(null);
  const [siteKey, setSiteKey] = useState('');
  const [svg, setSvg] = useState('');
  const [token, setToken] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(true);
  const widgetRef = useRef<HTMLDivElement>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    getCaptchaConfig()
      .then(async (cfg) => {
        if (!alive) return;
        setProvider(cfg.provider);
        setSiteKey(cfg.siteKey);
        if (cfg.provider === 'builtin') {
          const cap = await getBuiltinCaptcha();
          if (!alive) return;
          setSvg(cap.svg);
          setToken(cap.token);
          setAnswer('');
          onChange({ captchaToken: cap.token, captchaAnswer: '' });
          onReady?.(false);
        }
      })
      .catch(() => setProvider('builtin'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey, resetSignal]);

  // External widget rendering
  useEffect(() => {
    if (provider !== 'turnstile' && provider !== 'recaptcha') return;
    if (!siteKey || !widgetRef.current) return;
    const ensureScript = (src: string, id: string) =>
      new Promise<void>((resolve) => {
        if (document.getElementById(id)) return resolve();
        const s = document.createElement('script');
        s.src = src;
        s.async = true;
        s.defer = true;
        s.id = id;
        s.onload = () => resolve();
        document.head.appendChild(s);
      });

    let cancelled = false;
    (async () => {
      if (provider === 'turnstile') {
        await ensureScript('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', 'cf-turnstile-script');
        if (cancelled || !window.turnstile || !widgetRef.current) return;
        widgetRef.current.innerHTML = '';
        window.turnstile.render(widgetRef.current, {
          sitekey: siteKey,
          callback: (t: string) => {
            setToken(t);
            onChange({ captchaToken: t, captchaAnswer: '' });
            onReady?.(true);
          },
          'expired-callback': () => onReady?.(false),
          'error-callback': () => onReady?.(false),
        });
      } else {
        await ensureScript('https://www.google.com/recaptcha/api.js?render=explicit', 'recaptcha-script');
        if (cancelled || !window.grecaptcha || !widgetRef.current) return;
        const render = () => {
          widgetRef.current!.innerHTML = '';
          window.grecaptcha.render(widgetRef.current, {
            sitekey: siteKey,
            callback: (t: string) => {
              setToken(t);
              onChange({ captchaToken: t, captchaAnswer: '' });
              onReady?.(true);
            },
            'expired-callback': () => onReady?.(false),
          });
        };
        window.grecaptcha.ready(render);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider, siteKey]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-2 text-xs text-navy-100/50">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Güvenlik doğrulaması yükleniyor…
      </div>
    );
  }

  if (provider === 'builtin') {
    return (
      <div>
        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-navy-100/60">
          <ShieldCheck className="h-3.5 w-3.5" /> Güvenlik Doğrulaması
        </label>
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-xl bg-white p-1.5">
            <img
              src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`}
              alt="Güvenlik doğrulaması"
              width={140}
              height={49}
              className="h-[49px] w-[140px] select-none rounded-md"
              draggable={false}
            />
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="rounded-md p-1.5 text-navy-400 hover:bg-navy-900/5 hover:text-navy-700"
              aria-label="Yenile"
              title="Yeni kod"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            required
            value={answer}
            onChange={(e) => {
              const v = e.target.value.replace(/[^0-9]/g, '').slice(0, 3);
              setAnswer(v);
              onChange({ captchaToken: token, captchaAnswer: v });
            }}
            placeholder="Sonuç"
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 text-sm text-white placeholder-white/25 outline-none transition focus:border-brand-400/60 focus:ring-2 focus:ring-brand-500/30"
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-navy-100/60">
        <ShieldCheck className="h-3.5 w-3.5" /> Güvenlik Doğrulaması
      </label>
      <div ref={widgetRef} />
    </div>
  );
}
