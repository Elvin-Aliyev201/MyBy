import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface MenuItem {
  id: string;
  label: ReactNode;
  icon?: ReactNode;
  selected?: boolean;
  onSelect: () => void;
}

interface MenuProps {
  trigger: (props: { open: boolean; toggle: () => void; id: string; menuId: string }) => ReactNode;
  items: MenuItem[];
  align?: 'start' | 'end';
  heading?: ReactNode;
  className?: string;
}

export function Menu({ trigger, items, align = 'end', heading, className }: MenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const menuId = `${id}-menu`;

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    rootRef.current?.querySelector<HTMLElement>('[role="menuitem"], [role="menuitemradio"]')?.focus();
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const onMenuKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const nodes = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role^="menuitem"]'));
    const index = nodes.indexOf(document.activeElement as HTMLElement);
    const next = event.key === 'ArrowDown' ? (index + 1) % nodes.length : (index - 1 + nodes.length) % nodes.length;
    nodes[next]?.focus();
  };

  return (
    <div ref={rootRef} className={cn('menu', className)}>
      {trigger({ open, toggle: () => setOpen((v) => !v), id, menuId })}
      {open && (
        <div id={menuId} role="menu" className={cn('menu__list', `menu__list--${align}`, 'glass', 'glass--strong')} onKeyDown={onMenuKey}>
          {heading && <div className="menu__heading">{heading}</div>}
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role={item.selected === undefined ? 'menuitem' : 'menuitemradio'}
              aria-checked={item.selected}
              className={cn('menu__item', item.selected && 'is-selected')}
              onClick={() => {
                item.onSelect();
                setOpen(false);
              }}
            >
              {item.icon && <span className="menu__icon" aria-hidden>{item.icon}</span>}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
