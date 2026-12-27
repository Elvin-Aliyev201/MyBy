import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { toast } from 'sonner';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Field, TextInput } from '@/components/ui/Field';
import { Panel } from '@/components/ui/Panel';
import { authApi } from '@/api/authApi';
import { useAuthStore } from '@/stores/authStore';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage } from '@/lib/format';

export function RegisterPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const setSession = useAuthStore((s) => s.setSession);
  const [showPassword, setShowPassword] = useState(false);

  const registerSchema = useMemo(
    () =>
      z.object({
        fullName: z.string().min(2, t.auth.errFullNameMin2),
        email: z.string().email(t.auth.errValidEmail),
        password: z
          .string()
          .min(8, t.auth.errPasswordMin8)
          .regex(/[A-Z]/, t.auth.errPasswordUpper)
          .regex(/[0-9]/, t.auth.errPasswordDigit),
      }),
    [t],
  );

  type RegisterFormValues = z.infer<typeof registerSchema>;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', password: '' },
  });

  async function onSubmit(values: RegisterFormValues) {
    try {
      const response = await authApi.register(values);
      queryClient.clear();
      setSession({
        user: {
          userId: response.userId,
          email: response.email,
          fullName: response.fullName,
          avatarUrl: response.avatarUrl ?? null,
          platformRole: response.platformRole ?? null,
        },
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
      });
      toast.success(t.auth.accountCreated);
      navigate('/admin/stores');
    } catch (error) {
      toast.error(extractProblemMessage(error, t.auth.errRegisterFailed));
    }
  }

  return (
    <AuthLayout>
      <Panel
        style={{
          padding: '28px',
          color: 'var(--text)',
          boxShadow: 'var(--shadow-modal)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-start' }}>
          <Badge tone="info" dot>
            {t.auth.onboardingTag}
          </Badge>
          <h1
            style={{
              marginTop: '6px',
              fontSize: 'var(--fs-24)',
              fontWeight: 750,
              color: 'var(--text)',
              letterSpacing: '-0.02em',
            }}
          >
            {t.auth.registerTitle}
          </h1>
          <p style={{ fontSize: 'var(--fs-14)', color: 'var(--text-2)' }}>
            {t.auth.registerSubtitle}
          </p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          style={{
            marginTop: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <Field label={t.auth.fullName} error={errors.fullName?.message}>
            {(id, describedBy) => (
              <TextInput
                id={id}
                aria-describedby={describedBy}
                type="text"
                placeholder={tr(locale, 'Leyla Əliyeva', 'Leyla Aliyeva', 'Лейла Алиева')}
                leading={<User size={18} aria-hidden />}
                {...register('fullName')}
              />
            )}
          </Field>

          <Field label={t.auth.workEmail} error={errors.email?.message}>
            {(id, describedBy) => (
              <TextInput
                id={id}
                aria-describedby={describedBy}
                type="email"
                placeholder="leyla@apexelectronics.az"
                leading={<Mail size={18} aria-hidden />}
                {...register('email')}
              />
            )}
          </Field>

          <Field
            label={t.auth.password}
            hint={t.auth.passwordHint}
            error={errors.password?.message}
          >
            {(id, describedBy) => (
              <TextInput
                id={id}
                aria-describedby={describedBy}
                type={showPassword ? 'text' : 'password'}
                placeholder={t.auth.passwordHint}
                leading={<Lock size={18} aria-hidden />}
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={tr(
                      locale,
                      'Şifrənin görünüşünü dəyiş',
                      'Toggle password visibility',
                      'Показать или скрыть пароль',
                    )}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '4px',
                      border: 0,
                      borderRadius: 'var(--r-small)',
                      background: 'transparent',
                      color: 'var(--text-3)',
                    }}
                  >
                    {showPassword ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
                  </button>
                }
                {...register('password')}
              />
            )}
          </Field>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            block
            disabled={isSubmitting}
            trailingIcon={<ArrowRight size={18} aria-hidden />}
            style={{ marginTop: '4px' }}
          >
            {isSubmitting ? t.auth.creatingWorkspace : t.auth.registerButton}
          </Button>
        </form>

        <div
          style={{
            marginTop: '22px',
            paddingTop: '16px',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: 'var(--fs-13)', color: 'var(--text-2)' }}>
            {t.auth.alreadyRegistered}
          </span>
          <Link
            to="/login"
            style={{
              fontSize: 'var(--fs-13)',
              fontWeight: 600,
              color: 'var(--blue-600)',
            }}
          >
            {t.auth.signInLink}
          </Link>
        </div>
      </Panel>
    </AuthLayout>
  );
}
