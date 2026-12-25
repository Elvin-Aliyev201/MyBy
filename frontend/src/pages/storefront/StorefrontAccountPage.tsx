import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ExternalLink,
  LogOut,
  Package,
  ShoppingBag,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { customersApi } from '@/api/customersApi';
import { ordersApi } from '@/api/ordersApi';
import { storefrontApi } from '@/api/storefrontApi';
import { useCartUiStore } from '@/stores/cartUiStore';
import { useCustomerAuthStore } from '@/stores/customerAuthStore';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { useStorefrontBranding } from '@/hooks/useStorefrontTheme';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { StorefrontSupportWidget } from '@/components/storefront/StorefrontSupportWidget';
import { StorefrontBrandMark } from '@/components/storefront/StorefrontNavItems';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  extractProblemMessage,
  formatCurrency,
  formatDateTime,
  orderStatusLabel,
} from '@/lib/format';
import {
  themeConfigToTokens,
  themeDataAttributes,
  themeToCssVars,
} from '@/lib/themeVars';

type AuthTab = 'login' | 'register';

export function StorefrontAccountPage() {
  const { slug } = useParams<{ slug: string }>();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const openDrawer = useCartUiStore((s) => s.openDrawer);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const session = useCustomerAuthStore((s) => (slug ? s.bySlug[slug] : undefined));
  const setSession = useCustomerAuthStore((s) => s.setSession);
  const clearSession = useCustomerAuthStore((s) => s.clearSession);

  const [tab, setTab] = useState<AuthTab>('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regAddress, setRegAddress] = useState('');

  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileAddress, setProfileAddress] = useState('');

  const copy = {
    pageTitle: tr(locale, 'Müştəri Kabineti', 'Customer Account', 'Личный кабинет'),
    pageSubtitle: tr(
      locale,
      'Sifarişlərinizə baxın və çatdırılma məlumatlarınızı yeniləyin.',
      'Manage your profile details and inspect past orders.',
      'Управляйте данными профиля и просматривайте историю заказов.',
    ),
    signInTab: tr(locale, 'Daxil Ol', 'Sign In', 'Вход'),
    registerTab: tr(locale, 'Qeydiyyat', 'Register', 'Регистрация'),
    email: tr(locale, 'E-poçt', 'Email', 'Эл. почта'),
    password: tr(locale, 'Şifrə', 'Password', 'Пароль'),
    fullName: tr(locale, 'Ad və Soyad', 'Full Name', 'Имя и фамилия'),
    phone: tr(locale, 'Telefon Nömrəsi', 'Phone Number', 'Номер телефона'),
    address: tr(locale, 'Çatdırılma Ünvanı', 'Default Delivery Address', 'Адрес доставки'),
    signInBtn: tr(locale, 'Hesaba Daxil Ol', 'Sign In', 'Войти'),
    registerBtn: tr(locale, 'Qeydiyyatı Tamamla', 'Create Account', 'Создать аккаунт'),
    signOut: tr(locale, 'Çıxış', 'Sign Out', 'Выйти'),
    profileTitle: tr(locale, 'Profil Məlumatları', 'Profile Details', 'Данные профиля'),
    saveProfile: tr(locale, 'Məlumatları Yenilə', 'Save Profile', 'Сохранить'),
    ordersTitle: tr(locale, 'Sifariş Tarixçəsi', 'Order History', 'История заказов'),
    ordersEmptyTitle: tr(locale, 'Hələ sifarişiniz yoxdur', 'No orders yet', 'Заказов пока нет'),
    ordersEmptyDesc: tr(
      locale,
      'Mağazadan verdiyiniz sifarişlər burada görünəcək.',
      'Orders placed with this storefront will appear here.',
      'Заказы, оформленные в этом магазине, появятся здесь.',
    ),
    colOrderNo: tr(locale, 'Sifariş №', 'Order #', 'Заказ №'),
    colDate: tr(locale, 'Tarix', 'Date', 'Дата'),
    colTotal: tr(locale, 'Məbləğ', 'Total', 'Сумма'),
    colStatus: tr(locale, 'Status', 'Status', 'Статус'),
    viewOrder: tr(locale, 'Detallara bax', 'View', 'Подробнее'),
    signedInToast: tr(locale, 'Hesaba daxil oldunuz', 'Signed in', 'Вы вошли в аккаунт'),
    registeredToast: tr(
      locale,
      'Qeydiyyat uğurla tamamlandı',
      'Account created',
      'Аккаунт успешно создан',
    ),
    profileSavedToast: tr(
      locale,
      'Profil məlumatları yeniləndi',
      'Profile updated',
      'Профиль обновлён',
    ),
    signedOutToast: tr(locale, 'Hesabdan çıxış edildi', 'Signed out', 'Вы вышли из аккаунта'),
    sessionExpiredNotice: tr(
      locale,
      'Sessiya etibarsızdır və ya vaxtı bitib. Yenidən daxil olun.',
      'Your session expired or is invalid. Please sign in again.',
      'Сессия недействительна или истекла. Пожалуйста, войдите снова.',
    ),
    requiredFieldsErr: tr(
      locale,
      'Zəhmət olmasa bütün tələb olunan sahələri doldurun',
      'Please fill in all required fields',
      'Пожалуйста, заполните все обязательные поля',
    ),
    disabledTitle: tr(
      locale,
      'Müştəri Hesabları Söndürülüb',
      'Customer Accounts Disabled',
      'Личный кабинет отключён',
    ),
    disabledDesc: tr(
      locale,
      'Bu mağaza hazırda müştəri kabineti modulunu aktiv etməyib.',
      'This storefront currently has the customer accounts module turned off.',
      'На этой витрине модуль личного кабинета сейчас отключён.',
    ),
  };

  const configQuery = useQuery({
    queryKey: ['storefront', 'config', slug],
    queryFn: () => storefrontApi.getConfig(slug!),
    enabled: Boolean(slug),
    retry: false,
  });

  const modules = configQuery.data?.config.modules;
  const cartEnabled = Boolean(modules?.cart);
  const customersEnabled = modules ? Boolean(modules.customers) : true;
  const supportEnabled = Boolean(modules?.support);

  const cartQuery = useQuery({
    queryKey: ['cart', slug],
    queryFn: () => ordersApi.getCart(slug!),
    enabled: Boolean(slug && cartEnabled),
    retry: false,
  });

  const meQuery = useQuery({
    queryKey: ['storefront', 'customer-me', slug, session?.sessionToken],
    queryFn: () => customersApi.getCustomerMe(slug!, session!.sessionToken),
    enabled: Boolean(slug && session?.sessionToken && modules?.customers),
    retry: false,
  });

  useEffect(() => {
    if (meQuery.data) {
      setProfileName(meQuery.data.fullName);
      setProfilePhone(meQuery.data.phone);
      setProfileAddress(meQuery.data.defaultAddress ?? '');
    } else if (session) {
      setProfileName(session.fullName);
      setProfilePhone(session.phone);
      setProfileAddress(session.defaultAddress ?? '');
    }
  }, [meQuery.data, session]);

  const loginMutation = useMutation({
    mutationFn: () =>
      customersApi.loginCustomer(slug!, {
        email: loginEmail.trim(),
        password: loginPassword,
      }),
    onSuccess: (auth) => {
      setSession(slug!, {
        sessionToken: auth.sessionToken,
        customerId: auth.customerId,
        fullName: auth.fullName,
        email: auth.email,
        phone: auth.phone,
        defaultAddress: auth.defaultAddress,
      });
      toast.success(copy.signedInToast);
      queryClient.invalidateQueries({ queryKey: ['storefront', 'customer-me', slug] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const registerMutation = useMutation({
    mutationFn: () =>
      customersApi.registerCustomer(slug!, {
        fullName: regFullName.trim(),
        email: regEmail.trim(),
        phone: regPhone.trim(),
        password: regPassword,
        defaultAddress: regAddress.trim() || null,
      }),
    onSuccess: (auth) => {
      setSession(slug!, {
        sessionToken: auth.sessionToken,
        customerId: auth.customerId,
        fullName: auth.fullName,
        email: auth.email,
        phone: auth.phone,
        defaultAddress: auth.defaultAddress,
      });
      toast.success(copy.registeredToast);
      queryClient.invalidateQueries({ queryKey: ['storefront', 'customer-me', slug] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const updateProfileMutation = useMutation({
    mutationFn: () =>
      customersApi.updateCustomerMe(slug!, session!.sessionToken, {
        fullName: profileName.trim(),
        phone: profilePhone.trim(),
        defaultAddress: profileAddress.trim() || null,
      }),
    onSuccess: (updated) => {
      if (slug && session) {
        setSession(slug, {
          ...session,
          fullName: updated.fullName,
          phone: updated.phone,
          defaultAddress: updated.defaultAddress,
        });
      }
      queryClient.setQueryData(
        ['storefront', 'customer-me', slug, session?.sessionToken],
        updated,
      );
      toast.success(copy.profileSavedToast);
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const cartCount = (cartQuery.data?.items ?? []).reduce((s, i) => s + i.quantity, 0);
  const orders = meQuery.data?.orders ?? [];

  function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword) {
      toast.error(copy.requiredFieldsErr);
      return;
    }
    loginMutation.mutate();
  }

  function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!regFullName.trim() || !regEmail.trim() || !regPhone.trim() || !regPassword) {
      toast.error(copy.requiredFieldsErr);
      return;
    }
    registerMutation.mutate();
  }

  function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!profileName.trim() || !profilePhone.trim()) {
      toast.error(copy.requiredFieldsErr);
      return;
    }
    updateProfileMutation.mutate();
  }

  const themeTokens = themeConfigToTokens(configQuery.data?.config.theme);
  const sfStyle = themeToCssVars(themeTokens);
  const sfAttrs = themeDataAttributes(themeTokens);
  const storeDisplayName = configQuery.data?.storeName ?? slug ?? 'Store';

  useStorefrontBranding(
    configQuery.data?.storeName,
    configQuery.data?.faviconUrl,
    configQuery.data?.logoUrl,
  );

  return (
    <div className="sf sf--live min-h-screen flex flex-col" style={sfStyle} {...sfAttrs}>
      <header className="sf-header">
        <div className="sf-header__bar justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <Link to={`/s/${slug}`} className="sf-brand">
              <StorefrontBrandMark
                name={storeDisplayName}
                logoUrl={configQuery.data?.logoUrl}
              />
              <span className="sf-brand__name">{storeDisplayName}</span>
            </Link>
            <Link
              to={`/s/${slug}`}
              className="sf-btn sf-btn--outline h-9 px-3 text-[13px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">{t.storefront.backToCatalog}</span>
            </Link>
          </div>

          <div className="sf-header__actions">
            <LanguageSwitcher />
            {cartEnabled ? (
              <button
                type="button"
                onClick={openDrawer}
                className="sf-btn sf-btn--primary sf-cart-btn"
              >
                <ShoppingBag aria-hidden="true" />
                <span className="sf-cart-btn__count tabular-nums">{cartCount}</span>
              </button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="sf-page flex-1 w-full max-w-5xl">
        {!configQuery.isLoading && !customersEnabled ? (
          <div className="sf-empty bg-[var(--sf-surface)]">
            <User aria-hidden="true" />
            <h3>{copy.disabledTitle}</h3>
            <p className="max-w-md text-[14px]">{copy.disabledDesc}</p>
            <Link to={`/s/${slug}`} className="sf-btn sf-btn--primary">
              {t.storefront.backToCatalog}
            </Link>
          </div>
        ) : !session ? (
          <div className="max-w-md w-full mx-auto my-6 sf-card p-6 flex flex-col gap-5 border border-[var(--sf-border)]">
            <div className="flex flex-col gap-1">
              <h1 className="text-[24px] font-bold tracking-[-0.02em]">
                {copy.pageTitle}
              </h1>
              <p className="text-[13px] text-[var(--sf-text-muted)]">
                {copy.pageSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 rounded-[var(--sf-radius-control)] bg-[var(--sf-surface-muted)] border border-[var(--sf-border)]">
              <button
                type="button"
                onClick={() => setTab('login')}
                className={`py-2 rounded-[calc(var(--sf-radius-control)-2px)] text-[13px] font-semibold transition-colors ${
                  tab === 'login'
                    ? 'bg-[var(--sf-surface)] text-[var(--sf-text)] border border-[var(--sf-border)] shadow-xs'
                    : 'text-[var(--sf-text-muted)] hover:text-[var(--sf-text)]'
                }`}
              >
                {copy.signInTab}
              </button>
              <button
                type="button"
                onClick={() => setTab('register')}
                className={`py-2 rounded-[calc(var(--sf-radius-control)-2px)] text-[13px] font-semibold transition-colors ${
                  tab === 'register'
                    ? 'bg-[var(--sf-surface)] text-[var(--sf-text)] border border-[var(--sf-border)] shadow-xs'
                    : 'text-[var(--sf-text-muted)] hover:text-[var(--sf-text)]'
                }`}
              >
                {copy.registerTab}
              </button>
            </div>

            {tab === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="flex flex-col gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-semibold text-[var(--sf-text)]">
                    {copy.email}
                  </span>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="leyla@example.com"
                    className="w-full h-[42px] px-3.5 rounded-[var(--sf-radius-control)] border border-[var(--sf-border)] bg-[var(--sf-surface)] text-[14px] text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)]"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-semibold text-[var(--sf-text)]">
                    {copy.password}
                  </span>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full h-[42px] px-3.5 rounded-[var(--sf-radius-control)] border border-[var(--sf-border)] bg-[var(--sf-surface)] text-[14px] text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)]"
                  />
                </label>

                <button
                  type="submit"
                  disabled={loginMutation.isPending}
                  className="sf-btn sf-btn--primary sf-btn--block"
                >
                  {loginMutation.isPending ? t.common.loading : copy.signInBtn}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="flex flex-col gap-3.5">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-semibold text-[var(--sf-text)]">
                    {copy.fullName}
                  </span>
                  <input
                    type="text"
                    required
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    placeholder={tr(locale, 'Leyla Əliyeva', 'Jane Doe', 'Анна Смирнова')}
                    className="w-full h-[42px] px-3.5 rounded-[var(--sf-radius-control)] border border-[var(--sf-border)] bg-[var(--sf-surface)] text-[14px] text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)]"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-semibold text-[var(--sf-text)]">
                      {copy.email}
                    </span>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="leyla@example.com"
                      className="w-full h-[42px] px-3.5 rounded-[var(--sf-radius-control)] border border-[var(--sf-border)] bg-[var(--sf-surface)] text-[14px] text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)]"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-semibold text-[var(--sf-text)]">
                      {copy.phone}
                    </span>
                    <input
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="+994 55 892 32 81"
                      className="w-full h-[42px] px-3.5 rounded-[var(--sf-radius-control)] border border-[var(--sf-border)] bg-[var(--sf-surface)] font-mono text-[13px] text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)]"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-semibold text-[var(--sf-text)]">
                    {copy.password}
                  </span>
                  <input
                    type="password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full h-[42px] px-3.5 rounded-[var(--sf-radius-control)] border border-[var(--sf-border)] bg-[var(--sf-surface)] text-[14px] text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)]"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-semibold text-[var(--sf-text)]">
                    {copy.address} ({t.common.optional})
                  </span>
                  <input
                    type="text"
                    value={regAddress}
                    onChange={(e) => setRegAddress(e.target.value)}
                    placeholder={tr(locale, '28 May küç., Bakı', '28 May St, Baku', 'ул. 28 Мая, Баку')}
                    className="w-full h-[42px] px-3.5 rounded-[var(--sf-radius-control)] border border-[var(--sf-border)] bg-[var(--sf-surface)] text-[14px] text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)]"
                  />
                </label>

                <button
                  type="submit"
                  disabled={registerMutation.isPending}
                  className="sf-btn sf-btn--primary sf-btn--block mt-1"
                >
                  {registerMutation.isPending ? t.common.loading : copy.registerBtn}
                </button>
              </form>
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    background: 'var(--sf-primary)',
                    color: 'var(--sf-on-primary)',
                  }}
                >
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-[24px] font-bold tracking-[-0.02em]">
                    {meQuery.data?.fullName ?? session.fullName}
                  </h1>
                  <p className="font-mono text-[12px] text-[var(--sf-text-muted)]">
                    {meQuery.data?.email ?? session.email}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={async () => {
                  if (slug && session?.sessionToken) {
                    await customersApi
                      .logoutCustomer(slug, session.sessionToken)
                      .catch(() => {});
                  }
                  if (slug) {
                    queryClient.removeQueries({
                      queryKey: ['storefront', 'customer-me', slug],
                    });
                    clearSession(slug);
                  }
                  toast.success(copy.signedOutToast);
                }}
                className="sf-btn sf-btn--outline"
              >
                <LogOut className="w-4 h-4 text-[var(--sf-text-muted)]" />
                <span>{copy.signOut}</span>
              </button>
            </div>

            {meQuery.isError ? (
              <div
                className="p-4 rounded-[var(--sf-radius-card)] border flex flex-wrap items-center justify-between gap-3"
                style={{
                  background: 'var(--red-50)',
                  borderColor: 'var(--red-line)',
                  color: 'var(--red-700)',
                }}
              >
                <p className="text-[13px] font-medium">{copy.sessionExpiredNotice}</p>
                <button
                  type="button"
                  onClick={() => {
                    if (slug) {
                      queryClient.removeQueries({
                        queryKey: ['storefront', 'customer-me', slug],
                      });
                      clearSession(slug);
                    }
                  }}
                  className="sf-btn sf-btn--primary h-9 px-3 text-[12px]"
                >
                  {copy.signInTab}
                </button>
              </div>
            ) : null}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleProfileSubmit}
                className="lg:col-span-5 sf-card p-5 flex flex-col gap-4 border border-[var(--sf-border)]"
              >
                <h2 className="text-[16px] font-semibold pb-2.5 border-b border-[var(--sf-border)]">
                  {copy.profileTitle}
                </h2>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-semibold text-[var(--sf-text)]">
                    {copy.email}
                  </span>
                  <input
                    type="email"
                    readOnly
                    value={meQuery.data?.email ?? session.email}
                    className="w-full h-[40px] px-3 rounded-[var(--sf-radius-control)] border border-[var(--sf-border)] bg-[var(--sf-surface-muted)] font-mono text-[12px] text-[var(--sf-text-muted)]"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-semibold text-[var(--sf-text)]">
                    {copy.fullName}
                  </span>
                  <input
                    type="text"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full h-[40px] px-3 rounded-[var(--sf-radius-control)] border border-[var(--sf-border)] bg-[var(--sf-surface)] text-[13px] text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)]"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-semibold text-[var(--sf-text)]">
                    {copy.phone}
                  </span>
                  <input
                    type="tel"
                    required
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    className="w-full h-[40px] px-3 rounded-[var(--sf-radius-control)] border border-[var(--sf-border)] bg-[var(--sf-surface)] font-mono text-[13px] text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)]"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-semibold text-[var(--sf-text)]">
                    {copy.address}
                  </span>
                  <textarea
                    rows={2}
                    value={profileAddress}
                    onChange={(e) => setProfileAddress(e.target.value)}
                    className="w-full px-3 py-2 rounded-[var(--sf-radius-control)] border border-[var(--sf-border)] bg-[var(--sf-surface)] text-[13px] text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)]"
                  />
                </label>

                <button
                  type="submit"
                  disabled={updateProfileMutation.isPending}
                  className="sf-btn sf-btn--primary sf-btn--block"
                >
                  {updateProfileMutation.isPending ? t.common.saving : copy.saveProfile}
                </button>
              </form>

              <section className="lg:col-span-7 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[16px] font-semibold">
                    {copy.ordersTitle} ({orders.length})
                  </h2>
                </div>

                {meQuery.isLoading ? (
                  <div className="h-48 sf-card border border-[var(--sf-border)] animate-pulse" />
                ) : orders.length === 0 ? (
                  <div className="sf-empty bg-[var(--sf-surface)]">
                    <Package aria-hidden="true" />
                    <h3>{copy.ordersEmptyTitle}</h3>
                    <p className="max-w-md text-[14px]">{copy.ordersEmptyDesc}</p>
                  </div>
                ) : (
                  <div className="sf-card border border-[var(--sf-border)] overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-[var(--sf-surface-muted)] border-b border-[var(--sf-border)]">
                        <tr>
                          <th className="px-4 py-3 text-[12px] font-semibold text-[var(--sf-text-muted)]">
                            {copy.colOrderNo}
                          </th>
                          <th className="px-4 py-3 text-[12px] font-semibold text-[var(--sf-text-muted)]">
                            {copy.colDate}
                          </th>
                          <th className="px-4 py-3 text-[12px] font-semibold text-[var(--sf-text-muted)]">
                            {copy.colTotal}
                          </th>
                          <th className="px-4 py-3 text-[12px] font-semibold text-[var(--sf-text-muted)]">
                            {copy.colStatus}
                          </th>
                          <th className="px-4 py-3 text-[12px] font-semibold text-[var(--sf-text-muted)] text-right">
                            {t.common.actions}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((o) => (
                          <tr
                            key={o.id}
                            className="border-b border-[var(--sf-border)] last:border-b-0 hover:bg-[var(--sf-surface-muted)] transition-colors"
                          >
                            <td className="px-4 py-3 font-mono text-[12px] font-semibold text-[var(--sf-text)]">
                              {o.orderNumber}
                            </td>
                            <td className="px-4 py-3 font-mono text-[11px] text-[var(--sf-text-muted)] tabular-nums whitespace-nowrap">
                              {formatDateTime(o.createdAtUtc)}
                            </td>
                            <td className="px-4 py-3 font-mono text-[12px] font-medium text-[var(--sf-text)] tabular-nums whitespace-nowrap">
                              {formatCurrency(o.totalAmount, o.currency)}
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge
                                kind="order"
                                value={o.status}
                                label={orderStatusLabel(o.status)}
                              />
                            </td>
                            <td className="px-4 py-3 text-right">
                              <Link
                                to={`/s/${slug}/orders/${encodeURIComponent(o.orderNumber)}?phone=${encodeURIComponent(o.customerPhone)}`}
                                className="sf-btn sf-btn--outline h-8 px-2.5 text-[11px]"
                              >
                                <span>{copy.viewOrder}</span>
                                <ExternalLink className="w-3 h-3" />
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </main>

      <footer className="sf-footer w-full">
        <span>{storeDisplayName}</span>
        <span>{copy.pageTitle}</span>
      </footer>

      {slug && cartEnabled ? <CartDrawer slug={slug} storeName={configQuery.data?.storeName} /> : null}
      {supportEnabled ? (
        <StorefrontSupportWidget support={configQuery.data?.config.support} />
      ) : null}
    </div>
  );
}
