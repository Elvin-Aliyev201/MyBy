import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { AuthLayout } from '@/layouts/AuthLayout';
import { authApi } from '@/api/authApi';
import { useAuthStore } from '@/stores/authStore';
import { extractProblemMessage } from '@/lib/format';

const registerSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  email: z.string().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Include at least one uppercase letter')
    .regex(/[0-9]/, 'Include at least one digit'),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const [showPassword, setShowPassword] = useState(false);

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
      setSession({
        user: {
          userId: response.userId,
          email: response.email,
          fullName: response.fullName,
        },
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
      });
      toast.success('Merchant account created');
      navigate('/admin/stores');
    } catch (error) {
      toast.error(extractProblemMessage(error, 'Registration failed'));
    }
  }

  return (
    <AuthLayout>
      <div className="w-full max-w-md glass-card border border-outline rounded-xl p-8 flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-[11px] font-medium text-on-surface-variant uppercase tracking-wider">
            Merchant Onboarding
          </span>
          <h1 className="font-headline text-[28px] font-bold leading-[34px] tracking-[-0.025em] text-on-surface">
            Create Merchant Account
          </h1>
          <p className="font-body text-[13px] text-on-surface-variant">
            Launch multi-tenant storefronts with custom schemas and dynamic 6-slot discovery.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Full Name
            </span>
            <input
              type="text"
              placeholder="Leyla Aliyeva"
              {...register('fullName')}
              className="w-full px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[14px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none transition-colors"
            />
            {errors.fullName ? (
              <span className="font-mono text-[11px] text-status-error">
                {errors.fullName.message}
              </span>
            ) : null}
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium text-on-surface">
              Work Email
            </span>
            <input
              type="email"
              placeholder="leyla@apexelectronics.az"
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
              Password
            </span>
            <div className="relative flex items-center">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Min 8 chars, 1 uppercase, 1 digit"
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
            <span>{isSubmitting ? 'Creating workspace...' : 'Create Studio Account'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-4 border-t border-outline flex items-center justify-between">
          <span className="font-body text-[13px] text-on-surface-variant">
            Already registered?
          </span>
          <Link
            to="/login"
            className="font-label text-[13px] font-medium text-on-surface hover:underline"
          >
            Sign in
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
