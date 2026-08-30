import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { ArrowRight, GraduationCap, Lock, Mail, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';

import { slideUp } from '@/animations/variants';
import { ApiError } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { paths } from '@/routes/paths';
import { firstName } from '@/utils/format';

const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  remember: z.boolean(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { signIn } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  /** Where ProtectedRoute wanted to send them before the redirect. */
  const redirectTo =
    (location.state as { from?: string } | null)?.from ?? paths.dashboard;

  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: true },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setFormError(null);
    try {
      const user = await signIn(
        { email: values.email.trim(), password: values.password },
        values.remember,
      );
      toast.success(`Welcome back, ${firstName(user.full_name)}`);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        /*
         * A 422 from this endpoint means the form encoding was rejected — map
         * it back onto fields. Note the backend field is `username`, since the
         * route uses OAuth2PasswordRequestForm.
         */
        if (error.kind === 'validation') {
          const fieldErrors = error.fieldErrors;
          if (fieldErrors.username) {
            setError('email', { message: fieldErrors.username });
          }
          if (fieldErrors.password) {
            setError('password', { message: fieldErrors.password });
          }
          if (!fieldErrors.username && !fieldErrors.password) {
            setFormError(error.message);
          }
        } else {
          // 401 arrives here as "Incorrect email or password".
          setFormError(error.message);
        }
      } else {
        setFormError('Something went wrong. Please try again.');
      }
      toast.error('Sign in failed', {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  return (
    <motion.div variants={slideUp} initial="initial" animate="animate">
      <div className="glass-strong sheen rounded-3xl p-7 sm:p-9">
        {/* Compact brand mark — the full one only shows on the lg brand column */}
        <div className="mb-8 flex items-center gap-3 lg:hidden">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-brand text-white shadow-glow">
            <GraduationCap className="h-[22px] w-[22px]" aria-hidden />
          </span>
          <div>
            <p className="font-display text-[17px] font-bold leading-tight text-ink">
              College AI
            </p>
            <p className="text-[12px] text-ink-faint">Intelligent campus assistant</p>
          </div>
        </div>

        <h1 className="t-title text-ink">Sign in</h1>
        <p className="t-body mt-1.5 text-[14px]">
          Use the email your college account was created with.
        </p>

        {formError ? (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            role="alert"
            className="mt-6 flex items-start gap-3 rounded-xl border border-danger-500/30 bg-danger-500/[0.06] px-4 py-3"
          >
            <TriangleAlert
              className="mt-0.5 h-[18px] w-[18px] shrink-0 text-danger-500"
              aria-hidden
            />
            <p className="text-[13px] leading-relaxed text-ink">{formError}</p>
          </motion.div>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5" noValidate>
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@college.edu"
            leftIcon={<Mail />}
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="Password"
            isPassword
            autoComplete="current-password"
            placeholder="Your password"
            leftIcon={<Lock />}
            error={errors.password?.message}
            {...register('password')}
          />

          <div className="flex items-center justify-between gap-4">
            <label className="flex cursor-pointer select-none items-center gap-2.5 text-[13px] text-ink-muted">
              <input
                type="checkbox"
                {...register('remember')}
                className="h-4 w-4 cursor-pointer rounded border-line bg-surface text-brand-500 accent-brand-500"
              />
              Keep me signed in
            </label>

            {/*
              Frontend-only note: the backend exposes no password-reset endpoint,
              so this deliberately points at the administrator rather than a
              route that cannot work.
            */}
            <span
              className="text-[12.5px] text-ink-faint"
              title="No password-reset endpoint exists on the backend"
            >
              Forgot password? Contact admin
            </span>
          </div>

          <Button
            type="submit"
            size="lg"
            fullWidth
            isLoading={isSubmitting}
            loadingText="Signing in…"
            rightIcon={<ArrowRight className="h-[18px] w-[18px]" />}
          >
            Sign in
          </Button>
        </form>

        <p className="mt-7 text-center text-[13px] text-ink-muted">
          New here?{' '}
          <Link
            to={paths.register}
            className="font-semibold text-brand-500 transition-colors hover:text-brand-400"
          >
            Create an account
          </Link>
        </p>
      </div>

      <p className="mt-5 text-center text-[12px] leading-relaxed text-ink-faint">
        Sessions last 24 hours, matching the backend's token lifetime.
      </p>
    </motion.div>
  );
}
