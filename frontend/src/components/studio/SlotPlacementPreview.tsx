import type { CSSProperties } from 'react';
import { tr, useTranslation } from '@/i18n/useTranslation';
import type { ConfigPlacementSlot } from '@/types/api';

interface SlotPlacementPreviewProps {
  slotKey: ConfigPlacementSlot;
  slotDisplayName?: string;
  layoutOrientation?: string;
  maxWidgets?: number;
  compact?: boolean;
  darkShell?: boolean;
}

export function SlotPlacementPreview({
  slotKey,
  slotDisplayName,
  layoutOrientation,
  maxWidgets,
  compact = false,
  darkShell = false,
}: SlotPlacementPreviewProps) {
  const { t, locale } = useTranslation();
  const meta = t.slots[slotKey];
  const isActive = (target: ConfigPlacementSlot) => slotKey === target;

  const orientationLabel =
    layoutOrientation === 'vertical'
      ? meta.orientationVertical
      : layoutOrientation === 'horizontal'
        ? meta.orientationHorizontal
        : slotKey === 'left_sidebar' || slotKey === 'right_sidebar'
          ? meta.orientationVertical
          : meta.orientationHorizontal;

  const zoneStyle = (target: ConfigPlacementSlot): CSSProperties =>
    isActive(target)
      ? {
          border: '1px solid var(--blue-600)',
          background: 'var(--blue-50)',
          boxShadow: '0 0 0 1px var(--blue-100)',
          borderRadius: 'var(--r-small)',
          transition: 'all 180ms var(--ease-out)',
        }
      : {
          border: '1px solid var(--border)',
          background: 'var(--surface-2)',
          opacity: 0.6,
          borderRadius: 'var(--r-small)',
          transition: 'all 180ms var(--ease-out)',
        };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-1.5 h-1.5 rounded-full dot-breathe shrink-0"
            style={{ background: 'var(--green-600)' }}
          />
          <span
            className="tabular truncate uppercase"
            style={{
              fontSize: 'var(--fs-11)',
              fontWeight: 600,
              color: darkShell ? 'var(--surface)' : 'var(--text)',
            }}
          >
            {slotDisplayName?.trim() || meta.title}
          </span>
        </div>
        <span
          className="tabular px-1.5 py-0.5 shrink-0"
          style={{
            fontSize: 10,
            borderRadius: 'var(--r-small)',
            border: `1px solid ${darkShell ? 'var(--navy-line)' : 'var(--border)'}`,
            background: darkShell ? 'var(--navy-800)' : 'var(--surface-3)',
            color: darkShell ? 'var(--navy-text)' : 'var(--text-2)',
          }}
        >
          {orientationLabel}
          {maxWidgets ? ` · ${tr(locale, 'maks', 'max', 'макс.')} ${maxWidgets}` : ''}
        </span>
      </div>

      <div
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border-strong)',
          borderRadius: 'var(--r-card)',
          overflow: 'hidden',
        }}
      >
        <div
          className="px-2.5 py-1.5 flex items-center justify-between"
          style={{
            background: 'var(--surface-3)',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div className="flex items-center gap-1">
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: 'var(--border-strong)' }}
            />
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: 'var(--border-strong)' }}
            />
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: 'var(--border-strong)' }}
            />
          </div>
          <span className="tabular" style={{ fontSize: 9, color: 'var(--text-3)' }}>
            /s/storefront
          </span>
          <span className="w-4" />
        </div>

        <div className={`${compact ? 'p-2' : 'p-2.5'} flex flex-col gap-1.5`}>
          <div
            className="px-2 py-1.5 flex items-center justify-between gap-2"
            style={zoneStyle('header')}
          >
            <div
              className="w-9 h-2"
              style={{
                borderRadius: 2,
                background: 'var(--text)',
                opacity: 0.72,
              }}
            />
            <div
              className="flex-1 max-w-[110px] h-3.5 flex items-center px-1.5"
              style={{
                borderRadius: 3,
                background: isActive('header') ? 'var(--blue-600)' : 'var(--surface)',
                border: `1px solid ${isActive('header') ? 'var(--blue-600)' : 'var(--border)'}`,
                color: isActive('header') ? 'var(--surface)' : 'var(--text-3)',
              }}
            >
              <span
                className="tabular truncate"
                style={{
                  fontSize: 8,
                  color: isActive('header') ? 'var(--surface)' : 'var(--text-3)',
                }}
              >
                {t.studio.modules.search}...
              </span>
            </div>
            <div className="flex items-center gap-1">
              <span
                className="w-5 h-2"
                style={{
                  borderRadius: 2,
                  background: isActive('header') ? 'var(--blue-700)' : 'var(--border-strong)',
                  opacity: isActive('header') ? 0.75 : 1,
                }}
              />
              <span
                className="w-3 h-3"
                style={{
                  borderRadius: 2,
                  border: '1px solid var(--border-strong)',
                  background: 'var(--surface)',
                }}
              />
            </div>
          </div>

          <div className="px-2 py-1 flex items-center gap-1" style={zoneStyle('top_bar')}>
            <span
              className="tabular"
              style={{ fontSize: 7, color: 'var(--text-3)', marginRight: 2 }}
            >
              {tr(locale, 'ÜST', 'TOP', 'ВЕРХ')}
            </span>
            {[0, 1, 2, 3].map((idx) => (
              <span
                key={idx}
                className={`h-2.5 rounded-full px-1.5 flex items-center ${
                  isActive('top_bar') && idx === 0 ? 'w-8' : 'w-7'
                }`}
                style={
                  isActive('top_bar')
                    ? idx === 0
                      ? { background: 'var(--blue-600)' }
                      : { background: 'var(--surface)', border: '1px solid var(--blue-600)' }
                    : { background: 'var(--surface)', border: '1px solid var(--border)' }
                }
              />
            ))}
          </div>

          <div className="grid grid-cols-12 gap-1.5">
            <div
              className="col-span-3 p-1.5 flex flex-col gap-1.5"
              style={zoneStyle('left_sidebar')}
            >
              <div className="flex items-center gap-1">
                <span
                  className="w-1.5 h-1.5"
                  style={{
                    borderRadius: 2,
                    background: isActive('left_sidebar')
                      ? 'var(--blue-600)'
                      : 'var(--border-strong)',
                  }}
                />
                <span
                  className="h-1.5 flex-1"
                  style={{
                    borderRadius: 2,
                    background: isActive('left_sidebar')
                      ? 'var(--blue-700)'
                      : 'var(--border-strong)',
                    opacity: isActive('left_sidebar') ? 0.75 : 1,
                  }}
                />
              </div>
              <div
                className="h-1 rounded-full"
                style={{
                  background: isActive('left_sidebar')
                    ? 'var(--blue-600)'
                    : 'var(--border-strong)',
                }}
              />
              <div className="flex gap-1">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{
                    background: isActive('left_sidebar')
                      ? 'var(--blue-600)'
                      : 'var(--border-strong)',
                  }}
                />
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ background: 'var(--border-strong)' }}
                />
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ background: 'var(--border)' }}
                />
              </div>
              <div
                className="h-2 w-full"
                style={{
                  borderRadius: 2,
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                }}
              />
            </div>

            <div className="col-span-6 flex flex-col gap-1.5">
              <div
                className="px-2 py-1.5 flex items-center justify-between gap-1"
                style={zoneStyle('category_header')}
              >
                <div className="flex flex-col gap-0.5">
                  <span
                    className="w-12 h-1.5"
                    style={{
                      borderRadius: 2,
                      background: isActive('category_header')
                        ? 'var(--blue-600)'
                        : 'var(--border-strong)',
                    }}
                  />
                  <span
                    className="w-8 h-1"
                    style={{ borderRadius: 2, background: 'var(--border-strong)' }}
                  />
                </div>
                <span
                  className="px-1.5 py-0.5 rounded-full tabular"
                  style={
                    isActive('category_header')
                      ? {
                          fontSize: 7,
                          background: 'var(--blue-600)',
                          color: 'var(--surface)',
                        }
                      : {
                          fontSize: 7,
                          background: 'var(--surface)',
                          border: '1px solid var(--border)',
                          color: 'var(--text-3)',
                        }
                  }
                >
                  {tr(locale, 'Banner', 'Banner', 'Баннер')}
                </span>
              </div>

              <div
                className="px-2 py-1 flex items-center justify-between gap-1"
                style={zoneStyle('above_product_grid')}
              >
                <div className="flex items-center gap-1">
                  <span
                    className="h-2 w-7 rounded-full"
                    style={{
                      background: isActive('above_product_grid')
                        ? 'var(--blue-600)'
                        : 'var(--border-strong)',
                    }}
                  />
                  <span
                    className="h-2 w-6 rounded-full"
                    style={{
                      background: 'var(--surface)',
                      border: `1px solid ${
                        isActive('above_product_grid') ? 'var(--blue-600)' : 'var(--border)'
                      }`,
                    }}
                  />
                </div>
                <span
                  className="w-7 h-2"
                  style={{
                    borderRadius: 2,
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                  }}
                />
              </div>

              <div className="grid grid-cols-3 gap-1">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="p-1 flex flex-col gap-1"
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 3,
                      background: 'var(--surface)',
                      opacity: 0.72,
                    }}
                  >
                    <div
                      className="aspect-square"
                      style={{ background: 'var(--surface-3)', borderRadius: 2 }}
                    />
                    <div
                      className="h-1 w-4/5"
                      style={{ background: 'var(--border-strong)', borderRadius: 2 }}
                    />
                    <div
                      className="h-1 w-1/2"
                      style={{ background: 'var(--border)', borderRadius: 2 }}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div
              className="col-span-3 p-1.5 flex flex-col gap-1.5"
              style={zoneStyle('right_sidebar')}
            >
              <span
                className="h-1.5 w-4/5"
                style={{
                  borderRadius: 2,
                  background: isActive('right_sidebar')
                    ? 'var(--blue-600)'
                    : 'var(--border-strong)',
                }}
              />
              <div
                className="h-2.5 w-full"
                style={{
                  borderRadius: 2,
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                }}
              />
              <div className="flex items-center justify-between">
                <span
                  className="h-1.5 w-5"
                  style={{ borderRadius: 2, background: 'var(--border-strong)' }}
                />
                <span
                  className="w-4 h-2 rounded-full"
                  style={{
                    background: isActive('right_sidebar')
                      ? 'var(--blue-600)'
                      : 'var(--border-strong)',
                  }}
                />
              </div>
              <div
                className="h-2 w-full"
                style={{
                  borderRadius: 2,
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <p
        style={{
          fontSize: 'var(--fs-11)',
          lineHeight: '16px',
          color: darkShell ? 'var(--navy-text-dim)' : 'var(--text-2)',
        }}
      >
        {meta.caption}
      </p>
    </div>
  );
}
