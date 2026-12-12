import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { AuthLayout } from '@/layouts/AuthLayout';
import { authApi } from '@/api/authApi';
import { useAuthStore } from '@/stores/authStore';
import { useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage } from '@/lib/format';

export function LoginPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const setSession = useAuthStore((s) => s.setSession);
  const [showPassword, setShowPassword] = useState(false);

  const loginSchema = useMemo(
    () =>
      z.object({
        email: z.string().email(t.auth.errValidEmail),
        password: z.string().min(6, t.auth.errPasswordMin6),
      }),
    [t],
  );

  type LoginFormValues = z.infer<typeof loginSchema>;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(values: LoginFormValues) {
    try {
      const response = await authApi.login(values);
      setSession({
        user: {
          userId: response.userId,
          email: response.email,
          fullName: response.fullName,
        },
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
      });
      toast.success(`${t.auth.welcomeBack}, ${response.fullName}`);
      navigate('/admin/stores');
    } catch (error) {
      toast.error(extractProblemMessage(error, t.auth.errInvalidCreds));
    }
  }

  return (
    <AuthLayout>
      <div className="w-full max-w-md glass-card border border-outline rounded-xl p-8 flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-[11px] font-medium text-on-surface-variant uppercase tracking-wider">
            {t.auth.merchantAccess}
          </span>
          <h1 className="font-headline text-[28px] font-bold leading-[34px] tracking-[-0.025em] text-on-surface">
            {t.auth.signInTitle}
          </h1>
          <p className="font-body text-[13px] text-on-surface-variant">
            {t.auth.signInSubtitle}
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium text-on-surface">
              {t.auth.workEmail}
            </span>
            <input
              type="email"
              placeholder="name@company.com"
              {...register('email')}
              className="w-full px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[14px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none transition-colors"
            />
            {errors.email ? (
              <span className="font-mono text-[11px] text-status-error">
                {errors.email.message}
              </span>
            ) : null}
          </label>

          <div className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium text-on-surface">
              {t.auth.password}
            </span>
            <div className="relative flex items-center">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                {...register('password')}
                className="w-full pl-3 pr-10 py-2 bg-surface border border-outline rounded-sm font-body text-[14px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="Toggle password visibility"
                className="absolute right-3 text-on-surface-variant hover:text-on-surface"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {errors.password ? (
              <span className="font-mono text-[11px] text-status-error">
                {errors.password.message}
              </span>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-1 inline-flex items-center justify-center gap-2 px-4 py-3 bg-primary text-on-primary rounded font-label text-[13px] font-medium transition-all hover:opacity-90 active:scale-[0.99] disabled:opacity-50"
          >
            <span>{isSubmitting ? t.auth.signingIn : t.auth.signInButton}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-4 border-t border-outline flex items-center justify-between">
          <span className="font-body text-[13px] text-on-surface-variant">
            {t.auth.newWorkspace}
          </span>
          <Link
            to="/register"
            className="font-label text-[13px] font-medium text-on-surface hover:underline"
          >
            {t.auth.createAccountLink}
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
