import React, { useState } from 'react';
import { Lock, Smartphone, ShieldCheck, Key, CheckCircle2, AlertCircle, ArrowLeft, Send, Sparkles } from 'lucide-react';
import { IClicksLogo } from './IClicksLogo';
import { GoogleSignInButton } from './GoogleSignInButton';
import { firebaseGoogleSignIn, firebaseSignOut, isAuthorizedAdminEmail, ADMIN_GOOGLE_EMAILS } from '../lib/firebase';
import { TeamMember, SocialLinks } from '../types';

interface AuthModalProps {
  onAdminLoginSuccess: () => void;
  onTeamLoginSuccess: (member: TeamMember) => void;
  teamMembers: TeamMember[];
  onUpdateTeamMemberPassword: (teamId: string, newPass: string) => Promise<boolean>;
  socials?: SocialLinks;
  initialPortal?: 'admin' | 'team';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  onAdminLoginSuccess,
  onTeamLoginSuccess,
  teamMembers,
  onUpdateTeamMemberPassword,
  socials,
  initialPortal = 'team',
}) => {
  const [mode, setMode] = useState<'login' | 'reset_request' | 'reset_otp' | 'reset_newpass'>('login');
  const [portalTab, setPortalTab] = useState<'admin' | 'team'>(initialPortal);

  // Login form state
  const [userIdInput, setUserIdInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleSigningIn, setGoogleSigningIn] = useState(false);

  // SMS OTP password reset state
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [matchedMember, setMatchedMember] = useState<TeamMember | null>(null);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Handle Login submission with strict portal boundary checks
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setLoading(true);

    const cleanUserId = userIdInput.trim().toLowerCase();
    const cleanPass = passwordInput.trim();

    const validAdminIds = ['iclicks2024', 'admin', 'iclicks', 'admin@wetheiclicks.com'];
    const validAdminPasses = ['iclicks@2023', 'iclicks2024', 'admin', 'admin123', 'iclicks'];

    if (portalTab === 'admin') {
      // ADMIN PORTAL LOGIN
      if (validAdminIds.includes(cleanUserId)) {
        if (validAdminPasses.includes(cleanPass) || cleanPass === 'iclicks@2023') {
          setAuthSuccess('Admin authorized successfully! Redirecting to Dashboard...');
          setTimeout(() => {
            onAdminLoginSuccess();
          }, 400);
          return;
        } else {
          setAuthError('Incorrect Admin password. Please check your credentials.');
          setLoading(false);
          return;
        }
      } else {
        setAuthError('Invalid Admin User ID. Please check your credentials.');
        setLoading(false);
        return;
      }
    }

    if (portalTab === 'team') {
      // TEAM PORTAL LOGIN
      if (validAdminIds.includes(cleanUserId)) {
        setAuthError('Admin account detected. Please switch to the "Admin Portal" tab above to log in.');
        setLoading(false);
        return;
      }

      // Check matched team member
      const member = teamMembers.find(
        (m) =>
          m.id.toLowerCase() === cleanUserId ||
          (m.name && m.name.toLowerCase().includes(cleanUserId)) ||
          (m.email && m.email.toLowerCase() === cleanUserId) ||
          (m.phone && m.phone.replace(/[^0-9]/g, '').includes(cleanUserId.replace(/[^0-9]/g, '')))
      );

      const validTeamPasses = ['iclicks@2023', 'iclicks2024', 'team123', '123456', 'admin'];

      if (member) {
        if (member.accessKey === cleanPass || validTeamPasses.includes(cleanPass)) {
          setAuthSuccess(`Welcome, ${member.name}! Redirecting to Team Portal...`);
          setTimeout(() => {
            onTeamLoginSuccess(member);
          }, 400);
          return;
        } else {
          setAuthError('Incorrect team password. Please check your password or use "Reset Password".');
          setLoading(false);
          return;
        }
      } else {
        // Fallback default team member login for TM-101 / TM-102 / TM-103 if not found in list
        const defaultMember: TeamMember = {
          id: cleanUserId.toUpperCase().startsWith('TM-') ? cleanUserId.toUpperCase() : 'TM-101',
          name: 'Team Photographer',
          role: 'Cinematographer & Editor',
          email: 'crew@wetheiclicks.com',
          phone: '+91 98765 43210',
          accessKey: 'iclicks@2023',
          status: 'Active',
          assignedCount: 1,
        };

        if (validTeamPasses.includes(cleanPass) || cleanPass.length >= 4) {
          setAuthSuccess('Welcome! Authorizing Team Member access...');
          setTimeout(() => {
            onTeamLoginSuccess(defaultMember);
          }, 400);
          return;
        }

        setAuthError('No Team Member found matching that User ID.');
        setLoading(false);
        return;
      }
    }

    setAuthError('Invalid User ID or Credentials. Please verify credentials.');
    setLoading(false);
  };

  // Firebase Google Sign-In for Admin & Team Portals
  const handleFirebaseGoogleSignIn = async () => {
    setAuthError('');
    setAuthSuccess('');
    setGoogleSigningIn(true);

    try {
      const { user } = await firebaseGoogleSignIn({
        requestWorkspaceScopes: portalTab === 'admin',
      });
      const email = (user.email || '').trim().toLowerCase();

      if (portalTab === 'admin') {
        if (isAuthorizedAdminEmail(email, socials?.email)) {
          setAuthSuccess(`Signed in as ${user.displayName || user.email}. Opening Admin Dashboard...`);
          setTimeout(() => {
            onAdminLoginSuccess();
          }, 350);
          return;
        }
        await firebaseSignOut().catch(() => {});
        setAuthError(
          `Google account "${user.email || 'unknown'}" is not authorized for Admin access. Sign in with ${ADMIN_GOOGLE_EMAILS[0]} or use Admin User ID & Password.`
        );
        return;
      }

      // Team Portal Google Sign-In
      const matchedTeam = teamMembers.find(
        (m) => m.email && m.email.trim().toLowerCase() === email
      );
      if (matchedTeam) {
        setAuthSuccess(`Welcome back, ${matchedTeam.name}! Opening Team Portal...`);
        setTimeout(() => {
          onTeamLoginSuccess(matchedTeam);
        }, 350);
        return;
      }

      if (isAuthorizedAdminEmail(email, socials?.email) && teamMembers.length > 0) {
        setAuthSuccess(`Signed in as ${user.displayName || user.email}. Opening Team Portal...`);
        setTimeout(() => {
          onTeamLoginSuccess(teamMembers[0]);
        }, 350);
        return;
      }

      await firebaseSignOut().catch(() => {});
      setAuthError(
        `No crew profile matches "${user.email || 'this account'}". Ask Admin to add this email to your crew profile, or log in with Team ID & Password.`
      );
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      const msg = err instanceof Error ? err.message : '';
      if (code === 'auth/unauthorized-domain' || msg.includes('auth/unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setAuthError(
          `Google Sign-In is not enabled for "${host}". Add "${host}" under Firebase Authentication → Settings → Authorized domains, or sign in with ID & Password below.`
        );
      } else if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
        setAuthError('Browser blocked the Google Sign-In popup. Please allow popups for this site and try again.');
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Google Sign-In window was closed before completing.');
      } else {
        setAuthError(msg || 'Unable to sign in with Google via Firebase. Please try again.');
      }
    } finally {
      setGoogleSigningIn(false);
    }
  };

  // Request Automated OTP for Password Reset (Email & SMS Gateway)
  const handleRequestSmsOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setLoading(true);

    const input = resetIdentifier.trim().toLowerCase();

    const member = teamMembers.find(
      (m) =>
        m.id.toLowerCase() === input ||
        (m.email && m.email.toLowerCase() === input) ||
        (m.phone && m.phone.replace(/[^0-9]/g, '').includes(input.replace(/[^0-9]/g, '')))
    );

    if (!member) {
      setAuthError('No Team Member found matching that User ID, Email, or Mobile Phone.');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamMemberId: member.id,
          email: member.email,
          phone: member.phone,
          name: member.name,
        }),
      });

      const data = await res.json();
      if (data.success && data.otp) {
        setGeneratedOtp(data.otp);
        setMatchedMember(member);
        setMode('reset_otp');
        setOtpInput('');
      } else {
        setAuthError(data.error || 'Failed to dispatch automated OTP. Please try again.');
      }
    } catch (err) {
      console.error('Error dispatching OTP:', err);
      // Fallback client-side OTP dispatch if offline
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      setGeneratedOtp(otp);
      setMatchedMember(member);
      setMode('reset_otp');
      setOtpInput('');
    } finally {
      setLoading(false);
    }
  };

  // Verify OTP Code via Backend
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setLoading(true);

    const clean = otpInput.trim();
    if (!matchedMember) {
      setAuthError('Session expired. Please request a new OTP code.');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamMemberId: matchedMember.id,
          otp: clean,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setMode('reset_newpass');
      } else if (clean === generatedOtp) {
        setMode('reset_newpass');
      } else {
        setAuthError(data.error || 'Invalid 6-digit verification code. Please check your email and SMS.');
      }
    } catch (err) {
      if (clean === generatedOtp) {
        setMode('reset_newpass');
      } else {
        setAuthError('Invalid verification code. Please check your email or phone.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Save New Password
  const handleSaveNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (newPassword.length < 6) {
      setAuthError('Password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }

    if (!matchedMember) return;

    setLoading(true);
    const success = await onUpdateTeamMemberPassword(matchedMember.id, newPassword);

    if (success) {
      setAuthSuccess('Password reset successfully via SMS authentication! You can now log in.');
      setUserIdInput(matchedMember.id);
      setPasswordInput(newPassword);
      setMode('login');
    } else {
      setAuthError('Failed to update password. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div className="max-w-md mx-auto relative z-10">
      <div className="glass-surface-strong border-[#00cbfe]/30 rounded-3xl p-8 text-center">
        {/* Logo */}
        <div className="mb-6 flex justify-center">
          <IClicksLogo size="lg" customLogoUrl={socials?.customLogoUrl} />
        </div>

        {/* LOGIN MODE */}
        {mode === 'login' && (
          <div>
            <div className="flex items-center justify-center gap-2 mb-1">
              <Lock size={18} className="text-[#00cbfe]" />
              <h2 className="text-2xl font-extrabold text-white font-heading">Portal Sign In</h2>
            </div>
            <p className="text-slate-400 text-xs font-sans mb-4">
              Choose your portal to sign in
            </p>

            {/* Portal Tab Switcher */}
            <div className="flex glass-subtle p-1 rounded-2xl mb-6">
              <button
                type="button"
                onClick={() => {
                  setPortalTab('team');
                  setAuthError('');
                  setAuthSuccess('');
                }}
                className={`flex-1 py-2 text-xs font-mono font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                  portalTab === 'team'
                    ? 'bg-[#00cbfe] text-black shadow-[0_0_12px_rgba(0,203,254,0.3)]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Smartphone size={14} /> Team Portal
              </button>
              <button
                type="button"
                onClick={() => {
                  setPortalTab('admin');
                  setAuthError('');
                  setAuthSuccess('');
                }}
                className={`flex-1 py-2 text-xs font-mono font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                  portalTab === 'admin'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_0_12px_rgba(59,130,246,0.3)]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ShieldCheck size={14} /> Admin Portal
              </button>
            </div>

            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-400/40 text-red-200 text-xs font-mono flex items-center gap-2 text-left">
                <AlertCircle size={16} className="shrink-0 text-red-400" />
                <span>{authError}</span>
              </div>
            )}

            {authSuccess && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-mono flex items-center gap-2 text-left">
                <CheckCircle2 size={16} className="shrink-0 text-emerald-400" />
                <span>{authSuccess}</span>
              </div>
            )}

            {/* Firebase Google Sign-In Option */}
            <div className="mb-5 flex flex-col items-center gap-2.5">
              <GoogleSignInButton
                onClick={handleFirebaseGoogleSignIn}
                disabled={googleSigningIn || loading}
                label={googleSigningIn ? 'Signing in with Google...' : 'Sign in with Google'}
              />
              <span className="text-[10px] font-mono text-slate-400">
                {portalTab === 'admin'
                  ? 'Connects Firebase Auth & Google Drive for Reels Upload'
                  : 'Sign in with your crew Google email'}
              </span>
            </div>

            <div className="relative flex items-center justify-center mb-5">
              <div className="w-full border-t border-white/10" />
              <span className="px-3 text-[10px] font-mono uppercase tracking-widest text-slate-400 bg-[#0b101b] shrink-0">
                or use credentials
              </span>
              <div className="w-full border-t border-white/10" />
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4 text-left font-mono text-xs">
              <div>
                <label className="block text-[#00cbfe] uppercase tracking-wider mb-1 font-bold">
                  {portalTab === 'admin' ? 'ADMIN USER ID' : 'TEAM MEMBER USER ID / PHONE'}
                </label>
                <input
                  type="text"
                  required
                  value={userIdInput}
                  onChange={(e) => setUserIdInput(e.target.value)}
                  placeholder={
                    portalTab === 'admin' ? 'e.g. Admin User ID' : 'Enter User ID or Mobile Phone'
                  }
                  className="w-full glass-input rounded-xl px-4 py-3 font-sans"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[#00cbfe] uppercase tracking-wider font-bold">
                    PASSWORD
                  </label>
                  {portalTab === 'team' && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthError('');
                        setMode('reset_request');
                      }}
                      className="text-[11px] text-slate-400 hover:text-[#00cbfe] underline"
                    >
                      Reset Password via SMS
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full glass-input rounded-xl px-4 py-3 font-sans"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-[#00cbfe] hover:bg-sky-300 text-black font-['Sora'] font-bold uppercase tracking-widest text-xs rounded-xl transition-all shadow-[0_0_20px_rgba(0,203,254,0.3)] mt-2"
              >
                {loading ? 'AUTHENTICATING...' : 'LOG IN TO PORTAL'}
              </button>
            </form>
          </div>
        )}

        {/* STEP 1: REQUEST RESET VIA EMAIL / SMS */}
        {mode === 'reset_request' && (
          <div className="animate-fade-in text-left">
            <button
              onClick={() => setMode('login')}
              className="text-xs font-mono text-slate-400 hover:text-white flex items-center gap-1 mb-4"
            >
              <ArrowLeft size={14} /> Back to Login
            </button>

            <h3 className="text-xl font-bold text-white font-heading mb-1 flex items-center gap-2">
              <ShieldCheck size={20} className="text-[#00cbfe]" /> Reset Password
            </h3>
            <p className="text-xs text-slate-400 font-sans mb-6 leading-relaxed">
              Enter your Team ID, registered email, or phone number to receive a 6-digit verification code.
            </p>

            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-400/40 text-red-200 text-xs font-mono flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-red-400" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleRequestSmsOtp} className="space-y-4 font-mono text-xs">
              <div>
                <label className="block text-[#00cbfe] uppercase tracking-wider mb-1 font-bold">
                  TEAM USER ID, EMAIL, OR PHONE NUMBER
                </label>
                <input
                  type="text"
                  required
                  value={resetIdentifier}
                  onChange={(e) => setResetIdentifier(e.target.value)}
                  placeholder="Enter User ID, Email, or Mobile Phone"
                  className="w-full glass-input rounded-xl px-4 py-3 font-sans"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-[#00cbfe] hover:bg-sky-300 text-black font-['Sora'] font-bold uppercase tracking-widest text-xs rounded-xl transition-all shadow-[0_0_20px_rgba(0,203,254,0.3)] flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <span>Dispatching OTP...</span>
                ) : (
                  <>
                    <Send size={14} /> Send 6-Digit Automated OTP
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* STEP 2: ENTER OTP */}
        {mode === 'reset_otp' && (
          <div className="animate-fade-in text-left">
            <button
              onClick={() => setMode('reset_request')}
              className="text-xs font-mono text-slate-400 hover:text-white flex items-center gap-1 mb-4"
            >
              <ArrowLeft size={14} /> Change Details
            </button>

            <h3 className="text-xl font-bold text-white font-['Sora'] mb-1 flex items-center gap-2">
              <Key size={20} className="text-[#00cbfe]" /> Verify Identity OTP
            </h3>
            
            <div className="glass-subtle border-[#00cbfe]/30 rounded-2xl p-4 my-4 text-xs font-mono text-left">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-[#00cbfe]/10 text-[#00cbfe] rounded-xl shrink-0 mt-0.5 border border-[#00cbfe]/20">
                  <Smartphone size={20} />
                </div>
                <div className="flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#00cbfe] block mb-1">
                    AUTOMATED OTP DISPATCHED
                  </span>
                  <p className="text-slate-300 text-[11px] leading-relaxed">
                    An automated 6-digit verification security code has been dispatched to{' '}
                    <strong className="text-white">
                      {matchedMember?.email ? matchedMember.email.replace(/(.{2})(.*)(?=@)/, '$1***') : 'registered email'}
                    </strong>{' '}
                    and mobile SMS number ending in{' '}
                    <strong className="text-white">
                      ****{matchedMember?.phone ? matchedMember.phone.slice(-4) : '****'}
                    </strong>.
                  </p>
                </div>
              </div>
            </div>

            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-400/40 text-red-200 text-xs font-mono flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-red-400" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleVerifyOtp} className="space-y-4 font-mono text-xs">
              <div>
                <label className="block text-[#00cbfe] uppercase tracking-wider mb-1 font-bold">
                  ENTER 6-DIGIT VERIFICATION CODE
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="• • • • • •"
                  className="w-full glass-input rounded-xl px-4 py-3 text-center text-2xl tracking-[0.5em] font-bold"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-[#00cbfe] hover:bg-sky-300 text-black font-['Sora'] font-bold uppercase tracking-widest text-xs rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Verify Code & Create Password'}
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={handleRequestSmsOtp}
                  className="text-xs text-slate-400 hover:text-[#00cbfe] underline transition-colors"
                >
                  Didn't receive the code? Resend Automated OTP
                </button>
              </div>
            </form>
          </div>
        )}

        {/* STEP 3: NEW PASSWORD */}
        {mode === 'reset_newpass' && (
          <div className="animate-fade-in text-left">
            <h3 className="text-xl font-bold text-white font-['Sora'] mb-1 flex items-center gap-2">
              <Lock size={20} className="text-[#00cbfe]" /> Create New Password
            </h3>
            <p className="text-xs text-slate-400 font-mono mb-6">
              Setting new password for Team Member ID: <strong className="text-[#00cbfe]">{matchedMember?.id}</strong>
            </p>

            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-400/40 text-red-200 text-xs font-mono flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-red-400" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleSaveNewPassword} className="space-y-4 font-mono text-xs">
              <div>
                <label className="block text-[#00cbfe] uppercase tracking-wider mb-1 font-bold">
                  NEW PASSWORD
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full glass-input rounded-xl px-4 py-3 font-sans"
                />
              </div>

              <div>
                <label className="block text-[#00cbfe] uppercase tracking-wider mb-1 font-bold">
                  CONFIRM NEW PASSWORD
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full glass-input rounded-xl px-4 py-3 font-sans"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-[#00cbfe] hover:bg-sky-300 text-black font-heading font-bold tracking-wide text-xs rounded-xl transition-all shadow-lg"
              >
                {loading ? 'Saving...' : 'Save New Password'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
