import type { CSSProperties, JSX } from 'react';

const ICON_ID_PATTERN = /^[a-z0-9-]+:[a-z0-9-]+$/;

export interface ExternalIconProps {
  iconId: string | null | undefined;
  size?: number;
  className?: string;
  style?: CSSProperties;
  label?: string;
}

export function ExternalIcon({
  iconId,
  size = 18,
  className,
  style,
  label,
}: ExternalIconProps): JSX.Element | null {
  const trimmed = iconId?.trim();
  if (!trimmed || !ICON_ID_PATTERN.test(trimmed)) {
    return null;
  }

  const [prefix, name] = trimmed.split(':');
  const maskUrl = `url(https://api.iconify.design/${prefix}/${name}.svg)`;

  return (
    <span
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={!label}
      style={{
        display: 'inline-block',
        width: size,
        height: size,
        flexShrink: 0,
        backgroundColor: 'currentColor',
        maskImage: maskUrl,
        WebkitMaskImage: maskUrl,
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
        maskPosition: 'center',
        WebkitMaskPosition: 'center',
        maskSize: 'contain',
        WebkitMaskSize: 'contain',
        ...style,
      }}
    />
  );
}
