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
import { useStorefrontTheme } from '@/hooks/useStorefrontTheme';
import { useTranslation } from '@/i18n/useTranslation';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { StorefrontSupportWidget } from '@/components/storefront/StorefrontSupportWidget';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { EmptyState, StatusPill } from '@/components/ui/Primitives';
import {
  extractProblemMessage,
  formatCurrency,
  formatDateTime,
  orderStatusLabel,
} from '@/lib/format';
import { OrderStatus } from '@/types/api';

type AuthTab = 'login' | 'register';

export function StorefrontAccountPage() {
  const { slug } = useParams<{ slug: string }>();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const isAz = locale === 'az';
  const openDrawer = useCartUiStore((s) => s.openDrawer);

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
    pageTitle: isAz ? 'Müştəri Kabineti' : 'Customer Account',
    pageSubtitle: isAz
      ? 'Sifarişlərinizə baxın və çatdırılma məlumatlarınızı yeniləyin.'
      : 'Manage your profile details and inspect past orders.',
    signInTab: isAz ? 'Daxil Ol' : 'Sign In',
    registerTab: isAz ? 'Qeydiyyat' : 'Register',
    email: isAz ? 'E-poçt' : 'Email',
    password: isAz ? 'Şifrə' : 'Password',
    fullName: isAz ? 'Ad və Soyad' : 'Full Name',
    phone: isAz ? 'Telefon Nömrəsi' : 'Phone Number',
    address: isAz ? 'Çatdırılma Ünvanı' : 'Default Delivery Address',
    signInBtn: isAz ? 'Hesaba Daxil Ol' : 'Sign In',
    registerBtn: isAz ? 'Qeydiyyatı Tamamla' : 'Create Account',
    signOut: isAz ? 'Çıxış' : 'Sign Out',
    profileTitle: isAz ? 'Profil Məlumatları' : 'Profile Details',
    saveProfile: isAz ? 'Məlumatları Yenilə' : 'Save Profile',
    ordersTitle: isAz ? 'Sifariş Tarixçəsi' : 'Order History',
    ordersEmptyTitle: isAz ? 'Hələ sifarişiniz yoxdur' : 'No orders yet',
    ordersEmptyDesc: isAz
      ? 'Mağazadan verdiyiniz sifarişlər burada görünəcək.'
      : 'Orders placed with this storefront will appear here.',
    colOrderNo: isAz ? 'Sifariş №' : 'Order #',
    colDate: isAz ? 'Tarix' : 'Date',
    colTotal: isAz ? 'Məbləğ' : 'Total',
    colStatus: isAz ? 'Status' : 'Status',
    viewOrder: isAz ? 'Detallara bax' : 'View',
    signedInToast: isAz ? 'Hesaba daxil oldunuz' : 'Signed in',
    registeredToast: isAz ? 'Qeydiyyat uğurla tamamlandı' : 'Account created',
    profileSavedToast: isAz ? 'Profil məlumatları yeniləndi' : 'Profile updated',
    signedOutToast: isAz ? 'Hesabdan çıxış edildi' : 'Signed out',
    sessionExpiredNotice: isAz
      ? 'Sessiya etibarsızdır və ya vaxtı bitib. Yenidən daxil olun.'
      : 'Your session expired or is invalid. Please sign in again.',
    requiredFieldsErr: isAz
      ? 'Zəhmət olmasa bütün tələb olunan sahələri doldurun'
      : 'Please fill in all required fields',
    disabledTitle: isAz ? 'Müştəri Hesabları Söndürülüb' : 'Customer Accounts Disabled',
    disabledDesc: isAz
      ? 'Bu mağaza hazırda müştəri kabineti modulunu aktiv etməyib.'
      : 'This storefront currently has the customer accounts module turned off.',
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

  const themeEngine = useStorefrontTheme(configQuery.data?.config.theme);

  return (
    <div
      className="min-h-screen flex flex-col text-on-surface"
      style={themeEngine.containerStyle}
      {...themeEngine.dataAttributes}
    >
      <header className="sticky top-0 z-30 glass-bar border-b border-outline px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <Link
            to={`/s/${slug}`}
            className="font-headline text-[16px] font-bold text-on-surface tracking-tight uppercase shrink-0"
          >
            {configQuery.data?.storeName ?? slug}
          </Link>
          <Link
            to={`/s/${slug}`}
            className="inline-flex items-center gap-1.5 font-label text-[13px] font-medium text-on-surface-variant hover:text-on-surface"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">{t.storefront.backToCatalog}</span>
          </Link>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <LanguageSwitcher />
          {cartEnabled ? (
            <button
              type="button"
              onClick={openDrawer}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline bg-surface hover:bg-surface-container transition-colors"
            >
              <ShoppingBag className="w-4 h-4 text-on-surface" />
              <span className="font-mono text-[12px] text-on-surface tabular-nums">
                ({cartCount})
              </span>
            </button>
          ) : null}
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto p-6 flex flex-col gap-6">
        {!configQuery.isLoading && !customersEnabled ? (
          <EmptyState
            icon={<User className="w-5 h-5" />}
            title={copy.disabledTitle}
            description={copy.disabledDesc}
            action={
              <Link
                to={`/s/${slug}`}
                className="sf-btn-primary px-4 py-2 font-label text-[13px] font-medium"
              >
                {t.storefront.backToCatalog}
              </Link>
            }
          />
        ) : !session ? (
          <div className="max-w-md w-full mx-auto my-6 glass-card border border-outline-strong rounded-2xl p-6 flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-[24px] font-bold tracking-[-0.02em] text-on-surface">
                {copy.pageTitle}
              </h1>
              <p className="font-body text-[13px] text-on-surface-variant">
                {copy.pageSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-surface-container border border-outline">
              <button
                type="button"
                onClick={() => setTab('login')}
                className={`py-2 rounded-md font-label text-[13px] font-medium transition-colors ${
                  tab === 'login'
                    ? 'bg-surface text-on-surface shadow-xs border border-outline'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {copy.signInTab}
              </button>
              <button
                type="button"
                onClick={() => setTab('register')}
                className={`py-2 rounded-md font-label text-[13px] font-medium transition-colors ${
                  tab === 'register'
                    ? 'bg-surface text-on-surface shadow-xs border border-outline'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {copy.registerTab}
              </button>
            </div>

            {tab === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="flex flex-col gap-4">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">{copy.email}</span>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="leyla@example.com"
                    className="px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[14px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">{copy.password}</span>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[14px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                  />
                </label>

                <button
                  type="submit"
                  disabled={loginMutation.isPending}
                  className="sf-btn-primary w-full py-2.5 px-4 font-label text-[13px] font-medium hover:opacity-90 disabled:opacity-50"
                >
                  {loginMutation.isPending ? t.common.loading : copy.signInBtn}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="flex flex-col gap-3.5">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">{copy.fullName}</span>
                  <input
                    type="text"
                    required
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    placeholder="Leyla Əliyeva"
                    className="px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[14px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[12px] font-medium">{copy.email}</span>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="leyla@example.com"
                      className="px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[14px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[12px] font-medium">{copy.phone}</span>
                    <input
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="+994 55 892 32 81"
                      className="px-3 py-2 bg-surface border border-outline rounded-sm font-mono text-[13px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">{copy.password}</span>
                  <input
                    type="password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[14px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">
                    {copy.address} ({t.common.optional})
                  </span>
                  <input
                    type="text"
                    value={regAddress}
                    onChange={(e) => setRegAddress(e.target.value)}
                    placeholder="28 May küç., Bakı"
                    className="px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[14px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                  />
                </label>

                <button
                  type="submit"
                  disabled={registerMutation.isPending}
                  className="sf-btn-primary w-full py-2.5 px-4 font-label text-[13px] font-medium hover:opacity-90 disabled:opacity-50 mt-1"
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
                <div className="w-11 h-11 rounded-full glass-obsidian flex items-center justify-center text-white shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="font-headline text-[24px] font-bold tracking-[-0.02em] text-on-surface">
                    {meQuery.data?.fullName ?? session.fullName}
                  </h1>
                  <p className="font-mono text-[12px] text-on-surface-variant">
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
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-outline bg-surface hover:bg-surface-container font-label text-[13px] font-medium text-on-surface transition-colors"
              >
                <LogOut className="w-4 h-4 text-on-surface-variant" />
                <span>{copy.signOut}</span>
              </button>
            </div>

            {meQuery.isError ? (
              <div className="p-4 rounded-xl bg-rose-surface border border-outline flex flex-wrap items-center justify-between gap-3">
                <p className="font-body text-[13px] text-on-rose-surface">
                  {copy.sessionExpiredNotice}
                </p>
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
                  className="sf-btn-primary px-3 py-1.5 font-label text-[12px] font-medium"
                >
                  {copy.signInTab}
                </button>
              </div>
            ) : null}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleProfileSubmit}
                className="lg:col-span-5 glass-surface border border-outline rounded-xl p-5 flex flex-col gap-4"
              >
                <h2 className="font-headline text-[16px] font-semibold text-on-surface pb-2.5 border-b border-outline">
                  {copy.profileTitle}
                </h2>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">{copy.email}</span>
                  <input
                    type="email"
                    readOnly
                    value={meQuery.data?.email ?? session.email}
                    className="px-3 py-2 bg-surface-container-low border border-outline rounded-sm font-mono text-[12px] text-on-surface-variant"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">{copy.fullName}</span>
                  <input
                    type="text"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[13px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">{copy.phone}</span>
                  <input
                    type="tel"
                    required
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    className="px-3 py-2 bg-surface border border-outline rounded-sm font-mono text-[13px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-medium">{copy.address}</span>
                  <textarea
                    rows={2}
                    value={profileAddress}
                    onChange={(e) => setProfileAddress(e.target.value)}
                    className="px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[13px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                  />
                </label>

                <button
                  type="submit"
                  disabled={updateProfileMutation.isPending}
                  className="sf-btn-primary w-full py-2.5 px-4 font-label text-[13px] font-medium hover:opacity-90 disabled:opacity-50"
                >
                  {updateProfileMutation.isPending ? t.common.saving : copy.saveProfile}
                </button>
              </form>

              <section className="lg:col-span-7 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-headline text-[16px] font-semibold text-on-surface">
                    {copy.ordersTitle} ({orders.length})
                  </h2>
                </div>

                {meQuery.isLoading ? (
                  <div className="h-48 glass-surface border border-outline rounded-xl animate-pulse" />
                ) : orders.length === 0 ? (
                  <EmptyState
                    icon={<Package className="w-5 h-5" />}
                    title={copy.ordersEmptyTitle}
                    description={copy.ordersEmptyDesc}
                  />
                ) : (
                  <div className="glass-surface border border-outline rounded-xl overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-surface-container-low border-b border-outline">
                        <tr>
                          <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                            {copy.colOrderNo}
                          </th>
                          <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                            {copy.colDate}
                          </th>
                          <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                            {copy.colTotal}
                          </th>
                          <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                            {copy.colStatus}
                          </th>
                          <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant text-right">
                            {t.common.actions}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline">
                        {orders.map((o) => {
                          const tone =
                            o.status === OrderStatus.Completed
                              ? 'active'
                              : o.status === OrderStatus.Cancelled
                                ? 'error'
                                : o.status === OrderStatus.Confirmed
                                  ? 'neutral'
                                  : 'draft';
                          return (
                            <tr
                              key={o.id}
                              className="hover:bg-surface-container-low transition-colors"
                            >
                              <td className="px-4 py-3 font-mono text-[12px] font-semibold text-on-surface">
                                {o.orderNumber}
                              </td>
                              <td className="px-4 py-3 font-mono text-[11px] text-on-surface-variant tabular-nums whitespace-nowrap">
                                {formatDateTime(o.createdAtUtc)}
                              </td>
                              <td className="px-4 py-3 font-mono text-[12px] font-medium text-on-surface tabular-nums whitespace-nowrap">
                                {formatCurrency(o.totalAmount, o.currency)}
                              </td>
                              <td className="px-4 py-3">
                                <StatusPill tone={tone} label={orderStatusLabel(o.status)} />
                              </td>
                              <td className="px-4 py-3 text-right">
                                <Link
                                  to={`/s/${slug}/orders/${encodeURIComponent(o.orderNumber)}?phone=${encodeURIComponent(o.customerPhone)}`}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-outline bg-surface hover:border-primary font-label text-[11px] font-medium text-on-surface"
                                >
                                  <span>{copy.viewOrder}</span>
                                  <ExternalLink className="w-3 h-3" />
                                </Link>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </main>

      {slug && cartEnabled ? <CartDrawer slug={slug} storeName={configQuery.data?.storeName} /> : null}
      {supportEnabled ? (
        <StorefrontSupportWidget support={configQuery.data?.config.support} />
      ) : null}
    </div>
  );
}
