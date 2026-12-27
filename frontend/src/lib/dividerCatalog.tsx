import type { CSSProperties, JSX } from 'react';
import type { DividerCatalogItem } from '@/api/studioAssetsApi';
import { cn } from '@/lib/cn';

export const FALLBACK_DIVIDERS: DividerCatalogItem[] = [
  { id: 'hairline', name: 'Hairline Rule', category: 'line', viewBox: '0 0 1440 24', pathData: 'M0,12 L1440,12', secondaryPathData: null, isStrokeOnly: true, defaultHeightPx: 16, defaultStrokeWidth: 1, strokeDashArray: null },
  { id: 'dashed_line', name: 'Dashed Rule', category: 'line', viewBox: '0 0 1440 24', pathData: 'M0,12 L1440,12', secondaryPathData: null, isStrokeOnly: true, defaultHeightPx: 16, defaultStrokeWidth: 2, strokeDashArray: '12 8' },
  { id: 'dotted_line', name: 'Dotted Rule', category: 'line', viewBox: '0 0 1440 24', pathData: 'M0,12 L1440,12', secondaryPathData: null, isStrokeOnly: true, defaultHeightPx: 16, defaultStrokeWidth: 2, strokeDashArray: '2 10' },
  { id: 'double_line', name: 'Double Rule', category: 'line', viewBox: '0 0 1440 24', pathData: 'M0,8 L1440,8', secondaryPathData: 'M0,16 L1440,16', isStrokeOnly: true, defaultHeightPx: 20, defaultStrokeWidth: 1, strokeDashArray: null },
  { id: 'zigzag_line', name: 'Zigzag Line', category: 'line', viewBox: '0 0 1440 24', pathData: 'M0,18 L30,6 L60,18 L90,6 L120,18 L150,6 L180,18 L210,6 L240,18 L270,6 L300,18 L330,6 L360,18 L390,6 L420,18 L450,6 L480,18 L510,6 L540,18 L570,6 L600,18 L630,6 L660,18 L690,6 L720,18 L750,6 L780,18 L810,6 L840,18 L870,6 L900,18 L930,6 L960,18 L990,6 L1020,18 L1050,6 L1080,18 L1110,6 L1140,18 L1170,6 L1200,18 L1230,6 L1260,18 L1290,6 L1320,18 L1350,6 L1380,18 L1410,6 L1440,18', secondaryPathData: null, isStrokeOnly: true, defaultHeightPx: 20, defaultStrokeWidth: 2, strokeDashArray: null },
  { id: 'wave_line', name: 'Sine Wave Line', category: 'line', viewBox: '0 0 1440 24', pathData: 'M0,12 Q45,2 90,12 T180,12 T270,12 T360,12 T450,12 T540,12 T630,12 T720,12 T810,12 T900,12 T990,12 T1080,12 T1170,12 T1260,12 T1350,12 T1440,12', secondaryPathData: null, isStrokeOnly: true, defaultHeightPx: 20, defaultStrokeWidth: 2, strokeDashArray: null },
  { id: 'scallop_line', name: 'Scallop Line', category: 'line', viewBox: '0 0 1440 24', pathData: 'M0,16 Q30,4 60,16 Q90,4 120,16 Q150,4 180,16 Q210,4 240,16 Q270,4 300,16 Q330,4 360,16 Q390,4 420,16 Q450,4 480,16 Q510,4 540,16 Q570,4 600,16 Q630,4 660,16 Q690,4 720,16 Q750,4 780,16 Q810,4 840,16 Q870,4 900,16 Q930,4 960,16 Q990,4 1020,16 Q1050,4 1080,16 Q1110,4 1140,16 Q1170,4 1200,16 Q1230,4 1260,16 Q1290,4 1320,16 Q1350,4 1380,16 Q1410,4 1440,16', secondaryPathData: null, isStrokeOnly: true, defaultHeightPx: 20, defaultStrokeWidth: 2, strokeDashArray: null },
  { id: 'stitch_line', name: 'Stitch Dash Line', category: 'line', viewBox: '0 0 1440 24', pathData: 'M0,12 L1440,12', secondaryPathData: null, isStrokeOnly: true, defaultHeightPx: 16, defaultStrokeWidth: 2, strokeDashArray: '20 10 4 10' },
  { id: 'diamond_rule', name: 'Diamond Rule', category: 'line', viewBox: '0 0 1440 24', pathData: 'M0,12 L704,12 M736,12 L1440,12', secondaryPathData: 'M720,4 L728,12 L720,20 L712,12 Z', isStrokeOnly: true, defaultHeightPx: 22, defaultStrokeWidth: 2, strokeDashArray: null },
  { id: 'center_star_line', name: 'Center Star Rule', category: 'line', viewBox: '0 0 1440 24', pathData: 'M0,12 L696,12 M744,12 L1440,12', secondaryPathData: 'M720,3 L723,9 L729,12 L723,15 L720,21 L717,15 L711,12 L717,9 Z', isStrokeOnly: true, defaultHeightPx: 22, defaultStrokeWidth: 2, strokeDashArray: null },
  { id: 'fade_beam', name: 'Tapered Fade Beam', category: 'line', viewBox: '0 0 1440 24', pathData: 'M0,12 Q720,2 1440,12 Q720,22 0,12 Z', secondaryPathData: null, isStrokeOnly: false, defaultHeightPx: 16, defaultStrokeWidth: 1, strokeDashArray: null },
  { id: 'wave', name: 'Classic Wave', category: 'wave', viewBox: '0 0 1440 64', pathData: 'M0,32 C240,72 480,0 720,32 C960,64 1200,4 1440,32 L1440,64 L0,64 Z', secondaryPathData: null, isStrokeOnly: false, defaultHeightPx: 48, defaultStrokeWidth: 1, strokeDashArray: null },
  { id: 'wave_layered', name: 'Layered Wave', category: 'wave', viewBox: '0 0 1440 64', pathData: 'M0,38 C280,68 560,12 840,38 C1120,64 1300,20 1440,36 L1440,64 L0,64 Z', secondaryPathData: 'M0,24 C220,56 500,0 780,28 C1060,56 1280,8 1440,24 L1440,64 L0,64 Z', isStrokeOnly: false, defaultHeightPx: 56, defaultStrokeWidth: 1, strokeDashArray: null },
  { id: 'wave_gentle', name: 'Gentle Wave', category: 'wave', viewBox: '0 0 1440 64', pathData: 'M0,40 Q360,14 720,40 T1440,40 L1440,64 L0,64 Z', secondaryPathData: null, isStrokeOnly: false, defaultHeightPx: 40, defaultStrokeWidth: 1, strokeDashArray: null },
  { id: 'wave_asymmetric', name: 'Asymmetric Wave', category: 'wave', viewBox: '0 0 1440 64', pathData: 'M0,48 C320,8 680,60 1040,20 C1220,0 1360,28 1440,40 L1440,64 L0,64 Z', secondaryPathData: null, isStrokeOnly: false, defaultHeightPx: 52, defaultStrokeWidth: 1, strokeDashArray: null },
  { id: 'wave_ocean', name: 'Ocean Multi Wave', category: 'wave', viewBox: '0 0 1440 64', pathData: 'M0,30 C180,58 360,4 540,30 C720,56 900,8 1080,30 C1260,52 1350,18 1440,30 L1440,64 L0,64 Z', secondaryPathData: 'M0,42 C240,18 480,62 720,40 C960,18 1200,58 1440,38 L1440,64 L0,64 Z', isStrokeOnly: false, defaultHeightPx: 56, defaultStrokeWidth: 1, strokeDashArray: null },
  { id: 'slant', name: 'Diagonal Slant', category: 'geometric', viewBox: '0 0 1440 64', pathData: 'M0,64 L1440,0 L1440,64 Z', secondaryPathData: null, isStrokeOnly: false, defaultHeightPx: 44, defaultStrokeWidth: 1, strokeDashArray: null },
  { id: 'slant_reverse', name: 'Reverse Slant', category: 'geometric', viewBox: '0 0 1440 64', pathData: 'M0,0 L1440,64 L0,64 Z', secondaryPathData: null, isStrokeOnly: false, defaultHeightPx: 44, defaultStrokeWidth: 1, strokeDashArray: null },
  { id: 'triangle_peak', name: 'Triangle Peak', category: 'geometric', viewBox: '0 0 1440 64', pathData: 'M0,64 L720,6 L1440,64 Z', secondaryPathData: null, isStrokeOnly: false, defaultHeightPx: 44, defaultStrokeWidth: 1, strokeDashArray: null },
  { id: 'chevron_cut', name: 'Chevron Cut', category: 'geometric', viewBox: '0 0 1440 64', pathData: 'M0,0 L720,58 L1440,0 L1440,64 L0,64 Z', secondaryPathData: null, isStrokeOnly: false, defaultHeightPx: 44, defaultStrokeWidth: 1, strokeDashArray: null },
  { id: 'sawtooth', name: 'Sawtooth Edge', category: 'geometric', viewBox: '0 0 1440 64', pathData: 'M0,64 L60,16 L120,64 L180,16 L240,64 L300,16 L360,64 L420,16 L480,64 L540,16 L600,64 L660,16 L720,64 L780,16 L840,64 L900,16 L960,64 L1020,16 L1080,64 L1140,16 L1200,64 L1260,16 L1320,64 L1380,16 L1440,64 Z', secondaryPathData: null, isStrokeOnly: false, defaultHeightPx: 32, defaultStrokeWidth: 1, strokeDashArray: null },
  { id: 'stepped_stairs', name: 'Stepped Cut', category: 'geometric', viewBox: '0 0 1440 64', pathData: 'M0,64 L0,48 L360,48 L360,32 L720,32 L720,16 L1080,16 L1080,0 L1440,0 L1440,64 Z', secondaryPathData: null, isStrokeOnly: false, defaultHeightPx: 40, defaultStrokeWidth: 1, strokeDashArray: null },
  { id: 'book_fold', name: 'Open Book Fold', category: 'geometric', viewBox: '0 0 1440 64', pathData: 'M0,64 L0,0 Q360,64 720,16 Q1080,64 1440,0 L1440,64 Z', secondaryPathData: null, isStrokeOnly: false, defaultHeightPx: 48, defaultStrokeWidth: 1, strokeDashArray: null },
  { id: 'curve', name: 'Smooth Curve', category: 'curve', viewBox: '0 0 1440 64', pathData: 'M0,0 Q720,68 1440,0 L1440,64 L0,64 Z', secondaryPathData: null, isStrokeOnly: false, defaultHeightPx: 44, defaultStrokeWidth: 1, strokeDashArray: null },
  { id: 'curve_concave', name: 'Concave Arch', category: 'curve', viewBox: '0 0 1440 64', pathData: 'M0,64 Q720,-20 1440,64 Z', secondaryPathData: null, isStrokeOnly: false, defaultHeightPx: 44, defaultStrokeWidth: 1, strokeDashArray: null },
  { id: 'swoosh_asymmetric', name: 'Asymmetric Swoosh', category: 'curve', viewBox: '0 0 1440 64', pathData: 'M0,56 C480,-12 960,68 1440,8 L1440,64 L0,64 Z', secondaryPathData: null, isStrokeOnly: false, defaultHeightPx: 48, defaultStrokeWidth: 1, strokeDashArray: null },
  { id: 'dots_triad', name: 'Dots Triad', category: 'ornament', viewBox: '0 0 1440 24', pathData: 'M0,12 L680,12 M760,12 L1440,12', secondaryPathData: 'M702,12 A3,3 0 1,0 708,12 A3,3 0 1,0 702,12 M717,12 A4,4 0 1,0 725,12 A4,4 0 1,0 717,12 M734,12 A3,3 0 1,0 740,12 A3,3 0 1,0 734,12', isStrokeOnly: true, defaultHeightPx: 22, defaultStrokeWidth: 2, strokeDashArray: null },
  { id: 'minimal_bracket', name: 'Minimal Bracket', category: 'ornament', viewBox: '0 0 1440 24', pathData: 'M0,16 L0,8 L1440,8 L1440,16', secondaryPathData: null, isStrokeOnly: true, defaultHeightPx: 20, defaultStrokeWidth: 2, strokeDashArray: null },
  { id: 'sparkle_rule', name: 'Sparkle Divider', category: 'ornament', viewBox: '0 0 1440 24', pathData: 'M0,12 L660,12 M780,12 L1440,12', secondaryPathData: 'M690,12 L720,4 L750,12 L720,20 Z', isStrokeOnly: true, defaultHeightPx: 24, defaultStrokeWidth: 2, strokeDashArray: null },
];

