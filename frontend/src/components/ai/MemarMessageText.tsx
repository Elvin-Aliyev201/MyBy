import { Fragment, useState, type JSX } from 'react';
import { Check, Copy } from 'lucide-react';
import { cn } from '@/lib/cn';

function renderInline(text: string): JSX.Element[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return (
        <strong key={i} className="font-semibold">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return (
        <code
          key={i}
          className="px-1 py-0.5 rounded font-mono text-[11.5px]"
          style={{ background: 'var(--surface-2)', color: 'var(--text)' }}
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={i}>{tok}</Fragment>;
  });
}

export function MemarMessageText({
  text,
  className,
}: {
  text: string;
  className?: string;
}): JSX.Element {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: JSX.Element[] = [];
  let listItems: string[] = [];
  let keyCounter = 0;

  function flushList() {
    if (listItems.length === 0) return;
    const current = listItems;
    listItems = [];
    blocks.push(
      <ul key={`ul-${keyCounter++}`} className="m-0 pl-4 flex flex-col gap-1 list-disc">
        {current.map((item, idx) => (
          <li key={idx} className="leading-snug">
            {renderInline(item)}
          </li>
        ))}
      </ul>,
    );
  }

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) {
      flushList();
      continue;
    }
    const bulletMatch = trimmed.match(/^(?:[-•*]|\d+[.)])\s+(.+)$/);
    if (bulletMatch) {
      listItems.push(bulletMatch[1]!);
    } else {
      flushList();
      blocks.push(
        <p key={`p-${keyCounter++}`} className="m-0 leading-relaxed">
          {renderInline(trimmed)}
        </p>,
      );
    }
  }
  flushList();

  return <div className={cn('flex flex-col gap-1.5', className)}>{blocks}</div>;
}

export function MemarCopyButton({
  text,
  label,
}: {
  text: string;
  label: string;
}): JSX.Element {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label={label}
      title={label}
      className="inline-flex items-center justify-center rounded p-1 transition-opacity opacity-60 hover:opacity-100"
      style={{
        border: 0,
        background: 'transparent',
        color: copied ? 'var(--green-600, #16a34a)' : 'var(--text-2)',
        cursor: 'pointer',
      }}
    >
      {copied ? <Check size={12} aria-hidden /> : <Copy size={12} aria-hidden />}
    </button>
  );
}
