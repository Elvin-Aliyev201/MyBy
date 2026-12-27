import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  ArrowLeft,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  Store,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { authApi } from '@/api/authApi';
import { useAuthStore } from '@/stores/authStore';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { HpsLogo } from '@/components/brand/HpsLogo';

export function SuperAdminLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { locale, setLocale } = useTranslation();
  const { user, refreshToken, clearSession } = useAuthStore();

  const navItems = [
    {
      to: '/superadmin',
      end: true,
      icon: LayoutDashboard,
      label: tr(locale, 'Platforma İcmalı', 'Overview', 'Обзор платформы'),
    },
    {
      to: '/superadmin/tenants',
      end: false,
      icon: Store,
      label: tr(locale, 'Mağazalar', 'Stores', 'Магазины'),
    },
    {
      to: '/superadmin/users',
      end: false,
      icon: Users,
      label: tr(locale, 'İstifadəçilər', 'Users', 'Пользователи'),
    },
    {
      to: '/superadmin/payments',
      end: false,
      icon: CreditCard,
      label: tr(locale, 'Ödənişlər və Kartlar', 'Payments & Cards', 'Платежи и карты'),
    },
    {
      to: '/superadmin/ai',
      end: false,
      icon: Sparkles,
      label: tr(locale, 'Memar AI Nəzarəti', 'AI Governance', 'Управление AI'),
    },
    {
      to: '/superadmin/system',
      end: false,
      icon: Activity,
      label: tr(locale, 'Sistem Sağlamlığı', 'System Health', 'Состояние системы'),
    },
    {
      to: '/superadmin/audit-logs',
      end: false,
      icon: FileText,
      label: tr(locale, 'Audit Jurnalı', 'Audit Logs', 'Журнал аудита'),
    },
  ];

  async function handleLogout() {
    try {
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch {
      toast.error(tr(locale, 'Çıxış zamanı xəta baş verdi.', 'Logout failed.', 'Ошибка выхода.'));
    } finally {
      clearSession();
      queryClient.clear();
      navigate('/login');
    }
  }

  return (
    <div className="sa-shell">
      <div
        className={`sa-overlay ${drawerOpen ? 'is-open' : ''}`}
        onClick={() => setDrawerOpen(false)}
      />

      <aside className={`sa-sidebar ${drawerOpen ? 'is-open' : ''}`}>
        <div className="sa-brand">
          <HpsLogo size={28} />
          <span className="sa-brand__badge">SuperAdmin</span>
          <button
            type="button"
            className="sa-mobile-toggle"
            style={{ marginLeft: 'auto', width: 30, height: 30 }}
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="sa-nav" aria-label="SuperAdmin navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) => `sa-nav__link ${isActive ? 'is-active' : ''}`}
              >
                <Icon size={17} aria-hidden />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sa-sidebar__foot">
          <Link to="/admin/stores" className="sa-nav__link">
            <ArrowLeft size={16} aria-hidden />
            <span>{tr(locale, 'Mağaza Panelinə Qayıt', 'Back to Stores', 'К магазинам')}</span>
          </Link>
          <button type="button" className="sa-nav__link" onClick={handleLogout}>
            <LogOut size={16} aria-hidden />
            <span>{tr(locale, 'Çıxış', 'Sign out', 'Выйти')}</span>
          </button>
        </div>
      </aside>

      <div className="sa-main">
        <header className="sa-topbar">
          <div className="sa-topbar__left">
            <button
              type="button"
              className="sa-mobile-toggle"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <span className="sa-topbar__title">
              {tr(locale, 'HPS Platforma İdarəetməsi', 'HPS Platform Control', 'Управление платформой HPS')}
            </span>
          </div>
          <div className="sa-topbar__right">
            <select
              className="sa-select"
              value={locale}
              onChange={(e) => setLocale(e.target.value as 'az' | 'en' | 'ru')}
              aria-label="Language"
            >
              <option value="az">AZ</option>
              <option value="en">EN</option>
              <option value="ru">RU</option>
            </select>
            <span style={{ fontSize: 13, color: '#475569', whiteSpace: 'nowrap' }}>
              {user?.email}
            </span>
          </div>
        </header>

        <main className="sa-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
