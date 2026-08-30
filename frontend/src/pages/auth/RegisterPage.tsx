import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  GraduationCap,
  Lock,
  Mail,
  TriangleAlert,
  User,
} from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';

import { slideUp } from '@/animations/variants';
import { ApiError } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { paths } from '@/routes/paths';
import type { UserRole } from '@/types/api';
import { firstName } from '@/utils/format';

/*
 * The backend's /auth/register accepts any of the three roles without a gate,
 * but self-issuing an admin account shouldn't be one click in a public form —
 * admin users are expected to be seeded server-side. This is a UI restriction,
 * not an invented API constraint; see the README's assumptions section.
 */
const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'student', label: 'Student' },
  { value: 'teacher', label: 'Teacher' },
];

const SEMESTER_OPTIONS = ['1', '2', '3', '4', '5', '6', '7', '8'].map((value) => ({
  value,
  label: `Semester ${value}`,
}));

const registerSchema = z
  .object({
    full_name: z
      .string()
      .min(1, 'Full name is required')
      .min(3, 'Please enter your full name'),
    email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
    role: z.enum(['student', 'teacher']),
    department: z.string().optional(),
    semester: z.string().optional(),
    // Backend schema enforces min_length=8; mirrored here so it fails fast.
    password: z.string().min(8, 'Use at least 8 characters'),
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { signUp } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      full_name: '',
      email: '',
      role: 'student',
      department: '',
      semester: '',
      password: '',
      confirmPassword: '',
    },
  });

  const selectedRole = watch('role');

  const onSubmit = async (values: RegisterFormValues) => {
    setFormError(null);
    try {
      const user = await signUp(
        {
          full_name: values.full_name.trim(),
          email: values.email.trim(),
          password: values.password,
          role: values.role,
          // Empty strings would be stored verbatim, so normalise to null.
          department: values.department?.trim() ? values.department.trim() : null,
          semester:
            values.role === 'student' && values.semester ? values.semester : null,
        },
        true,
      );
      toast.success(`Welcome aboard, ${firstName(user.full_name)}`, {
        description: 'Your account is ready and you are signed in.',
      });
      navigate(paths.dashboard, { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.kind === 'validation') {
          let matched = false;
          for (const [field, message] of Object.entries(error.fieldErrors)) {
            if (field in values) {
              setError(field as keyof RegisterFormValues, { message });
              matched = true;
            }
          }
          if (!matched) setFormError(error.message);
        } else {
          // 400 "Email already registered" lands here.
          setFormError(error.message);
        }
      } else {
        setFormError('Something went wrong. Please try again.');
      }
      toast.error('Could not create your account', {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  return (
    <motion.div variants={slideUp} initial="initial" animate="animate">
      <div className="glass-strong sheen rounded-3xl p-7 sm:p-9">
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

        <h1 className="t-title text-ink">Create your account</h1>
        <p className="t-body mt-1.5 text-[14px]">
          A minute to set up, then the assistant is yours.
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
            label="Full name"
            autoComplete="name"
            placeholder="Ananya Sharma"
            leftIcon={<User />}
            error={errors.full_name?.message}
            {...register('full_name')}
          />

          <Input
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@college.edu"
            leftIcon={<Mail />}
            error={errors.email?.message}
            {...register('email')}
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <Select
              label="I am a"
              error={errors.role?.message}
              options={ROLE_OPTIONS}
              {...register('role')}
            />

            <Input
              label="Department"
              hint="Optional"
              placeholder="Computer Engineering"
              leftIcon={<Building2 />}
              error={errors.department?.message}
              {...register('department')}
            />
          </div>

          {/* Semester only applies to students; the backend stores it as nullable text. */}
          {selectedRole === 'student' ? (
            <Select
              label="Semester"
              hint="Optional"
              placeholder="Select your semester"
              error={errors.semester?.message}
              options={SEMESTER_OPTIONS}
              {...register('semester')}
            />
          ) : null}

          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Password"
              isPassword
              autoComplete="new-password"
              placeholder="At least 8 characters"
              leftIcon={<Lock />}
              error={errors.password?.message}
              {...register('password')}
            />

            <Input
              label="Confirm password"
              isPassword
              autoComplete="new-password"
              placeholder="Repeat password"
              leftIcon={<Lock />}
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />
          </div>

          <Button
            type="submit"
            size="lg"
            fullWidth
            isLoading={isSubmitting}
            loadingText="Creating account…"
            rightIcon={<ArrowRight className="h-[18px] w-[18px]" />}
          >
            Create account
          </Button>
        </form>

        <p className="mt-7 text-center text-[13px] text-ink-muted">
          Already have an account?{' '}
          <Link
            to={paths.login}
            className="font-semibold text-brand-500 transition-colors hover:text-brand-400"
          >
            Sign in
          </Link>
        </p>
      </div>

      <p className="mt-5 text-center text-[12px] leading-relaxed text-ink-faint">
        Admin accounts are provisioned by your college, not through this form.
      </p>
    </motion.div>
  );
}
