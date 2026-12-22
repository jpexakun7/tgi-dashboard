import React, { useState, useEffect } from 'react';
import {
  Lock,
  X,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Mail,
  Clock,
  Loader2,
  Check,
} from 'lucide-react';
import { CompanyConfig, GoogleAdminAccount, GoogleAdminUser } from '../types';
import {
  verifyAdminLoginSecure,
  updateAdminPinSecure,
  syncAdminPinStatusFromSupabase,
  checkPinRateLimit,
  isOfficialAdminEmail,
  registerAllowedAdminEmails,
  getMappedAdminRoleByEmail,
  validatePasswordPolicy,
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
} from '../services/authSecurityService';

interface AdminPinAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (authenticatedAdmin?: GoogleAdminUser) => void;
  allowedAdmins?: GoogleAdminAccount[];
  companyConfig?: CompanyConfig;
  currentAdminUser?: GoogleAdminUser | null;
}

export const AdminPinAuthModal: React.FC<AdminPinAuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  allowedAdmins = [],
  companyConfig,
  currentAdminUser,
}) => {
  const effectiveAdmins =
    allowedAdmins.length > 0 ? allowedAdmins : companyConfig?.allowedGoogleAdmins || [];
  const activeAdmins = effectiveAdmins.filter(
    (a) => a.status === 'active' && isOfficialAdminEmail(a.email)
  );
  const [selectedEmail, setSelectedEmail] = useState<string>(
    currentAdminUser?.email && isOfficialAdminEmail(currentAdminUser.email)
      ? currentAdminUser.email
      : ''
  );
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingAuthStatus, setIsCheckingAuthStatus] = useState(true);
  const [isInitialSetup, setIsInitialSetup] = useState(false);
  const [lockoutSeconds, setLockoutSeconds] = useState<number>(0);

  const rateScope = `admin_pin::${(selectedEmail.trim() || 'default_admin').toLowerCase()}`;

  useEffect(() => {
    if (effectiveAdmins.length > 0) {
      registerAllowedAdminEmails(
        effectiveAdmins
          .filter((a) => a.status === 'active' && a.email)
          .map((a) => a.email),
        effectiveAdmins.map((a) => ({
          email: a.email,
          role: a.role,
          status: a.status,
        }))
      );
    }
  }, [effectiveAdmins]);

  useEffect(() => {
    let isMounted = true;
    if (isOpen) {
      const targetEmail =
        currentAdminUser?.email && isOfficialAdminEmail(currentAdminUser.email)
          ? currentAdminUser.email
          : '';
      setSelectedEmail(targetEmail);
      setPassword('');
      setConfirmPassword('');
      setError(null);
      setIsCheckingAuthStatus(true);
      const rate = checkPinRateLimit(
        `admin_pin::${(targetEmail.trim() || 'default_admin').toLowerCase()}`
      );
      setLockoutSeconds(rate.isLocked ? rate.remainingSeconds : 0);

      void syncAdminPinStatusFromSupabase(targetEmail || undefined)
        .then((res) => {
          if (!isMounted) return;
          setIsInitialSetup(!res.isConfigured);
        })
        .catch(() => {
          if (!isMounted) return;
          setIsInitialSetup(false);
        })
        .finally(() => {
          if (isMounted) {
            setIsCheckingAuthStatus(false);
          }
        });
    }
    return () => {
      isMounted = false;
    };
  }, [isOpen, currentAdminUser]);

  useEffect(() => {
    if (!isOpen || lockoutSeconds <= 0) return;
    const timer = setInterval(() => {
      const status = checkPinRateLimit(rateScope);
      if (!status.isLocked) {
        setLockoutSeconds(0);
        setError(null);
      } else {
        setLockoutSeconds(status.remainingSeconds);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, lockoutSeconds, rateScope]);

  if (!isOpen) return null;

  const matchedAdmin = activeAdmins.find(
    (a) => a.email.toLowerCase() === selectedEmail.trim().toLowerCase()
  );

  const policyCheck = validatePasswordPolicy(password.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutSeconds > 0) return;
    setError(null);

    const trimmedEmail = selectedEmail.trim().toLowerCase();
    const trimmedSecret = password.trim();

    if (!trimmedEmail || !isOfficialAdminEmail(trimmedEmail)) {
      setError('Hanya email Admin resmi terdaftar yang diizinkan mengakses Panel Admin.');
      return;
    }

    if (!trimmedSecret) {
      setError('Masukkan Kata Sandi Admin terlebih dahulu.');
      return;
    }

    const resolvedRole =
      matchedAdmin?.role || getMappedAdminRoleByEmail(trimmedEmail) || 'Super Admin';

    setIsSubmitting(true);
    try {
      if (isInitialSetup) {
        const policy = validatePasswordPolicy(trimmedSecret);
        if (!policy.valid) {
          setError(policy.message);
          setIsSubmitting(false);
          return;
        }
        if (trimmedSecret !== confirmPassword.trim()) {
          setError('Konfirmasi Kata Sandi tidak cocok.');
          setIsSubmitting(false);
          return;
        }

        const saveRes = await updateAdminPinSecure(trimmedEmail, resolvedRole, trimmedSecret, {
          isMasterUpdate: true,
        });
        if (!saveRes.success) {
          setError(saveRes.message || 'Gagal menyimpan Kata Sandi baru.');
          setIsSubmitting(false);
          return;
        }
      }

      const verifyRes = await verifyAdminLoginSecure(trimmedEmail, trimmedSecret, resolvedRole);

      if (verifyRes.authenticated) {
        const adminProfile: GoogleAdminUser = {
          id: matchedAdmin?.id || `admin-${Date.now()}`,
          email: trimmedEmail,
          name: matchedAdmin?.name || 'Administrator PT Lupyta Maju Perkasa',
          picture:
            matchedAdmin?.avatarUrl ||
            `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(trimmedEmail)}`,
          role: verifyRes.role || resolvedRole,
          lastLogin: new Date().toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          phone: matchedAdmin?.phone,
        };
        onSuccess(adminProfile);
        onClose();
        return;
      }

      if (verifyRes.isLockedOut && verifyRes.remainingSeconds) {
        setLockoutSeconds(verifyRes.remainingSeconds);
      }

      if (verifyRes.requiresInitialSetup) {
        setIsInitialSetup(true);
        setError(verifyRes.message || null);
        return;
      }

      setError(verifyRes.message || 'Kata Sandi Admin salah.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm overflow-x-hidden">
      <div className="w-full max-w-md bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4 text-amber-400" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-white truncate">
                Otorisasi Mode Admin HR / Finance
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                PT Lupyta Maju Perkasa • Verifikasi Kata Sandi Terenkripsi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isCheckingAuthStatus ? (
          <div className="p-8 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center">
              <Loader2 className="w-5 h-5 text-amber-600 animate-spin" />
            </div>
            <div className="text-xs sm:text-sm font-bold text-slate-800">
              Memeriksa Status Kata Sandi Admin...
            </div>
            <p className="text-[11px] text-slate-500 max-w-xs">
              Menghubungkan ke database Cloud Supabase untuk memastikan status kredensial Admin terbaru.
            </p>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {lockoutSeconds > 0 && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800">
              <Clock className="w-4 h-4 text-rose-600 shrink-0 mt-0.5 animate-pulse" />
              <div>
                <div className="font-bold">Akses Dikunci Sementara (5 Menit)</div>
                <p className="text-[11px] mt-0.5">
                  Salah memasukkan Kata Sandi 5x berturut-turut. Coba lagi dalam{' '}
                  <strong className="font-mono">{formatCountdown(lockoutSeconds)}</strong>.
                </p>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Email Administrator Resmi
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                inputMode="email"
                maxLength={120}
                disabled={lockoutSeconds > 0}
                value={selectedEmail}
                onChange={(e) => {
                  const val = e.target.value.slice(0, 120);
                  setSelectedEmail(val);
                  setError(null);
                  const rate = checkPinRateLimit(
                    `admin_pin::${(val.trim() || 'default_admin').toLowerCase()}`
                  );
                  setLockoutSeconds(rate.isLocked ? rate.remainingSeconds : 0);
                }}
                placeholder="Masukkan Email Administrator"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                {isInitialSetup
                  ? 'Buat Kata Sandi Admin Baru'
                  : 'Kata Sandi Admin'}
              </label>
              <span className="text-[10px] text-slate-500">
                Min. {PASSWORD_MIN_LENGTH} kar (Huruf+Angka+Simbol)
              </span>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                maxLength={PASSWORD_MAX_LENGTH}
                disabled={lockoutSeconds > 0}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value.slice(0, PASSWORD_MAX_LENGTH));
                  setError(null);
                }}
                placeholder={isInitialSetup ? 'Contoh: Admin@2026!' : 'Masukkan Kata Sandi Admin'}
                autoComplete={isInitialSetup ? 'new-password' : 'current-password'}
                autoFocus
                className="w-full pl-4 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {isInitialSetup && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px]">
                <span className={`flex items-center gap-1 ${policyCheck.checks.minLength ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                  <Check className="w-3.5 h-3.5 shrink-0" /> Min. {PASSWORD_MIN_LENGTH} karakter
                </span>
                <span className={`flex items-center gap-1 ${policyCheck.checks.hasLetter ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                  <Check className="w-3.5 h-3.5 shrink-0" /> Huruf (A-Z / a-z)
                </span>
                <span className={`flex items-center gap-1 ${policyCheck.checks.hasNumber ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                  <Check className="w-3.5 h-3.5 shrink-0" /> Angka (0-9)
                </span>
                <span className={`flex items-center gap-1 ${policyCheck.checks.hasSymbol ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                  <Check className="w-3.5 h-3.5 shrink-0" /> Simbol (!@#$%^&*)
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Konfirmasi Kata Sandi Baru
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  maxLength={PASSWORD_MAX_LENGTH}
                  disabled={lockoutSeconds > 0}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value.slice(0, PASSWORD_MAX_LENGTH));
                    setError(null);
                  }}
                  placeholder="Ulangi Kata Sandi baru"
                  autoComplete="new-password"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-50"
                />
                <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2.5 mt-2">
                  Kata Sandi Admin di-hash secara kriptografis (PBKDF2 / Supabase RPC) sebelum disimpan ke database.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-100"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting || lockoutSeconds > 0}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-neutral-950 text-xs font-bold flex items-center gap-1.5 shadow-md disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {lockoutSeconds > 0
                  ? `Terkunci (${formatCountdown(lockoutSeconds)})`
                  : isSubmitting
                  ? 'Memverifikasi...'
                  : isInitialSetup
                  ? 'Simpan Kata Sandi & Masuk'
                  : 'Verifikasi Akses'}
              </span>
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
};

