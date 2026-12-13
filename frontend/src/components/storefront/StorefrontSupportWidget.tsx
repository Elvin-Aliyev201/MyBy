import { useEffect, useState } from 'react';
import {
  ChevronDown,
  Clock,
  HelpCircle,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import type { SupportConfig } from '@/types/api';

const DEFAULT_SUPPORT_PHONE = '+994 55 892 32 81';

function toWaDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length > 0 ? digits : '994558923281';
}

function toTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return `tel:${cleaned || '+994558923281'}`;
}

interface StorefrontSupportWidgetProps {
  support?: SupportConfig | null;
}

export function StorefrontSupportWidget({ support }: StorefrontSupportWidgetProps) {
  const { locale } = useTranslation();
  const isAz = locale === 'az';

  const [open, setOpen] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const whatsAppDisplay =
    support?.whatsAppPhone?.trim() || DEFAULT_SUPPORT_PHONE;
  const supportPhoneDisplay =
    support?.supportPhone?.trim() || whatsAppDisplay || DEFAULT_SUPPORT_PHONE;
  const workingHours =
    support?.workingHours?.trim() ||
    (isAz ? 'Hər gün 09:00 – 21:00' : 'Daily 09:00 – 21:00');
  const faqs = support?.faqs ?? [];

  const copy = {
    buttonLabel: isAz ? 'Dəstək & WhatsApp' : 'Support & FAQ',
    title: isAz ? 'Müştəri Dəstəyi' : 'Customer Support',
    subtitle: isAz
      ? 'Sürətli WhatsApp əlaqəsi və tez-tez verilən suallar'
      : 'Instant WhatsApp assistance & frequently asked questions',
    whatsappCta: isAz ? 'WhatsApp ilə Yaz' : 'Chat on WhatsApp',
    callLabel: isAz ? 'Zəng et' : 'Call Support',
    hoursLabel: isAz ? 'İş saatları' : 'Working hours',
    faqTitle: isAz ? 'Tez-tez Verilən Suallar' : 'Frequently Asked Questions',
    noFaqs: isAz
      ? 'Sualınız varsa WhatsApp və ya telefon vasitəsilə bizimlə əlaqə saxlayın.'
      : 'Reach out anytime via WhatsApp or phone for quick assistance.',
  };

  return (
    <div className="fixed bottom-5 right-5 z-30 flex flex-col items-end gap-3">
      {open ? (
        <div
          role="dialog"
          aria-label={copy.title}
          className="w-[min(calc(100vw-2.5rem),360px)] glass-card border border-outline-strong rounded-2xl overflow-hidden flex flex-col"
        >
          <div className="glass-obsidian px-4 py-3.5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-status-active dot-breathe shrink-0" />
                <h3 className="font-headline text-[14px] font-semibold text-white truncate">
                  {copy.title}
                </h3>
              </div>
              <p className="font-body text-[11px] text-white/75 mt-0.5 leading-snug">
                {copy.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={isAz ? 'Bağla' : 'Close'}
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-4 flex flex-col gap-3 max-h-[65vh] overflow-y-auto">
            <a
              href={`https://wa.me/${toWaDigits(whatsAppDisplay)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full px-3.5 py-2.5 rounded-xl bg-emerald-surface border border-status-active/35 text-on-emerald-surface hover:brightness-95 transition-all flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-status-active text-white flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="font-label text-[13px] font-semibold truncate">
                    {copy.whatsappCta}
                  </p>
                  <p className="font-mono text-[11px] opacity-85 truncate">
                    {whatsAppDisplay}
                  </p>
                </div>
              </div>
              <span className="font-mono text-[11px] font-semibold shrink-0">→</span>
            </a>

            <div className="grid grid-cols-1 gap-2">
              <a
                href={toTelHref(supportPhoneDisplay)}
                className="px-3 py-2 rounded-lg border border-outline bg-surface/85 hover:border-primary transition-colors flex items-center justify-between gap-2"
              >
                <span className="inline-flex items-center gap-2 font-label text-[12px] font-medium text-on-surface">
                  <Phone className="w-3.5 h-3.5 text-on-surface-variant" />
                  <span>{copy.callLabel}</span>
                </span>
                <span className="font-mono text-[12px] text-on-surface tabular-nums">
                  {supportPhoneDisplay}
                </span>
              </a>

              <div className="px-3 py-2 rounded-lg border border-outline bg-surface-container-low flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-label text-[12px] text-on-surface-variant">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{copy.hoursLabel}</span>
                </span>
                <span className="font-mono text-[11px] text-on-surface">
                  {workingHours}
                </span>
              </div>
            </div>

            {faqs.length > 0 ? (
              <div className="pt-2 border-t border-outline flex flex-col gap-2">
                <div className="flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-on-surface-variant" />
                  <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                    {copy.faqTitle}
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  {faqs.map((faq) => {
                    const expanded = openFaqId === faq.id;
                    return (
                      <div
                        key={faq.id}
                        className="rounded-lg border border-outline bg-surface/85 overflow-hidden"
                      >
                        <button
                          type="button"
                          aria-expanded={expanded}
                          onClick={() =>
                            setOpenFaqId((curr) => (curr === faq.id ? null : faq.id))
                          }
                          className="w-full px-3 py-2 text-left flex items-center justify-between gap-2 hover:bg-surface-container-low transition-colors"
                        >
                          <span className="font-label text-[12px] font-medium text-on-surface leading-snug">
                            {faq.question}
                          </span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 text-on-surface-variant shrink-0 transition-transform ${
                              expanded ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {expanded ? (
                          <div className="px-3 pb-2.5 pt-1 border-t border-outline/60 font-body text-[12px] text-on-surface-variant leading-relaxed">
                            {faq.answer}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="font-body text-[11px] text-on-surface-variant pt-1">
                {copy.noFaqs}
              </p>
            )}
          </div>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="glass-obsidian inline-flex items-center gap-2 px-4 py-2.5 rounded-full font-label text-[13px] font-medium text-white hover:opacity-95 active:scale-[0.98] transition-all"
      >
        <MessageCircle className="w-4 h-4 text-status-active" />
        <span>{copy.buttonLabel}</span>
      </button>
    </div>
  );
}