export function findDividerById(
  id?: string | null,
  catalog?: DividerCatalogItem[],
): DividerCatalogItem | null {
  if (!id || id === 'none') return null;
  const source = catalog && catalog.length > 0 ? catalog : FALLBACK_DIVIDERS;
  return source.find((item) => item.id === id) ?? FALLBACK_DIVIDERS.find((item) => item.id === id) ?? null;
}

export interface DynamicDividerSvgProps {
  dividerId?: string | null;
  color?: string | null;
  heightPx?: number | null;
  strokeWidth?: number | null;
  position?: 'top' | 'bottom' | 'inline';
  className?: string;
  style?: CSSProperties;
  catalog?: DividerCatalogItem[];
}

export function DynamicDividerSvg({
  dividerId,
  color,
  heightPx,
  strokeWidth,
  position = 'inline',
  className,
  style,
  catalog,
}: DynamicDividerSvgProps): JSX.Element | null {
  const item = findDividerById(dividerId, catalog);
  if (!item) return null;

  const resolvedColor = color?.trim() || 'currentColor';
  const resolvedHeight =
    typeof heightPx === 'number' && Number.isFinite(heightPx) && heightPx > 0
      ? Math.min(120, Math.max(4, Math.round(heightPx)))
      : item.defaultHeightPx;
  const resolvedStroke =
    typeof strokeWidth === 'number' && Number.isFinite(strokeWidth) && strokeWidth > 0
      ? Math.min(8, Math.max(1, strokeWidth))
      : item.defaultStrokeWidth;

  const svgStyle: CSSProperties = {
    height: `${resolvedHeight}px`,
    color: resolvedColor,
    ...style,
  };

  return (
    <svg
      className={cn(
        'sf-divider-svg',
        position === 'top' && 'sf-divider-svg--top',
        position === 'bottom' && 'sf-divider-svg--bottom',
        position === 'inline' && 'sf-divider-svg--inline',
        className,
      )}
      viewBox={item.viewBox}
      preserveAspectRatio={item.isStrokeOnly ? 'xMidYMid meet' : 'none'}
      style={svgStyle}
      aria-hidden="true"
    >
      {item.secondaryPathData ? (
        <path
          d={item.secondaryPathData}
          fill={item.isStrokeOnly ? (item.category === 'ornament' || item.id.includes('diamond') || item.id.includes('star') ? resolvedColor : 'none') : resolvedColor}
          fillOpacity={item.isStrokeOnly ? 0.9 : 0.45}
          stroke={item.isStrokeOnly ? resolvedColor : 'none'}
          strokeWidth={item.isStrokeOnly ? resolvedStroke : undefined}
          strokeDasharray={item.isStrokeOnly && item.strokeDashArray ? item.strokeDashArray : undefined}
          strokeLinecap={item.isStrokeOnly ? 'round' : undefined}
          vectorEffect={item.isStrokeOnly ? 'non-scaling-stroke' : undefined}
        />
      ) : null}
      <path
        d={item.pathData}
        fill={item.isStrokeOnly ? 'none' : resolvedColor}
        stroke={item.isStrokeOnly ? resolvedColor : 'none'}
        strokeWidth={item.isStrokeOnly ? resolvedStroke : undefined}
        strokeDasharray={item.isStrokeOnly && item.strokeDashArray ? item.strokeDashArray : undefined}
        strokeLinecap={item.isStrokeOnly ? 'round' : undefined}
        vectorEffect={item.isStrokeOnly ? 'non-scaling-stroke' : undefined}
      />
    </svg>
  );
}
