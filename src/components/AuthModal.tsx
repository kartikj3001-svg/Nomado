import React, { Suspense, lazy, useState } from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Compass, Mail, X } from 'lucide-react';
import { auth } from '../firebase';

const AuthCompassScene = lazy(() => import('./AuthCompassScene'));

type AuthMode = 'login' | 'signup' | 'forgot';

interface AuthModalProps {
  initialMode?: AuthMode;
  reasonMessage?: string;
  reduceMotion?: boolean;
  isDark?: boolean;
  onClose: () => void;
  onAuthenticated: () => void;
}

function getFriendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try logging in instead.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 6 characters).';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was closed before finishing.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in needs to be enabled in the Firebase console (Authentication > Sign-in method). You can use Google sign-in right now.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

export function AuthModal({
  initialMode = 'login',
  reasonMessage,
  reduceMotion = false,
  isDark = false,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      onAuthenticated();
      onClose();
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'forgot') {
        await sendPasswordResetEmail(auth, email.trim());
        setNotice('Password reset link sent. Please check your inbox.');
        return;
      }

      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }

      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (fullName.trim()) {
          await updateProfile(cred.user, { displayName: fullName.trim() });
        }
        await sendEmailVerification(cred.user);
        setNotice(
          'Account created. We sent a verification link to your email — verify it to save trips.'
        );
        onAuthenticated();
        return;
      }

      await signInWithEmailAndPassword(auth, email.trim(), password);
      onAuthenticated();
      onClose();
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1E2A24]/60 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nomado-auth-title"
    >
      <div className="absolute inset-0" onClick={() => !loading && onClose()} />
      <motion.div
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 16, opacity: 0 }}
        transition={{ duration: 0.22 }}
        className="relative w-full sm:max-w-md bg-[#F6EFE0] border border-[#1E2A24]/14 shadow-2xl rounded-t-3xl sm:rounded-2xl p-6 sm:p-7 text-[#1E2A24]"
      >
        <div className="w-10 h-1 bg-[#1E2A24]/18 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center gap-3 mb-5">
          <Suspense
            fallback={
              <div className="w-20 h-20 rounded-2xl bg-[#A8B89A]/35 flex items-center justify-center shrink-0">
                <Compass className="w-8 h-8 text-[#5A1E24]" />
              </div>
            }
          >
            <AuthCompassScene reduceMotion={reduceMotion} isDark={isDark} />
          </Suspense>

          <div className="flex-1 min-w-0">
            <h2 id="nomado-auth-title" className="font-display text-2xl text-[#1E2A24] leading-tight">
              {mode === 'login'
                ? 'Welcome back'
                : mode === 'signup'
                  ? 'Create account'
                  : 'Reset password'}
            </h2>
            <p className="text-xs sm:text-sm text-[#1E2A24]/70 mt-1">
              {reasonMessage ||
                (mode === 'forgot'
                  ? 'Enter your email for a reset link.'
                  : 'Save trips privately to My Trips.')}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="press-btn self-start min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center text-[#1E2A24]/65 hover:bg-[#E2D4B8] hover:text-[#1E2A24] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Google Sign-In */}
        {mode !== 'forgot' && (
          <>
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="press-btn w-full min-h-[46px] px-4 rounded-full bg-[#EFE4CF] hover:bg-[#A8B89A]/45 border border-[#1E2A24]/18 text-[#1E2A24] text-sm font-semibold flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="my-4 flex items-center gap-3 text-xs text-[#1E2A24]/50">
              <div className="flex-1 h-px bg-[#1E2A24]/14" />
              <span>or use email</span>
              <div className="flex-1 h-px bg-[#1E2A24]/14" />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-semibold text-[#1E2A24]/82 mb-1">
                Full name
              </label>
              <input
                id="auth-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                disabled={loading}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#EFE4CF] border border-[#1E2A24]/18 text-[#1E2A24] placeholder:text-[#1E2A24]/45 text-sm focus:outline-none focus:border-[#5A1E24]"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-[#1E2A24]/82 mb-1">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              disabled={loading}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#EFE4CF] border border-[#1E2A24]/18 text-[#1E2A24] placeholder:text-[#1E2A24]/45 text-sm focus:outline-none focus:border-[#5A1E24]"
            />
          </div>

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="auth-password" className="block text-xs font-semibold text-[#1E2A24]/82">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError(null);
                      setNotice(null);
                    }}
                    className="text-xs font-semibold text-[#5A1E24] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                disabled={loading}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#EFE4CF] border border-[#1E2A24]/18 text-[#1E2A24] placeholder:text-[#1E2A24]/45 text-sm focus:outline-none focus:border-[#5A1E24]"
              />
            </div>
          )}

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-xl bg-[#EFE0DC] border border-[#5A1E24]/35 px-3.5 py-2.5 text-xs text-[#1E2A24]">
              <AlertCircle className="w-4 h-4 text-[#7B2B33] shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="flex items-start gap-2 rounded-xl bg-[#A8B89A]/35 border border-[#4A5F46]/30 px-3.5 py-2.5 text-xs text-[#1E2A24]">
              <CheckCircle2 className="w-4 h-4 text-[#4A5F46] shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="press-btn w-full min-h-[46px] px-5 rounded-full bg-[#5A1E24] hover:bg-[#46161B] text-[#EFE4CF] text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            <Mail className="w-4 h-4" />
            <span>
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Log in'
                  : mode === 'signup'
                    ? 'Sign up'
                    : 'Send reset link'}
            </span>
          </button>
        </form>

        <div className="mt-5 text-center text-xs text-[#1E2A24]/70">
          {mode === 'login' && (
            <span>
              New to Nomado?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                  setNotice(null);
                }}
                className="font-semibold text-[#5A1E24] hover:underline cursor-pointer"
              >
                Create an account
              </button>
            </span>
          )}
          {mode === 'signup' && (
            <span>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setNotice(null);
                }}
                className="font-semibold text-[#5A1E24] hover:underline cursor-pointer"
              >
                Log in
              </button>
            </span>
          )}
          {mode === 'forgot' && (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setNotice(null);
              }}
              className="font-semibold text-[#5A1E24] hover:underline cursor-pointer"
            >
              Back to login
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
