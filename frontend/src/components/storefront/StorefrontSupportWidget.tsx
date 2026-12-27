import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  ChevronDown,
  Clock,
  HelpCircle,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { useCompareStore } from '@/stores/compareStore';
import type { SupportConfig } from '@/types/api';

function toWaDigits(phone: string): string {
  return phone.replace(/\D/g, '');
}

function toTelHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

interface StorefrontSupportWidgetProps {
  support?: SupportConfig | null;
}

export function StorefrontSupportWidget({ support }: StorefrontSupportWidgetProps) {
  const { locale } = useTranslation();
  const { slug } = useParams<{ slug?: string }>();
  const hasCompareItems = useCompareStore((s) =>
    slug ? (s.bySlug[slug]?.length ?? 0) > 0 : false,
  );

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

  const whatsAppDisplay = support?.whatsAppPhone?.trim() || '';
  const supportPhoneDisplay = support?.supportPhone?.trim() || whatsAppDisplay || '';
  const workingHours = support?.workingHours?.trim() || '';
  const faqs = support?.faqs ?? [];

  if (!whatsAppDisplay && !supportPhoneDisplay && faqs.length === 0) {
    return null;
  }

  const copy = {
    buttonLabel: tr(locale, 'Dəstək & WhatsApp', 'Support & FAQ', 'Поддержка и FAQ'),
    title: tr(locale, 'Müştəri Dəstəyi', 'Customer Support', 'Служба поддержки'),
    subtitle: tr(
      locale,
      'Sürətli WhatsApp əlaqəsi və tez-tez verilən suallar',
      'Instant WhatsApp assistance & frequently asked questions',
      'Быстрая связь в WhatsApp и ответы на частые вопросы',
    ),
    whatsappCta: tr(locale, 'WhatsApp ilə Yaz', 'Chat on WhatsApp', 'Написать в WhatsApp'),
    callLabel: tr(locale, 'Zəng et', 'Call Support', 'Позвонить'),
    hoursLabel: tr(locale, 'İş saatları', 'Working hours', 'Часы работы'),
    faqTitle: tr(
      locale,
      'Tez-tez Verilən Suallar',
      'Frequently Asked Questions',
      'Часто задаваемые вопросы',
    ),
    noFaqs: tr(
      locale,
      'Sualınız varsa WhatsApp və ya telefon vasitəsilə bizimlə əlaqə saxlayın.',
      'Reach out anytime via WhatsApp or phone for quick assistance.',
      'Свяжитесь с нами в любое время через WhatsApp или по телефону.',
    ),
  };

  return (
    <div
      className={`sf-support-widget fixed ${hasCompareItems ? 'sf-support-widget--above-compare bottom-40 md:bottom-24' : 'bottom-20 md:bottom-4'} right-4 ${open ? 'z-50' : 'z-30'} flex flex-col items-end gap-2.5`}
    >
      {open ? (
        <div
          role="dialog"
          aria-label={copy.title}
          className="sf-card w-[min(calc(100vw-2.5rem),360px)] border overflow-hidden flex flex-col"
          style={{
            background: 'var(--sf-surface, var(--surface))',
            borderColor: 'var(--sf-border, var(--border))',
            color: 'var(--sf-text, var(--text))',
            boxShadow: 'var(--shadow-modal)',
          }}
        >
          <div
            className="px-4 py-3.5 flex items-start justify-between gap-3"
            style={{
              background: 'var(--sf-primary, var(--blue-600))',
              color: 'var(--sf-on-primary, var(--color-on-primary))',
            }}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full dot-breathe shrink-0"
                  style={{ background: 'var(--green-600)' }}
                />
                <h3
                  className="text-[14px] font-semibold truncate"
                  style={{
                    fontFamily: 'var(--sf-font-heading, var(--font-ui))',
                    color: 'var(--sf-on-primary, var(--color-on-primary))',
                  }}
                >
                  {copy.title}
                </h3>
              </div>
              <p className="text-[11px] opacity-85 mt-0.5 leading-snug">
                {copy.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={tr(locale, 'Bağla', 'Close', 'Закрыть')}
              className="w-7 h-7 rounded-full flex items-center justify-center transition-opacity hover:opacity-80 shrink-0"
              style={{
                background: 'color-mix(in srgb, var(--sf-on-primary, var(--surface)) 16%, transparent)',
                color: 'var(--sf-on-primary, var(--color-on-primary))',
              }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-4 flex flex-col gap-3 max-h-[65vh] overflow-y-auto">
            {whatsAppDisplay ? (
              <a
                href={`https://wa.me/${toWaDigits(whatsAppDisplay)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full px-3.5 py-2.5 border hover:brightness-95 transition-all flex items-center justify-between gap-3"
                style={{
                  borderRadius: 'var(--sf-radius-control, var(--r-control))',
                  background: 'var(--green-50)',
                  borderColor: 'var(--green-line)',
                  color: 'var(--green-700)',
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-8 h-8 rounded-[var(--sf-radius-control,var(--r-small))] flex items-center justify-center shrink-0"
                    style={{
                      background: 'var(--green-600)',
                      color: 'var(--color-on-primary)',
                    }}
                  >
                    <MessageCircle className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold truncate">{copy.whatsappCta}</p>
                    <p className="font-mono text-[11px] opacity-85 truncate">
                      {whatsAppDisplay}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] font-semibold shrink-0">→</span>
              </a>
            ) : null}

            {(supportPhoneDisplay || workingHours) ? (
              <div className="grid grid-cols-1 gap-2">
                {supportPhoneDisplay ? (
                  <a
                    href={toTelHref(supportPhoneDisplay)}
                    className="px-3 py-2 border transition-opacity hover:opacity-85 flex items-center justify-between gap-2"
                    style={{
                      borderRadius: 'var(--sf-radius-control, var(--r-control))',
                      borderColor: 'var(--sf-border, var(--border))',
                      background: 'var(--sf-surface, var(--surface))',
                      color: 'var(--sf-text, var(--text))',
                    }}
                  >
                    <span className="inline-flex items-center gap-2 text-[12px] font-medium">
                      <Phone
                        className="w-3.5 h-3.5"
                        style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                      />
                      <span>{copy.callLabel}</span>
                    </span>
                    <span className="font-mono text-[12px] tabular-nums">
                      {supportPhoneDisplay}
                    </span>
                  </a>
                ) : null}

                {workingHours ? (
                  <div
                    className="px-3 py-2 border flex items-center justify-between gap-2"
                    style={{
                      borderRadius: 'var(--sf-radius-control, var(--r-control))',
                      borderColor: 'var(--sf-border, var(--border))',
                      background: 'var(--sf-surface-muted, var(--surface-2))',
                    }}
                  >
                    <span
                      className="inline-flex items-center gap-2 text-[12px]"
                      style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{copy.hoursLabel}</span>
                    </span>
                    <span
                      className="font-mono text-[11px]"
                      style={{ color: 'var(--sf-text, var(--text))' }}
                    >
                      {workingHours}
                    </span>
                  </div>
                ) : null}
              </div>
            ) : null}

            {faqs.length > 0 ? (
              <div
                className="pt-2 border-t flex flex-col gap-2"
                style={{ borderColor: 'var(--sf-border, var(--border))' }}
              >
                <div className="flex items-center gap-1.5">
                  <HelpCircle
                    className="w-3.5 h-3.5"
                    style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                  />
                  <span
                    className="font-mono text-[11px] font-medium uppercase tracking-wider"
                    style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                  >
                    {copy.faqTitle}
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  {faqs.map((faq) => {
                    const expanded = openFaqId === faq.id;
                    return (
                      <div
                        key={faq.id}
                        className="border overflow-hidden"
                        style={{
                          borderRadius: 'var(--sf-radius-control, var(--r-control))',
                          borderColor: 'var(--sf-border, var(--border))',
                          background: 'var(--sf-surface, var(--surface))',
                        }}
                      >
                        <button
                          type="button"
                          aria-expanded={expanded}
                          onClick={() =>
                            setOpenFaqId((curr) => (curr === faq.id ? null : faq.id))
                          }
                          className="w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-opacity hover:opacity-80"
                        >
                          <span
                            className="text-[12px] font-medium leading-snug"
                            style={{ color: 'var(--sf-text, var(--text))' }}
                          >
                            {faq.question}
                          </span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                              expanded ? 'rotate-180' : ''
                            }`}
                            style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                          />
                        </button>
                        {expanded ? (
                          <div
                            className="px-3 pb-2.5 pt-1.5 border-t text-[12px] leading-relaxed"
                            style={{
                              borderColor: 'var(--sf-border, var(--border))',
                              color: 'var(--sf-text-muted, var(--text-2))',
                            }}
                          >
                            {faq.answer}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p
                className="text-[11px] pt-1"
                style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
              >
                {copy.noFaqs}
              </p>
            )}
          </div>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="sf-btn sf-btn--primary"
        style={{
          borderRadius: '999px',
          boxShadow: 'var(--shadow-raised)',
        }}
      >
        <MessageCircle className="w-4 h-4" />
        <span>{copy.buttonLabel}</span>
      </button>
    </div>
  );
}
