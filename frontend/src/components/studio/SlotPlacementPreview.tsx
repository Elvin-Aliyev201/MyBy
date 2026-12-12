import type { ConfigPlacementSlot } from '@/types/api';

interface SlotPlacementPreviewProps {
  slotKey: ConfigPlacementSlot;
  slotDisplayName?: string;
  layoutOrientation?: string;
  maxWidgets?: number;
  compact?: boolean;
}

const SLOT_DESCRIPTIONS: Record<
  ConfigPlacementSlot,
  { title: string; caption: string; defaultOrientation: string }
> = {
  header: {
    title: 'Header (Sticky Top Bar)',
    caption:
      'Sticky navigation bar at the very top — renders search bar & compact dropdowns beside store brand and cart.',
    defaultOrientation: 'horizontal',
  },
  top_bar: {
    title: 'Top Bar (Filter Strip)',
    caption:
      'Full-width horizontal strip beneath the header — ideal for quick pill selectors, swatches, and toggles.',
    defaultOrientation: 'horizontal',
  },
  left_sidebar: {
    title: 'Left Sidebar (Facet Rail)',
    caption:
      'Persistent vertical rail to the left of products — best for multi-facet checkboxes, range sliders, and swatches.',
    defaultOrientation: 'vertical',
  },
  right_sidebar: {
    title: 'Right Sidebar (Secondary Rail)',
    caption:
      'Vertical rail to the right of the product grid — ideal for secondary specs, toggles, or promo filters.',
    defaultOrientation: 'vertical',
  },
  category_header: {
    title: 'Category Header (Inline Banner)',
    caption:
      'Prominent banner block at the top of the main catalog column — highlights featured category filters or search.',
    defaultOrientation: 'horizontal',
  },
  above_product_grid: {
    title: 'Above Product Grid (Toolbar)',
    caption:
      'Compact inline bar directly over the 4-column product cards — pairs neatly with count tags and sorting.',
    defaultOrientation: 'horizontal',
  },
};

