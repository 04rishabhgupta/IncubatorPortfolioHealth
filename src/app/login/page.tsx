'use client';

import { FormEvent, KeyboardEvent, useRef, useState } from 'react';
import { toast } from 'sonner';
import { AlertCircle, AlertTriangle, ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck, TrendingUp, Zap } from 'lucide-react';
import { useStore } from '@/store';
import { demoPasswords } from '@/data/seed/users';
import { createClient } from '@/lib/supabase/client';
import { userFromProfile } from '@/lib/supabase/mappers';
import { DemoCredentialsDialog } from '@/components/auth/DemoCredentialsDialog';
import { LoginShowcase } from '@/components/auth/LoginShowcase';
import { User } from '@/types';

type FieldErrors = { identifier?: string; password?: string };

export default function LoginPage() {
  const login = useStore(s => s.login);
  const hydrate = useStore(s => s.hydrate);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);

  const identifierRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const completeLogin = async (user: User) => {
    login(user);
    try {
      await hydrate();
    } catch (e) {
      console.error('Hydration error:', e);
    }
    toast.success(`Signed in as ${user.label}`);
    window.location.href = user.role === 'ADMIN' ? '/admin' : '/portfolio';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');

    const errors: FieldErrors = {};
    if (!identifier.trim()) errors.identifier = 'Enter your email or user ID';
    if (!password) errors.password = 'Enter your password';
    setFieldErrors(errors);
    if (errors.identifier) return identifierRef.current?.focus();
    if (errors.password) return passwordRef.current?.focus();

    setSubmitting(true);
    try {
      const supabase = createClient();
      const raw = identifier.trim().toLowerCase();
      const email = raw.includes('@') ? raw : `${raw}@fitt.demo`;

      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError || !authData.user) {
        setSubmitting(false);
        setFormError(authError?.message || 'Incorrect email/user ID or password. Please try again.');
        passwordRef.current?.select();
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authData.user.id)
        .single();

      if (profile) {
        await completeLogin(userFromProfile(profile));
      } else {
        await completeLogin({
          id: authData.user.id,
          email: authData.user.email || email,
          role: 'ADMIN',
          label: 'Admin',
        });
      }
    } catch (err: unknown) {
      console.error('Login error:', err);
      setSubmitting(false);
      setFormError(err instanceof Error ? err.message : 'Connection failed. Please check your credentials and try again.');
    }
  };

  const detectCapsLock = (e: KeyboardEvent<HTMLInputElement>) => {
    setCapsLock(e.getModifierState?.('CapsLock') ?? false);
  };

  const handleDemoUse = async (user: User) => {
    setDemoOpen(false);
    setSubmitting(true);
    setFormError('');
    try {
      const supabase = createClient();
      const pwd = demoPasswords[user.role];
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: pwd,
      });

      if (authError || !authData.user) {
        console.error('Demo auth error:', authError);
        setSubmitting(false);
        setFormError(authError?.message || 'Failed to sign in with demo credentials.');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authData.user.id)
        .single();

      if (profile) {
        await completeLogin(userFromProfile(profile));
      } else {
        await completeLogin(user);
      }
    } catch (err: unknown) {
      console.error('Demo login error:', err);
      setSubmitting(false);
      setFormError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    }
  };

  const inputBase =
    'h-12 w-full rounded-full border bg-white pl-11 pr-4 text-[15px] text-[#101828] caret-md-primary placeholder:text-[#98A2B3] transition-[border-color,box-shadow] outline-none focus:border-[#457B9D] focus:shadow-[0_0_0_4px_rgb(69_123_157/0.14)] disabled:cursor-not-allowed disabled:opacity-60';
  const inputState = (hasError: boolean) =>
    hasError
      ? 'border-md-error shadow-[0_0_0_4px_rgb(187_21_44/0.10)] focus:border-md-error focus:shadow-[0_0_0_4px_rgb(187_21_44/0.14)]'
      : 'border-[#D0D5DD] hover:border-[#98A2B3]';
  const iconClass = 'pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#98A2B3] transition-colors peer-focus:text-[#457B9D]';
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE !== 'false';

  return (
    <div className="flex min-h-dvh bg-[#FAFBFC]">
      <LoginShowcase />

      <main className="login-form folio-canvas relative flex flex-1 flex-col">
        {/* Compact brand bar for small screens, where the showcase panel is hidden */}
        <header className="flex items-center gap-3 px-5 pt-6 sm:px-8 lg:hidden">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1D3557] shadow-sm">
            <TrendingUp className="h-5 w-5 text-[#A8DADC]" aria-hidden />
          </div>
          <div className="leading-tight">
            <p className="font-heading text-base font-semibold text-[#101828]">Folio OS</p>
            <p className="text-[13px] text-[#667085]">Portfolio Health &amp; Governance</p>
          </div>
        </header>

        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-[440px]" style={{ animation: 'ls-feed-in 0.6s cubic-bezier(0.22,1,0.36,1) both' }}>
            <div className="rounded-[24px] border border-[#E4E7EC] bg-white p-7 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_24px_48px_-16px_rgba(29,53,87,0.18)] sm:p-9">
              <div className="mb-7">
                <h1 className="!text-[1.75rem] !leading-9 !font-semibold !tracking-[-0.03em] text-[#101828]">Welcome back</h1>
                <p className="mt-1.5 text-[15px] text-[#667085]">Sign in to your portfolio workspace.</p>
              </div>

              <form onSubmit={handleSubmit} noValidate>
                <div aria-live="assertive">
                  {formError && (
                    <div role="alert" className="mb-5 flex items-start gap-3 rounded-2xl border border-md-error/20 bg-md-error-container/60 px-4 py-3 text-sm text-md-on-error-container">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                      <span>{formError}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-5">
                  <div>
                    <label htmlFor="identifier" className="mb-2 block text-sm font-medium text-[#344054]">
                      Email or user ID
                    </label>
                    <div className="relative">
                      <input
                        ref={identifierRef}
                        id="identifier"
                        name="username"
                        type="text"
                        inputMode="email"
                        autoComplete="username"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        autoFocus
                        placeholder="you@fitt.demo"
                        value={identifier}
                        onChange={e => {
                          setIdentifier(e.target.value);
                          if (fieldErrors.identifier) setFieldErrors(f => ({ ...f, identifier: undefined }));
                          if (formError) setFormError('');
                        }}
                        disabled={submitting}
                        aria-invalid={!!fieldErrors.identifier || !!formError}
                        aria-describedby={fieldErrors.identifier ? 'identifier-error' : undefined}
                        className={`peer ${inputBase} ${inputState(!!fieldErrors.identifier)}`}
                      />
                      <Mail className={iconClass} aria-hidden />
                    </div>
                    {fieldErrors.identifier && (
                      <p id="identifier-error" className="mt-1.5 pl-4 text-sm text-md-error">{fieldErrors.identifier}</p>
                    )}
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <label htmlFor="password" className="block text-sm font-medium text-[#344054]">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => toast.info('Contact your Folio OS administrator to reset your password.')}
                        className="rounded-full text-sm font-medium text-[#457B9D] transition-colors hover:text-[#1D3557] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#457B9D]"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        ref={passwordRef}
                        id="password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={e => {
                          setPassword(e.target.value);
                          if (fieldErrors.password) setFieldErrors(f => ({ ...f, password: undefined }));
                          if (formError) setFormError('');
                        }}
                        onKeyDown={detectCapsLock}
                        onKeyUp={detectCapsLock}
                        onBlur={() => setCapsLock(false)}
                        disabled={submitting}
                        aria-invalid={!!fieldErrors.password || !!formError}
                        aria-describedby={
                          [fieldErrors.password && 'password-error', capsLock && 'capslock-hint'].filter(Boolean).join(' ') || undefined
                        }
                        className={`peer ${inputBase} pr-12 ${inputState(!!fieldErrors.password)}`}
                      />
                      <Lock className={iconClass} aria-hidden />
                      <button
                        type="button"
                        onClick={() => setShowPassword(v => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                        className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[#98A2B3] transition-colors hover:bg-[#F2F4F7] hover:text-[#344054] focus-visible:outline-2 focus-visible:outline-[#457B9D]"
                      >
                        {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                      </button>
                    </div>
                    {fieldErrors.password && (
                      <p id="password-error" className="mt-1.5 pl-4 text-sm text-md-error">{fieldErrors.password}</p>
                    )}
                    {capsLock && (
                      <p id="capslock-hint" className="mt-1.5 flex items-center gap-1.5 pl-4 text-sm text-amber-700">
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden /> Caps Lock is on
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="group mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1D3557] text-[15px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_8px_20px_-8px_rgba(29,53,87,0.6)] transition-[background-color,box-shadow] hover:bg-[#16294a] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_10px_24px_-8px_rgba(29,53,87,0.7)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#457B9D] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Signing in…
                      </>
                    ) : (
                      <>
                        Sign in <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                      </>
                    )}
                  </button>
                </div>
              </form>

              {demoMode && (
                <>
                  <div className="my-6 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.08em] text-[#98A2B3]">
                    <span className="h-px flex-1 bg-[#EAECF0]" />
                    or
                    <span className="h-px flex-1 bg-[#EAECF0]" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setDemoOpen(true)}
                    aria-haspopup="dialog"
                    disabled={submitting}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#D0D5DD] bg-white text-[15px] font-medium text-[#344054] shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition-colors hover:border-[#98A2B3] hover:bg-[#F9FAFB] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#457B9D] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Zap className="h-4 w-4 text-[#457B9D]" aria-hidden /> Use demo credentials
                  </button>
                </>
              )}
            </div>

            <p className="mt-6 flex items-center justify-center gap-2 text-[13px] text-[#667085]">
              <ShieldCheck className="h-4 w-4 text-[#457B9D]" aria-hidden />
              Secure, role-based access for FITT portfolio teams
            </p>
          </div>
        </div>
      </main>

      {demoMode && (
        <DemoCredentialsDialog open={demoOpen} onOpenChange={setDemoOpen} onUse={handleDemoUse} />
      )}
    </div>
  );
}
