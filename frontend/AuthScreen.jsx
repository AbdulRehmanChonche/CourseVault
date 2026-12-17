import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck
} from 'lucide-react';

function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: '', tone: '' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 1, label: 'Weak — add length & variety', tone: 'weak' };
  if (score === 2) return { score: 2, label: 'Fair — add numbers or symbols', tone: 'fair' };
  if (score === 3) return { score: 3, label: 'Good password', tone: 'good' };
  return { score: 4, label: 'Strong password', tone: 'strong' };
}

export default function AuthScreen({ onLogin, toast, api }) {
  const [mode, setMode] = useState(() => (new URLSearchParams(window.location.search).has('resetToken') ? 'reset' : 'login'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [token, setToken] = useState(() => new URLSearchParams(window.location.search).get('resetToken') || '');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [devToken, setDevToken] = useState('');
  const [copied, setCopied] = useState(false);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuccessMsg('');
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const heading = mode === 'login'
    ? 'Sign in to CourseVault'
    : mode === 'request'
      ? 'Reset your password'
      : 'Choose a new password';

  const sub = mode === 'login'
    ? 'Sign in with your administrator-assigned account to access course notes, study materials, and doubts.'
    : mode === 'request'
      ? 'Enter your registered email address to generate a one-time password reset token.'
      : 'Paste your reset token below and choose a strong new password (at least 8 characters).';

  const copyToken = async () => {
    if (!devToken) return;
    try {
      await navigator.clipboard.writeText(devToken);
      setCopied(true);
      toast('Reset token copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast('Copy failed — please select and copy the token manually');
    }
  };

  const useDevToken = () => {
    setToken(devToken);
    switchMode('reset');
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (mode !== 'reset' && !/^[^\s@]+@kletech\.ac\.in$/i.test(email.trim())) {
      setError('Only @kletech.ac.in email addresses are allowed (example@kletech.ac.in).');
      return;
    }

    if (mode === 'reset') {
      if (token.trim().length < 32) {
        setError('Please enter a valid reset token.');
        return;
      }
      if (password.length < 8) {
        setError('New password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('New passwords do not match.');
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        await onLogin(email, password);
      } else if (mode === 'request') {
        const d = await api('/api/auth/password-reset/request', { method: 'POST', body: JSON.stringify({ email }) });
        setDevToken(d.developmentToken || '');
        setSuccessMsg(d.message || 'If that account exists, reset instructions have been sent.');
        toast(d.message);
      } else {
        await api('/api/auth/password-reset/confirm', { method: 'POST', body: JSON.stringify({ token: token.trim(), password }) });
        toast('Password updated. Sign in with your new password.');
        setDevToken('');
        setToken('');
        switchMode('login');
        setSuccessMsg('Your password has been updated. You can now sign in.');
      }
    } catch (x) {
      setError(x.message);
    } finally {
      setBusy(false);
    }
  };

  const action = busy
    ? 'Please wait…'
    : mode === 'login'
      ? 'Sign in'
      : mode === 'request'
        ? 'Generate reset token'
        : 'Update password';

  const strength = mode === 'reset' ? getPasswordStrength(password) : null;
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

  return (
    <div className="auth-screen">
      <div className="auth-card" key={mode}>
        <div className="auth-top-row">
          <div className="brand"><i><BookOpen size={20} /></i>course<span>vault</span></div>
          <span className={`auth-mode-badge ${mode !== 'login' ? 'is-reset' : ''}`}>
            {mode === 'login' ? <Lock size={12} /> : <KeyRound size={12} />}
            {mode === 'login' ? 'Portal Access' : 'Account Recovery'}
          </span>
        </div>

        {mode !== 'login' && (
          <div className="auth-stepper" aria-label="Password reset steps">
            <button
              type="button"
              className={`auth-step ${mode === 'request' ? 'active' : 'done'}`}
              onClick={() => switchMode('request')}
            >
              <span className="step-num">{mode === 'reset' ? <Check size={11} /> : '1'}</span>
              <span>Request token</span>
            </button>
            <span className="step-divider" />
            <button
              type="button"
              className={`auth-step ${mode === 'reset' ? 'active' : ''}`}
              onClick={() => switchMode('reset')}
            >
              <span className="step-num">2</span>
              <span>New password</span>
            </button>
          </div>
        )}

        <p className="auth-kicker">ACADEMIC KNOWLEDGE REPOSITORY</p>
        <h1>{heading}</h1>
        <p className="auth-sub">{sub}</p>

        <form onSubmit={submit} className="auth-form">
          {mode !== 'reset' && (
            <label className="auth-field">
              <div className="field-label-row">
                <span className="field-label">Email address</span>
                <span className="field-hint-pill">@kletech.ac.in</span>
              </div>
              <div className="input-wrap">
                <Mail size={15} className="input-icon" />
                <input
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@kletech.ac.in"
                  required
                />
              </div>
            </label>
          )}

          {mode === 'login' && (
            <label className="auth-field">
              <div className="field-label-row">
                <span className="field-label">Password</span>
                <button type="button" className="inline-link" onClick={() => switchMode('request')}>
                  Forgot password?
                </button>
              </div>
              <div className="input-wrap has-toggle">
                <Lock size={15} className="input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  className="pw-toggle"
                  onClick={() => setShowPassword(v => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </label>
          )}

          {mode === 'reset' && (
            <>
              <label className="auth-field">
                <span className="field-label">Reset token</span>
                <div className="input-wrap">
                  <KeyRound size={15} className="input-icon" />
                  <input
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder="Paste your one-time reset token"
                    className="mono-input"
                    required
                  />
                </div>
              </label>

              <label className="auth-field">
                <div className="field-label-row">
                  <span className="field-label">New password</span>
                  <span className="field-hint-pill">Min 8 characters</span>
                </div>
                <div className="input-wrap has-toggle">
                  <Lock size={15} className="input-icon" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    className="pw-toggle"
                    onClick={() => setShowPassword(v => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {password && (
                  <div className="pw-strength">
                    <div className="pw-bars" aria-hidden="true">
                      {[1, 2, 3, 4].map(n => (
                        <span key={n} className={strength.score >= n ? `filled ${strength.tone}` : ''} />
                      ))}
                    </div>
                    <span className={`pw-label ${strength.tone}`}>{strength.label}</span>
                  </div>
                )}
              </label>

              <label className="auth-field">
                <span className="field-label">Confirm new password</span>
                <div className="input-wrap has-toggle">
                  <Lock size={15} className="input-icon" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    className="pw-toggle"
                    onClick={() => setShowConfirmPassword(v => !v)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {confirmPassword && (
                  <span className={`pw-match ${passwordsMatch ? 'ok' : 'bad'}`}>
                    {passwordsMatch ? '✓ Passwords match' : '✕ Passwords do not match'}
                  </span>
                )}
              </label>
            </>
          )}

          {error && (
            <div className="form-alert error" role="alert">
              <AlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}

          {successMsg && !devToken && (
            <div className="form-alert success" role="status">
              <CheckCircle2 size={15} />
              <span>{successMsg}</span>
            </div>
          )}

          {devToken && mode === 'request' && (
            <div className="reset-token-card">
              <div className="reset-token-head">
                <CheckCircle2 size={15} />
                <span>Reset token generated</span>
              </div>
              <p className="reset-token-sub">Copy this one-time token or continue directly to set your new password.</p>
              <div className="reset-token-box">
                <code>{devToken}</code>
                <button type="button" className="copy-btn" onClick={copyToken} title="Copy token">
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <button type="button" className="secondary full" onClick={useDevToken}>
                <span>Continue with this token</span>
                <ArrowRight size={14} />
              </button>
            </div>
          )}

          <button className="primary full auth-submit" disabled={busy}>
            <span>{action}</span>
            {!busy && <ArrowRight size={14} />}
          </button>
        </form>

        <div className="auth-policy-note">
          <ShieldCheck size={15} />
          <span>Accounts and roles (Student/Staff) are provisioned exclusively by the system administrator.</span>
        </div>

        <div className="auth-footer-links">
          {mode === 'request' && (
            <button type="button" className="linkbtn" onClick={() => switchMode('reset')}>
              I already have a reset token
            </button>
          )}
          {mode !== 'login' && (
            <button type="button" className="linkbtn" onClick={() => switchMode('login')}>
              <ArrowLeft size={13} />
              <span>Back to sign in</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