export function SlotPlacementPreview({
  slotKey,
  slotDisplayName,
  layoutOrientation,
  maxWidgets,
  compact = false,
}: SlotPlacementPreviewProps) {
  const meta = SLOT_DESCRIPTIONS[slotKey];
  const isActive = (target: ConfigPlacementSlot) => slotKey === target;

  const zoneClass = (target: ConfigPlacementSlot) =>
    isActive(target)
      ? 'border-primary bg-primary/[0.06] ring-1 ring-primary/25 transition-all'
      : 'border-outline bg-surface-container-low opacity-55 transition-all';

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-1.5 h-1.5 rounded-full bg-status-active dot-breathe shrink-0" />
          <span className="font-mono text-[11px] font-medium text-on-surface truncate uppercase">
            {slotDisplayName ?? meta.title}
          </span>
        </div>
        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-container border border-outline text-on-surface-variant shrink-0">
          {layoutOrientation ?? meta.defaultOrientation}
          {maxWidgets ? ` · max ${maxWidgets}` : ''}
        </span>
      </div>

      {/* Storefront Browser Frame Wireframe */}
      <div className="bg-surface border border-outline-strong rounded-lg overflow-hidden">
        {/* Mini Browser Chrome */}
        <div className="px-2.5 py-1.5 bg-surface-container border-b border-outline flex items-center justify-between">
          <div className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-outline-strong" />
            <span className="w-1.5 h-1.5 rounded-full bg-outline-strong" />
            <span className="w-1.5 h-1.5 rounded-full bg-outline-strong" />
          </div>
          <span className="font-mono text-[9px] text-on-surface-variant">
            /s/storefront
          </span>
          <span className="w-4" />
        </div>

        <div className={`${compact ? 'p-2' : 'p-2.5'} flex flex-col gap-1.5`}>
          {/* SLOT 1: HEADER */}
          <div
            className={`px-2 py-1.5 rounded border flex items-center justify-between gap-2 ${zoneClass(
              'header',
            )}`}
          >
            <div className="w-9 h-2 rounded-xs bg-on-surface/70" />
            <div
              className={`flex-1 max-w-[110px] h-3.5 rounded-xs border flex items-center px-1.5 ${
                isActive('header')
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface border-outline'
              }`}
            >
              <span
                className={`font-mono text-[8px] ${
                  isActive('header') ? 'text-on-primary' : 'text-on-surface-variant'
                }`}
              >
                Search...
              </span>
            </div>
            <div className="flex items-center gap-1">
              <span
                className={`w-5 h-2 rounded-xs ${
                  isActive('header') ? 'bg-primary/60' : 'bg-outline-strong'
                }`}
              />
              <span className="w-3 h-3 rounded-xs border border-outline-strong bg-surface" />
            </div>
          </div>

          {/* SLOT 2: TOP_BAR */}
          <div
            className={`px-2 py-1 rounded border flex items-center gap-1 ${zoneClass(
              'top_bar',
            )}`}
          >
            <span className="font-mono text-[7px] text-on-surface-variant mr-0.5">
              TOP
            </span>
            {[0, 1, 2, 3].map((idx) => (
              <span
                key={idx}
                className={`h-2.5 rounded-full px-1.5 flex items-center ${
                  isActive('top_bar')
                    ? idx === 0
                      ? 'bg-primary w-8'
                      : 'bg-surface border border-primary w-7'
                    : 'bg-surface border border-outline w-7'
                }`}
              />
            ))}
          </div>

          {/* MAIN BODY: LEFT_SIDEBAR + CENTER + RIGHT_SIDEBAR */}
          <div className="grid grid-cols-12 gap-1.5">
            {/* SLOT 3: LEFT_SIDEBAR */}
            <div
              className={`col-span-3 rounded border p-1.5 flex flex-col gap-1.5 ${zoneClass(
                'left_sidebar',
              )}`}
            >
              <div className="flex items-center gap-1">
                <span
                  className={`w-1.5 h-1.5 rounded-xs ${
                    isActive('left_sidebar') ? 'bg-primary' : 'bg-outline-strong'
                  }`}
                />
                <span
                  className={`h-1.5 flex-1 rounded-xs ${
                    isActive('left_sidebar') ? 'bg-primary/70' : 'bg-outline-strong'
                  }`}
                />
              </div>
              <div
                className={`h-1 rounded-full ${
                  isActive('left_sidebar') ? 'bg-primary' : 'bg-outline-strong'
                }`}
              />
              <div className="flex gap-1">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isActive('left_sidebar') ? 'bg-primary' : 'bg-outline-strong'
                  }`}
                />
                <span className="w-2 h-2 rounded-full bg-outline-strong" />
                <span className="w-2 h-2 rounded-full bg-outline" />
              </div>
              <div className="h-2 w-full rounded-xs bg-surface border border-outline" />
            </div>

            {/* CENTER CATALOG COLUMN */}
            <div className="col-span-6 flex flex-col gap-1.5">
              {/* SLOT 5: CATEGORY_HEADER */}
              <div
                className={`rounded border px-2 py-1.5 flex items-center justify-between gap-1 ${zoneClass(
                  'category_header',
                )}`}
              >
                <div className="flex flex-col gap-0.5">
                  <span
                    className={`w-12 h-1.5 rounded-xs ${
                      isActive('category_header') ? 'bg-primary' : 'bg-outline-strong'
                    }`}
                  />
                  <span className="w-8 h-1 rounded-xs bg-outline-strong" />
                </div>
                <span
                  className={`px-1.5 py-0.5 rounded-full font-mono text-[7px] ${
                    isActive('category_header')
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface border border-outline text-on-surface-variant'
                  }`}
                >
                  Banner
                </span>
              </div>

              {/* SLOT 6: ABOVE_PRODUCT_GRID */}
              <div
                className={`rounded border px-2 py-1 flex items-center justify-between gap-1 ${zoneClass(
                  'above_product_grid',
                )}`}
              >
                <div className="flex items-center gap-1">
                  <span
                    className={`h-2 w-7 rounded-full ${
                      isActive('above_product_grid')
                        ? 'bg-primary'
                        : 'bg-outline-strong'
                    }`}
                  />
                  <span
                    className={`h-2 w-6 rounded-full ${
                      isActive('above_product_grid')
                        ? 'bg-surface border border-primary'
                        : 'bg-surface border border-outline'
                    }`}
                  />
                </div>
                <span className="w-7 h-2 rounded-xs bg-surface border border-outline" />
              </div>

              {/* MUTED PRODUCT CARDS GRID */}
              <div className="grid grid-cols-3 gap-1">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="border border-outline rounded-xs p-1 bg-surface flex flex-col gap-1 opacity-70"
                  >
                    <div className="aspect-square bg-surface-container rounded-xs" />
                    <div className="h-1 w-4/5 bg-outline-strong rounded-xs" />
                    <div className="h-1 w-1/2 bg-outline rounded-xs" />
                  </div>
                ))}
              </div>
            </div>

            {/* SLOT 4: RIGHT_SIDEBAR */}
            <div
              className={`col-span-3 rounded border p-1.5 flex flex-col gap-1.5 ${zoneClass(
                'right_sidebar',
              )}`}
            >
              <span
                className={`h-1.5 w-4/5 rounded-xs ${
                  isActive('right_sidebar') ? 'bg-primary' : 'bg-outline-strong'
                }`}
              />
              <div className="h-2.5 w-full rounded-xs bg-surface border border-outline" />
              <div className="flex items-center justify-between">
                <span className="h-1.5 w-5 rounded-xs bg-outline-strong" />
                <span
                  className={`w-4 h-2 rounded-full ${
                    isActive('right_sidebar') ? 'bg-primary' : 'bg-outline-strong'
                  }`}
                />
              </div>
              <div className="h-2 w-full rounded-xs bg-surface border border-outline" />
            </div>
          </div>
        </div>
      </div>

      <p className="font-body text-[11px] leading-[16px] text-on-surface-variant">
        {meta.caption}
      </p>
    </div>
  );
}
