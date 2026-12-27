import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Globe,
  KeyRound,
  LogOut,
  Monitor,
  Moon,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { auth } from '../firebase';
import { LANGUAGE_OPTIONS } from '../lib/preferences';
import type { AppLanguage, AppTheme, UserPreferences } from '../lib/preferences';

interface SettingsPageProps {
  user: User | null;
  authReady: boolean;
  preferences: UserPreferences;
  onUpdatePreferences: (next: UserPreferences) => void;
  onRequestAuth: (mode: 'login' | 'signup', reason?: string) => void;
  onLogout: () => void;
  onUserUpdated: () => void;
}

export function SettingsPage({
  user,
  authReady,
  preferences,
  onUpdatePreferences,
  onRequestAuth,
  onLogout,
  onUserUpdated,
}: SettingsPageProps) {
  // Profile state
  const [displayName, setDisplayName] = useState(
    user?.displayName || preferences.guestName || ''
  );
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Preferences state feedback
  const [langSaved, setLangSaved] = useState(false);
  const [motionSaved, setMotionSaved] = useState(false);
  const [themeSaved, setThemeSaved] = useState(false);

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwNotice, setPwNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    setDisplayName(user?.displayName || preferences.guestName || '');
  }, [user?.displayName, user?.uid, preferences.guestName]);

  const hasPasswordProvider = Boolean(
    user?.providerData?.some((p) => p.providerId === 'password')
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = displayName.trim().slice(0, 60);
    if (!trimmed) {
      setProfileNotice({ type: 'err', text: 'Please enter a display name.' });
      return;
    }

    setProfileSaving(true);
    setProfileNotice(null);
    try {
      if (user) {
        await updateProfile(user, { displayName: trimmed });
        await user.reload();
        onUserUpdated();
        setProfileNotice({ type: 'ok', text: 'Profile name saved to your account.' });
      } else {
        onUpdatePreferences({ ...preferences, guestName: trimmed });
        setProfileNotice({ type: 'ok', text: 'Display name saved on this device.' });
      }
    } catch {
      setProfileNotice({ type: 'err', text: 'Could not save your name right now. Please try again.' });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleLanguageChange = (nextLang: AppLanguage) => {
    onUpdatePreferences({ ...preferences, language: nextLang });
    setLangSaved(true);
    window.setTimeout(() => setLangSaved(false), 2600);
  };

  const handleReduceMotionToggle = () => {
    onUpdatePreferences({ ...preferences, reduceMotion: !preferences.reduceMotion });
    setMotionSaved(true);
    window.setTimeout(() => setMotionSaved(false), 2600);
  };

  const handleThemeChange = (nextTheme: AppTheme) => {
    onUpdatePreferences({ ...preferences, theme: nextTheme });
    setThemeSaved(true);
    window.setTimeout(() => setThemeSaved(false), 2600);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) return;
    setPwNotice(null);

    if (newPassword.length < 6) {
      setPwNotice({ type: 'err', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwNotice({ type: 'err', text: 'New passwords do not match.' });
      return;
    }
    if (!currentPassword) {
      setPwNotice({ type: 'err', text: 'Please enter your current password to confirm.' });
      return;
    }

    setPwSaving(true);
    try {
      const cred = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, cred);
      await updatePassword(user, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwNotice({ type: 'ok', text: 'Password updated and saved.' });
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        setPwNotice({ type: 'err', text: 'Your current password was incorrect.' });
      } else if (code === 'auth/weak-password') {
        setPwNotice({ type: 'err', text: 'Please choose a stronger password (6+ characters).' });
      } else {
        setPwNotice({ type: 'err', text: 'Could not update password. Try sending a reset email instead.' });
      }
    } finally {
      setPwSaving(false);
    }
  };

  const handleSendResetEmail = async () => {
    if (!user?.email) return;
    setPwNotice(null);
    setPwSaving(true);
    try {
      await sendPasswordResetEmail(auth, user.email);
      setResetSent(true);
      setPwNotice({ type: 'ok', text: `Password reset link sent to ${user.email}.` });
    } catch {
      setPwNotice({ type: 'err', text: 'Could not send reset email right now. Please wait and retry.' });
    } finally {
      setPwSaving(false);
    }
  };

  const avatarLetter = (displayName || user?.email || 'N').trim().charAt(0).toUpperCase();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8"
    >
      <div className="space-y-1.5">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1F2A2E] tracking-tight">
          Settings
        </h1>
        <p className="text-sm sm:text-base text-[#1F2A2E]/70">
          Manage your profile, reading preferences, and account security.
        </p>
      </div>

      {/* Section 1: Profile */}
      <section aria-labelledby="settings-profile-heading" className="card-surface rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-[#1F2A2E]/10">
          <div className="w-9 h-9 rounded-xl bg-[#14575C]/10 text-[#14575C] flex items-center justify-center shrink-0">
            <UserIcon className="w-4 h-4" />
          </div>
          <div>
            <h2 id="settings-profile-heading" className="font-display text-xl font-bold text-[#1F2A2E]">
              Profile
            </h2>
            <p className="text-xs text-[#1F2A2E]/65">
              How your name appears in Nomado.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-[#14575C] text-[#F6F0E4] font-display text-xl font-bold flex items-center justify-center shrink-0">
              {avatarLetter}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#1F2A2E] truncate">
                {displayName.trim() || 'Guest traveller'}
              </p>
              <p className="text-xs text-[#1F2A2E]/60 truncate">
                {user ? user.email : 'Not signed in — saved locally on this device'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="settings-display-name" className="block text-xs font-semibold text-[#1F2A2E]/80">
                Display name
              </label>
              <input
                id="settings-display-name"
                type="text"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  setProfileNotice(null);
                }}
                placeholder="Your name"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#EDE3D2] border border-[#1F2A2E]/18 text-[#1F2A2E] placeholder:text-[#1F2A2E]/40 text-sm focus:outline-none focus:border-[#14575C] focus:ring-2 focus:ring-[#14575C]/15"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="settings-email-ro" className="block text-xs font-semibold text-[#1F2A2E]/80">
                Email address
              </label>
              <input
                id="settings-email-ro"
                type="text"
                readOnly
                value={user?.email || 'Guest mode (no account)'}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#E5DCCB] border border-[#1F2A2E]/10 text-[#1F2A2E]/70 text-sm cursor-default"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={profileSaving}
              className="press-btn min-h-[42px] px-5 rounded-xl bg-[#14575C] hover:bg-[#0F4549] text-[#F6F0E4] text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              {profileSaving ? 'Saving...' : 'Save profile'}
            </button>

            {profileNotice && (
              <span
                role="status"
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  profileNotice.type === 'ok' ? 'text-[#14575C]' : 'text-[#C4653F]'
                }`}
              >
                {profileNotice.type === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <AlertCircle className="w-4 h-4" />
                )}
                {profileNotice.text}
              </span>
            )}
          </div>
        </form>
      </section>

      {/* Section 2: Preferences */}
      <section aria-labelledby="settings-prefs-heading" className="card-surface rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-[#1F2A2E]/10">
          <div className="w-9 h-9 rounded-xl bg-[#14575C]/10 text-[#14575C] flex items-center justify-center shrink-0">
            <SlidersHorizontal className="w-4 h-4" />
          </div>
          <div>
            <h2 id="settings-prefs-heading" className="font-display text-xl font-bold text-[#1F2A2E]">
              Preferences
            </h2>
            <p className="text-xs text-[#1F2A2E]/65">
              Changes apply immediately and are saved automatically.
            </p>
          </div>
        </div>

        {/* Language Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#1F2A2E]/8">
          <div className="space-y-0.5 max-w-md">
            <label htmlFor="settings-language" className="flex items-center gap-2 text-sm font-semibold text-[#1F2A2E]">
              <Globe className="w-4 h-4 text-[#14575C]" />
              <span>Language</span>
            </label>
            <p className="text-xs text-[#1F2A2E]/65 leading-relaxed">
              Updates navigation and main headings across Nomado.
            </p>
          </div>
          <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
            <select
              id="settings-language"
              value={preferences.language}
              onChange={(e) => handleLanguageChange(e.target.value as AppLanguage)}
              className="min-h-[42px] min-w-[180px] px-3.5 rounded-xl bg-[#EDE3D2] border border-[#1F2A2E]/18 text-[#1F2A2E] text-sm font-medium focus:outline-none focus:border-[#14575C] focus:ring-2 focus:ring-[#14575C]/15 cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.nativeLabel} ({opt.label})
                </option>
              ))}
            </select>
            {langSaved && (
              <span role="status" className="inline-flex items-center gap-1 text-xs font-semibold text-[#14575C]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Saved
              </span>
            )}
          </div>
        </div>

        {/* Appearance / Dark Mode Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#1F2A2E]/8">
          <div className="space-y-0.5 max-w-md">
            <span className="flex items-center gap-2 text-sm font-semibold text-[#1F2A2E]">
              <Moon className="w-4 h-4 text-[#14575C]" />
              <span>Appearance</span>
            </span>
            <p className="text-xs text-[#1F2A2E]/65 leading-relaxed">
              Follows your device setting by default. Your choice is saved on this device.
            </p>
          </div>
          <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
            <div className="inline-flex rounded-xl bg-[#EDE3D2] p-1 border border-[#1F2A2E]/14 gap-1">
              {(
                [
                  { value: 'system', label: 'Device', Icon: Monitor },
                  { value: 'light', label: 'Light', Icon: Sun },
                  { value: 'dark', label: 'Dark', Icon: Moon },
                ] as const
              ).map(({ value, label, Icon }) => {
                const active = preferences.theme === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleThemeChange(value)}
                    className={`press-btn min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#14575C] text-[#F6F0E4]'
                        : 'text-[#1F2A2E]/78 hover:bg-[#CFDCCF]/60 dark:hover:bg-[#274448]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
            {themeSaved && (
              <span role="status" className="inline-flex items-center gap-1 text-xs font-semibold text-[#14575C]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Saved
              </span>
            )}
          </div>
        </div>

        {/* Reduce Motion Row */}
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-0.5 max-w-md">
            <span id="settings-motion-label" className="block text-sm font-semibold text-[#1F2A2E]">
              Reduce motion
            </span>
            <p className="text-xs text-[#1F2A2E]/65 leading-relaxed">
              Pauses globe rotation, plane animation, and page transitions for calmer viewing.
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <button
              type="button"
              role="switch"
              aria-checked={preferences.reduceMotion}
              aria-labelledby="settings-motion-label"
              onClick={handleReduceMotionToggle}
              className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors cursor-pointer ${
                preferences.reduceMotion ? 'bg-[#14575C]' : 'bg-[#1F2A2E]/20'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-[#F6F0E4] shadow transition-transform ${
                  preferences.reduceMotion ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            {motionSaved && (
              <span role="status" className="inline-flex items-center gap-1 text-xs font-semibold text-[#14575C]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Saved
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Section 3: Account */}
      <section aria-labelledby="settings-account-heading" className="card-surface rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-[#1F2A2E]/10">
          <div className="w-9 h-9 rounded-xl bg-[#14575C]/10 text-[#14575C] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h2 id="settings-account-heading" className="font-display text-xl font-bold text-[#1F2A2E]">
              Account
            </h2>
            <p className="text-xs text-[#1F2A2E]/65">
              Password management and session controls.
            </p>
          </div>
        </div>

        {!authReady ? (
          <p className="text-sm text-[#1F2A2E]/65">Checking account status...</p>
        ) : !user ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-[#1F2A2E]/75 max-w-md leading-relaxed">
              Sign in or create an account to save trips privately across devices. Planning works without an account.
            </p>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onRequestAuth('login', 'Log in to manage your account settings.')}
                className="press-btn min-h-[42px] px-5 rounded-xl bg-[#14575C] hover:bg-[#0F4549] text-[#F6F0E4] text-sm font-semibold cursor-pointer transition-colors"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => onRequestAuth('signup', 'Create an account to save trips.')}
                className="press-btn min-h-[42px] px-4 rounded-xl bg-[#EDE3D2] hover:bg-[#E4DAC7] border border-[#1F2A2E]/18 text-[#1F2A2E] text-sm font-semibold cursor-pointer transition-colors"
              >
                Sign up
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Password Block */}
            <div className="space-y-4 pb-6 border-b border-[#1F2A2E]/10">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1F2A2E]">
                <KeyRound className="w-4 h-4 text-[#14575C]" />
                <span>Password</span>
              </div>

              {hasPasswordProvider ? (
                <form onSubmit={handlePasswordChange} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div className="space-y-1">
                      <label htmlFor="pw-current" className="block text-xs font-semibold text-[#1F2A2E]/75">
                        Current password
                      </label>
                      <input
                        id="pw-current"
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Current"
                        className="w-full min-h-[42px] px-3 rounded-xl bg-[#EDE3D2] border border-[#1F2A2E]/18 text-[#1F2A2E] text-sm focus:outline-none focus:border-[#14575C]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="pw-new" className="block text-xs font-semibold text-[#1F2A2E]/75">
                        New password
                      </label>
                      <input
                        id="pw-new"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="6+ characters"
                        className="w-full min-h-[42px] px-3 rounded-xl bg-[#EDE3D2] border border-[#1F2A2E]/18 text-[#1F2A2E] text-sm focus:outline-none focus:border-[#14575C]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="pw-confirm" className="block text-xs font-semibold text-[#1F2A2E]/75">
                        Confirm new
                      </label>
                      <input
                        id="pw-confirm"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repeat new"
                        className="w-full min-h-[42px] px-3 rounded-xl bg-[#EDE3D2] border border-[#1F2A2E]/18 text-[#1F2A2E] text-sm focus:outline-none focus:border-[#14575C]"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      disabled={pwSaving}
                      className="press-btn min-h-[40px] px-4 rounded-xl bg-[#14575C] hover:bg-[#0F4549] text-[#F6F0E4] text-sm font-semibold disabled:opacity-60 cursor-pointer"
                    >
                      {pwSaving ? 'Updating...' : 'Update password'}
                    </button>
                    <button
                      type="button"
                      disabled={pwSaving}
                      onClick={handleSendResetEmail}
                      className="press-btn min-h-[40px] px-4 rounded-xl bg-[#EDE3D2] hover:bg-[#E4DAC7] border border-[#1F2A2E]/15 text-[#1F2A2E] text-xs font-semibold cursor-pointer"
                    >
                      {resetSent ? 'Resend reset email' : 'Send reset email instead'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="rounded-xl bg-[#EDE3D2] border border-[#1F2A2E]/10 p-4 text-xs sm:text-sm text-[#1F2A2E]/75 leading-relaxed">
                  You signed in with Google. Manage your password directly in your Google Account settings.
                </div>
              )}

              {pwNotice && (
                <p
                  role="status"
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    pwNotice.type === 'ok' ? 'text-[#14575C]' : 'text-[#C4653F]'
                  }`}
                >
                  {pwNotice.type === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{pwNotice.text}</span>
                </p>
              )}
            </div>

            {/* Logout Block */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#1F2A2E]">Sign out</p>
                <p className="text-xs text-[#1F2A2E]/65">
                  Log out of {user.email} on this browser.
                </p>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="press-btn self-start sm:self-auto min-h-[42px] px-5 rounded-xl bg-[#EDE3D2] hover:bg-[#EFE0D5] border border-[#C4653F]/45 text-[#C4653F] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Log out</span>
              </button>
            </div>
          </div>
        )}
      </section>
    </motion.div>
  );
}
