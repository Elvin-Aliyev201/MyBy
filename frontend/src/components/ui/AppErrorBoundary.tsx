import { Component, type ErrorInfo, type ReactNode } from 'react';
import { tr, useTranslation } from '@/i18n/useTranslation';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
}

function ErrorFallback() {
  const { locale } = useTranslation();

  return (
    <div
      role="alert"
      style={{
        minHeight: '60vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '16px',
        padding: '32px 24px',
        textAlign: 'center',
        color: 'var(--text, #0f172a)',
      }}
    >
      <h1 style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>
        {tr(locale, 'Xəta baş verdi', 'Something went wrong', 'Что-то пошло не так')}
      </h1>
      <p style={{ fontSize: '14px', color: 'var(--text-2, #475569)', maxWidth: '420px', margin: 0 }}>
        {tr(
          locale,
          'Səhifəni yeniləyin və ya ana səhifəyə qayıdın.',
          'Please reload the page or return home.',
          'Пожалуйста, перезагрузите страницу или вернитесь на главную.',
        )}
      </p>
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{
            padding: '9px 18px',
            borderRadius: 'var(--r-control, 8px)',
            border: 'none',
            background: 'var(--accent, #0f172a)',
            color: 'var(--on-accent, #ffffff)',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          {tr(locale, 'Yenilə', 'Reload', 'Перезагрузить')}
        </button>
        <button
          type="button"
          onClick={() => window.location.assign('/')}
          style={{
            padding: '9px 18px',
            borderRadius: 'var(--r-control, 8px)',
            border: '1px solid var(--border, rgba(15, 23, 42, 0.16))',
            background: 'var(--surface, #ffffff)',
            color: 'var(--text, #0f172a)',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          {tr(locale, 'Ana səhifə', 'Home', 'Главная')}
        </button>
      </div>
    </div>
  );
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  override state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Error is intentionally captured to prevent crashing the full SPA.
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return <ErrorFallback />;
    }
    return this.props.children;
  }
}
