import React, { useState, useEffect } from 'react';
import {
  Lock,
  KeyRound,
  Shield,
  UserCheck,
  Save,
  Eye,
  EyeOff,
  Search,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  Copy,
  Check,
  Database,
  X,
  ShieldCheck,
} from 'lucide-react';
import {
  CompanyConfig,
  Employee,
  GoogleAdminAccount,
  ActivityActionType,
  ActivityCategory,
} from '../types';
import {
  updateAdminPinSecure,
  updateEmployeePinSecure,
  getCloudAdminPinHashMap,
  syncAdminPinStatusFromSupabase,
  hasConfiguredAdminPasswordForEmail,
  validatePasswordPolicy,
  generateStrongPassword,
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
} from '../services/authSecurityService';

interface PinManagementPanelProps {
  companyConfig: CompanyConfig;
  onUpdateConfig: (newConfig: CompanyConfig) => void;
  employees: Employee[];
  onUpdateEmployee?: (updatedEmp: Employee) => void;
  onLogAudit?: (
    actionType: ActivityActionType,
    category: ActivityCategory,
    description: string,
    meta?: any
  ) => void;
}

interface GeneratedCredentialEntry {
  id: string;
  fullName: string;
  nik: string;
  department: string;
  tempPassword: string;
}

export const PinManagementPanel: React.FC<PinManagementPanelProps> = ({
  companyConfig,
  onUpdateConfig,
  employees,
  onUpdateEmployee,
  onLogAudit,
}) => {
  const [masterAdminPassword, setMasterAdminPassword] = useState('');
  const [requirePinForWebAccess, setRequirePinForWebAccess] = useState(
    companyConfig.securitySettings?.requirePinForWebAccess ?? true
  );
  const [requirePinForAdminMode, setRequirePinForAdminMode] = useState(
    companyConfig.securitySettings?.requirePinForAdminMode ?? true
  );

  // Per-Admin password edits state: { [adminId]: newPasswordString }
  const [adminPasswords, setAdminPasswords] = useState<Record<string, string>>({});

  // Per-Employee password edits state: { [employeeId]: newPasswordString }
  const [employeePasswords, setEmployeePasswords] = useState<Record<string, string>>({});

  const [showAllPasswords, setShowAllPasswords] = useState(false);
  const [searchEmp, setSearchEmp] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSavingAdmin, setIsSavingAdmin] = useState(false);
  const [isSavingEmployees, setIsSavingEmployees] = useState(false);

  // One-time in-memory modal for batch-generated strong employee passwords
  const [generatedBatchModal, setGeneratedBatchModal] = useState<GeneratedCredentialEntry[] | null>(
    null
  );

  useEffect(() => {
    setRequirePinForWebAccess(companyConfig.securitySettings?.requirePinForWebAccess ?? true);
    setRequirePinForAdminMode(companyConfig.securitySettings?.requirePinForAdminMode ?? true);

    const initAdminPwds: Record<string, string> = {};
    (companyConfig.allowedGoogleAdmins || []).forEach((adm) => {
      initAdminPwds[adm.id] = '';
    });
    setAdminPasswords(initAdminPwds);
  }, [companyConfig]);

  useEffect(() => {
    void syncAdminPinStatusFromSupabase();
  }, []);

  useEffect(() => {
    const initEmpPwds: Record<string, string> = {};
    employees.forEach((emp) => {
      initEmpPwds[emp.id] = '';
    });
    setEmployeePasswords(initEmpPwds);
  }, [employees]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleCopyText = (id: string, val: string) => {
    if (!val || val === '••••') return;
    void navigator.clipboard?.writeText(val);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Save Master Admin Password & Per-Admin Account Passwords securely via PBKDF2 + Supabase RPC
  const handleSaveAdminPasswordConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedMasterPassword = masterAdminPassword.trim();

    if (cleanedMasterPassword) {
      const masterPolicy = validatePasswordPolicy(cleanedMasterPassword);
      if (!masterPolicy.valid) {
        showToast(`Kata Sandi Master Admin tidak valid: ${masterPolicy.message}`);
        return;
      }
    }

    // Validate all filled per-admin passwords before saving anything
    for (const adm of companyConfig.allowedGoogleAdmins || []) {
      const customAdmPwd = (adminPasswords[adm.id] || '').trim();
      if (customAdmPwd) {
        const policy = validatePasswordPolicy(customAdmPwd);
        if (!policy.valid) {
          showToast(`Kata Sandi untuk ${adm.name} (${adm.email}) tidak valid: ${policy.message}`);
          return;
        }
      }
    }

    setIsSavingAdmin(true);
    try {
      let updatedAccountsCount = 0;

      if (cleanedMasterPassword) {
        const masterEmail = (companyConfig.adminGoogleEmail || 'jpexakun7@gmail.com')
          .trim()
          .toLowerCase();
        const masterRes = await updateAdminPinSecure(
          masterEmail,
          'Super Admin',
          cleanedMasterPassword,
          { isMasterUpdate: true }
        );
        if (!masterRes.success) {
          showToast(masterRes.message || 'Gagal menyimpan Kata Sandi Master Admin.');
          return;
        }
        updatedAccountsCount++;
      }

      for (const adm of companyConfig.allowedGoogleAdmins || []) {
        const customAdmPwd = (adminPasswords[adm.id] || '').trim();
        if (customAdmPwd) {
          const admRes = await updateAdminPinSecure(adm.email, adm.role, customAdmPwd, {
            isMasterUpdate: adm.email.trim().toLowerCase() === 'jpexakun7@gmail.com',
          });
          if (!admRes.success) {
            showToast(admRes.message || `Gagal menyimpan Kata Sandi untuk ${adm.email}.`);
            return;
          }
          updatedAccountsCount++;
        }
      }

      const updatedAdmins: GoogleAdminAccount[] = (companyConfig.allowedGoogleAdmins || []).map(
        (adm) => {
          const nextMap = { ...adm };
          delete nextMap.accessPin; // Jangan pernah simpan kata sandi plaintext di objek admin
          return nextMap;
        }
      );

      const cloudHashMap = getCloudAdminPinHashMap();

      const newConfig: CompanyConfig = {
        ...companyConfig,
        allowedGoogleAdmins: updatedAdmins,
        securitySettings: {
          ...companyConfig.securitySettings,
          requirePinForWebAccess,
          requirePinForAdminMode,
          adminPin: '',
          defaultEmployeePin: '',
          adminPinObfuscated: undefined,
          adminPinConfigured: Object.keys(cloudHashMap).length > 0,
          adminPinHashMap: {
            ...(companyConfig.securitySettings?.adminPinHashMap || {}),
            ...cloudHashMap,
          },
          adminPinUpdatedAt: new Date().toISOString(),
        },
      };

      onUpdateConfig(newConfig);
      setMasterAdminPassword('');
      setAdminPasswords((prev) => {
        const cleared: Record<string, string> = {};
        Object.keys(prev).forEach((k) => {
          cleared[k] = '';
        });
        return cleared;
      });

      showToast(
        updatedAccountsCount > 0
          ? `Berhasil meng-hash (PBKDF2) & menyimpan ${updatedAccountsCount} Kata Sandi Admin ke Cloud Supabase!`
          : 'Pengaturan keamanan akses web berhasil diperbarui.'
      );

      if (onLogAudit) {
        onLogAudit(
          'SETTINGS_MODIFIED',
          'Hak Akses & Admin',
          updatedAccountsCount > 0
            ? `Memperbarui ${updatedAccountsCount} Kata Sandi Panel Admin HR terenkripsi (PBKDF2) dan kebijakan akses web.`
            : 'Memperbarui kebijakan kunci akses gerbang web & mode Admin.',
          {
            targetId: 'admin-password-settings',
            targetName: 'Kata Sandi Panel Admin HR',
            severity: 'warning',
          }
        );
      }
    } finally {
      setIsSavingAdmin(false);
    }
  };

  // Save a single employee's password (PBKDF2 hash + Supabase RPC)
  const handleSaveSingleEmployeePassword = async (emp: Employee) => {
    const newPassword = (employeePasswords[emp.id] || '').trim();
    const policy = validatePasswordPolicy(newPassword);
    if (!policy.valid) {
      showToast(`Kata Sandi untuk ${emp.fullName} tidak valid: ${policy.message}`);
      return;
    }

    const res = await updateEmployeePinSecure(emp.id, newPassword);
    if (!res.success) {
      showToast(res.message || `Gagal menyimpan Kata Sandi untuk ${emp.fullName}.`);
      return;
    }

    if (onUpdateEmployee) {
      onUpdateEmployee({
        ...emp,
        accessPin: '••••',
        accessPinHash: res.scopedHash,
        accessPinUniversalHash: res.universalHash,
        accessPinObfuscated: undefined,
      });
    }

    setEmployeePasswords((prev) => ({ ...prev, [emp.id]: '' }));

    showToast(
      `Kata Sandi Portal Karyawan untuk ${emp.fullName} (${emp.nik}) berhasil di-hash & disimpan ke Supabase!`
    );

    if (onLogAudit) {
      onLogAudit(
        'USER_ACCESS_CHANGED',
        'Data Karyawan',
        `Memperbarui hash Kata Sandi akses Portal Karyawan untuk ${emp.fullName} (${emp.nik}).`,
        {
          targetId: emp.id,
          targetName: `${emp.fullName} (${emp.nik})`,
          newValue: 'Kata Sandi Terenkripsi (PBKDF2 / Supabase)',
          severity: 'info',
        }
      );
    }
  };

  // Auto-generate strong unique passwords for all employees, hash & persist, then show one-time modal
  const handleGenerateStrongPasswordsBatch = async () => {
    if (employees.length === 0) return;
    setIsSavingEmployees(true);
    try {
      const createdList: GeneratedCredentialEntry[] = [];
      const nextMap: Record<string, string> = {};

      for (const emp of employees) {
        const strongPwd = generateStrongPassword(10);
        const res = await updateEmployeePinSecure(emp.id, strongPwd);
        nextMap[emp.id] = '';
        if (res.success) {
          createdList.push({
            id: emp.id,
            fullName: emp.fullName,
            nik: emp.nik,
            department: emp.department,
            tempPassword: strongPwd,
          });
          if (onUpdateEmployee) {
            onUpdateEmployee({
              ...emp,
              accessPin: '••••',
              accessPinHash: res.scopedHash,
              accessPinUniversalHash: res.universalHash,
              accessPinObfuscated: undefined,
            });
          }
        }
      }

      setEmployeePasswords(nextMap);
      setGeneratedBatchModal(createdList);
      showToast(
        `Berhasil membuat & meng-hash Kata Sandi kuat untuk ${createdList.length} akun karyawan ke Cloud Supabase!`
      );

      if (onLogAudit) {
        onLogAudit(
          'USER_ACCESS_CHANGED',
          'Data Karyawan',
          `Membuat & mengenkripsi (PBKDF2) Kata Sandi kuat massal untuk ${createdList.length} karyawan.`,
          {
            targetId: 'batch-employee-passwords',
            targetName: `${createdList.length} Karyawan`,
            severity: 'warning',
          }
        );
      }
    } finally {
      setIsSavingEmployees(false);
    }
  };

  // Save all modified employee passwords at once
  const handleSaveAllEmployeePasswords = async () => {
    const entriesToSave = employees
      .map((emp) => ({ emp, pwd: (employeePasswords[emp.id] || '').trim() }))
      .filter((item) => item.pwd.length > 0 && item.pwd !== '••••');

    if (entriesToSave.length === 0) {
      showToast('Tidak ada input Kata Sandi karyawan baru yang perlu disimpan.');
      return;
    }

    for (const item of entriesToSave) {
      const policy = validatePasswordPolicy(item.pwd);
      if (!policy.valid) {
        showToast(`Kata Sandi untuk ${item.emp.fullName} tidak valid: ${policy.message}`);
        return;
      }
    }

    setIsSavingEmployees(true);
    try {
      let updatedCount = 0;
      for (const item of entriesToSave) {
        const res = await updateEmployeePinSecure(item.emp.id, item.pwd);
        if (res.success) {
          if (onUpdateEmployee) {
            onUpdateEmployee({
              ...item.emp,
              accessPin: '••••',
              accessPinHash: res.scopedHash,
              accessPinUniversalHash: res.universalHash,
              accessPinObfuscated: undefined,
            });
          }
          updatedCount++;
        }
      }

      setEmployeePasswords((prev) => {
        const cleaned: Record<string, string> = {};
        Object.keys(prev).forEach((k) => {
          cleaned[k] = '';
        });
        return cleaned;
      });

      showToast(
        `Berhasil meng-hash (PBKDF2) & menyimpan ${updatedCount} perubahan Kata Sandi karyawan ke Supabase!`
      );
    } finally {
      setIsSavingEmployees(false);
    }
  };

  const filteredEmployees = employees.filter((emp) => {
    const q = searchEmp.toLowerCase();
    const matchText =
      emp.fullName.toLowerCase().includes(q) ||
      emp.nik.toLowerCase().includes(q) ||
      emp.role.toLowerCase().includes(q) ||
      emp.department.toLowerCase().includes(q);
    const matchDept = deptFilter === 'ALL' || emp.department === deptFilter;
    return matchText && matchDept;
  });

  const departments = Array.from(new Set(employees.map((e) => e.department)));
  const masterPolicyCheck = validatePasswordPolicy(masterAdminPassword.trim());

  return (
    <div className="space-y-6 animate-fade-in w-full max-w-full overflow-x-hidden">
      {toastMsg && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2.5 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl text-xs font-semibold border border-slate-700 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Top Banner */}
      <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 rounded-2xl p-5 text-white shadow-lg border border-purple-700/40">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/30 text-purple-200 text-[10px] font-bold uppercase tracking-wider">
              <KeyRound className="w-3 h-3" />
              Sistem Keamanan Kata Sandi Terenkripsi (PBKDF2)
            </div>
            <h2 className="text-lg font-extrabold tracking-tight flex items-center gap-2">
              Manajemen Kata Sandi Akses Web &amp; Akun Terpisah
            </h2>
            <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
              Atur <strong>Kata Sandi</strong> unik (kombinasi huruf, angka, dan simbol, minimal{' '}
              {PASSWORD_MIN_LENGTH} karakter) untuk setiap akun Admin maupun Karyawan. Seluruh kata
              sandi langsung di-hash secara kriptografis sebelum disimpan ke database Supabase dan
              tidak pernah ditampilkan dalam teks terbuka.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAllPasswords(!showAllPasswords)}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 border border-white/15 transition-colors cursor-pointer"
            >
              {showAllPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              <span>{showAllPasswords ? 'Sembunyikan Input Sandi' : 'Tampilkan Input Sandi'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* BAGIAN 1: KATA SANDI PANEL ADMIN HR & DAFTAR KATA SANDI AKUN ADMIN    */}
      {/* ===================================================================== */}
      <form
        onSubmit={handleSaveAdminPasswordConfig}
        className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
      >
        <div className="p-5 bg-purple-50/60 border-b border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                1. Pengaturan Kata Sandi Panel Admin HR (Master &amp; Per Akun Admin)
              </h3>
              <p className="text-xs text-slate-500">
                Hanya akun resmi dengan <strong>Kata Sandi terverifikasi</strong> yang diizinkan membuka{' '}
                <strong>Panel Admin HR &amp; Penggajian</strong> sesuai role RBAC masing-masing.
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSavingAdmin}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isSavingAdmin ? 'Mengenkripsi...' : 'Simpan Kata Sandi Admin'}</span>
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Master Password, Policy Card & Security Toggles */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-purple-50/50 border border-purple-200 space-y-2">
              <div className="flex items-center justify-between">
                <label className="block font-bold text-purple-950">
                  Kata Sandi Master Admin HR
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const pwd = generateStrongPassword(10);
                    setMasterAdminPassword(pwd);
                    setShowAllPasswords(true);
                  }}
                  className="text-[10px] font-bold text-purple-700 hover:text-purple-900 flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Otomatis</span>
                </button>
              </div>
              <div className="relative">
                <input
                  type={showAllPasswords ? 'text' : 'password'}
                  maxLength={PASSWORD_MAX_LENGTH}
                  value={masterAdminPassword}
                  onChange={(e) =>
                    setMasterAdminPassword(e.target.value.slice(0, PASSWORD_MAX_LENGTH))
                  }
                  className="w-full pl-3 pr-9 py-2 bg-white border border-purple-300 rounded-xl font-mono text-xs font-bold text-purple-900 focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                  placeholder="Kosongkan jika tidak mengubah"
                />
                <KeyRound className="w-4 h-4 text-purple-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              {masterAdminPassword.trim().length > 0 ? (
                <p
                  className={`text-[10px] font-semibold ${
                    masterPolicyCheck.valid ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {masterPolicyCheck.valid
                    ? '✓ Memenuhi kebijakan kata sandi kuat'
                    : masterPolicyCheck.message}
                </p>
              ) : (
                <p className="text-[11px] text-purple-800">
                  Diisi hanya saat ingin mengganti Kata Sandi Master Root Admin.
                </p>
              )}
            </div>

            <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-1.5">
              <div className="font-bold text-emerald-950 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Kebijakan Kata Sandi Aktif</span>
              </div>
              <ul className="text-[11px] text-emerald-900 space-y-1">
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Minimal {PASSWORD_MIN_LENGTH} karakter (maks. {PASSWORD_MAX_LENGTH})</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Wajib kombinasi Huruf, Angka, &amp; Simbol</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Hash PBKDF2-SHA256 / Bcrypt ke Supabase</span>
                </li>
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-center space-y-2.5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requirePinForWebAccess}
                  onChange={(e) => setRequirePinForWebAccess(e.target.checked)}
                  className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                />
                <span className="font-bold text-slate-800 text-xs">
                  Wajibkan Kata Sandi Saat Pertama Masuk Web
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requirePinForAdminMode}
                  onChange={(e) => setRequirePinForAdminMode(e.target.checked)}
                  className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                />
                <span className="font-bold text-slate-800 text-xs">
                  Kunci Perpindahan ke Mode Admin HR
                </span>
              </label>
            </div>
          </div>

          {/* Per-Admin Account Password Table */}
          <div>
            <h4 className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-purple-600" />
              Daftar Kata Sandi Masing-Masing Akun Pengelola Admin (
              {(companyConfig.allowedGoogleAdmins || []).length} Akun Admin)
            </h4>
            <div className="w-full overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <th className="py-2.5 px-3">Nama Admin</th>
                    <th className="py-2.5 px-3">Email Login</th>
                    <th className="py-2.5 px-3">Role RBAC</th>
                    <th className="py-2.5 px-3">Status Enkripsi</th>
                    <th className="py-2.5 px-3">Atur Kata Sandi Baru</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(companyConfig.allowedGoogleAdmins || []).map((adm) => {
                    const draftPwd = adminPasswords[adm.id] || '';
                    const draftCheck = validatePasswordPolicy(draftPwd.trim());
                    const isConfigured =
                      hasConfiguredAdminPasswordForEmail(adm.email) ||
                      Boolean(
                        companyConfig.securitySettings?.adminPinHashMap?.[
                          adm.email.trim().toLowerCase()
                        ]
                      );

                    return (
                      <tr key={adm.id} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-3 font-bold text-slate-900">{adm.name}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-600">{adm.email}</td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                            {adm.role}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          {isConfigured ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                              <Lock className="w-3 h-3" />
                              Terenkripsi (Hash)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                              Belum Diatur
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="space-y-1 max-w-[260px]">
                            <div className="flex items-center gap-1.5">
                              <input
                                type={showAllPasswords ? 'text' : 'password'}
                                maxLength={PASSWORD_MAX_LENGTH}
                                value={draftPwd}
                                onChange={(e) =>
                                  setAdminPasswords({
                                    ...adminPasswords,
                                    [adm.id]: e.target.value.slice(0, PASSWORD_MAX_LENGTH),
                                  })
                                }
                                placeholder="Isi untuk ubah (Min. 6, H+A+S)"
                                className="w-full px-2.5 py-1.5 bg-purple-50/40 border border-purple-200 rounded-lg font-mono font-bold text-purple-900 text-xs focus:outline-hidden focus:border-purple-600"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const pwd = generateStrongPassword(10);
                                  setAdminPasswords({ ...adminPasswords, [adm.id]: pwd });
                                  setShowAllPasswords(true);
                                }}
                                className="p-1.5 text-purple-600 hover:bg-purple-100 rounded-lg cursor-pointer shrink-0"
                                title="Buat Kata Sandi kuat otomatis"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                              </button>
                              {draftPwd && (
                                <button
                                  type="button"
                                  onClick={() => handleCopyText(adm.id, draftPwd)}
                                  className="p-1.5 text-slate-400 hover:text-purple-600 rounded-lg hover:bg-purple-50 cursor-pointer shrink-0"
                                  title="Salin Kata Sandi"
                                >
                                  {copiedId === adm.id ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              )}
                            </div>
                            {draftPwd.trim().length > 0 && !draftCheck.valid && (
                              <p className="text-[10px] text-amber-700 font-medium">
                                {draftCheck.message}
                              </p>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </form>

      {/* ===================================================================== */}
      {/* BAGIAN 2: KATA SANDI PER AKUN KARYAWAN (PORTAL KARYAWAN)              */}
      {/* ===================================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 bg-amber-50/60 border-b border-amber-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 text-neutral-950 font-bold flex items-center justify-center shadow-xs shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 flex-wrap">
                <span>2. Pengaturan Kata Sandi Portal Karyawan (Per Akun Karyawan)</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 font-bold">
                  {employees.length} Akun Karyawan
                </span>
              </h3>
              <p className="text-xs text-slate-500">
                Setiap karyawan memiliki Kata Sandi sendiri (Huruf, Angka, Simbol, min.{' '}
                {PASSWORD_MIN_LENGTH} karakter) yang di-hash PBKDF2 &amp; disinkronkan ke Cloud
                Supabase.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSavingEmployees}
              onClick={handleGenerateStrongPasswordsBatch}
              className="px-3.5 py-2 bg-white hover:bg-amber-50 text-amber-800 border border-amber-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
              title="Buat Kata Sandi acak kuat (Huruf+Angka+Simbol) untuk seluruh karyawan"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Generate Kata Sandi Kuat Massal</span>
            </button>

            <button
              type="button"
              disabled={isSavingEmployees}
              onClick={handleSaveAllEmployeePasswords}
              className="px-4 py-2 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-neutral-950 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Simpan Semua Kata Sandi</span>
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Search & Department Filter */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchEmp}
                onChange={(e) => setSearchEmp(e.target.value)}
                placeholder="Cari nama karyawan, NIK, atau jabatan untuk mengatur Kata Sandi..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:border-amber-500"
              />
            </div>

            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="w-full sm:w-auto px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
            >
              <option value="ALL">Semua Departemen ({employees.length})</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Employee Password Table */}
          <div className="w-full overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <th className="py-3 px-4">Karyawan &amp; Jabatan</th>
                  <th className="py-3 px-3">NIK</th>
                  <th className="py-3 px-3">Departemen</th>
                  <th className="py-3 px-3">Status Kata Sandi</th>
                  <th className="py-3 px-3">Atur Kata Sandi Baru</th>
                  <th className="py-3 px-4 text-right">Aksi Simpan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEmployees.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      Tidak ada data karyawan yang sesuai pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredEmployees.map((emp) => {
                    const editedPwd = employeePasswords[emp.id] || '';
                    const isModified = editedPwd.trim().length > 0;
                    const pwdPolicy = validatePasswordPolicy(editedPwd.trim());
                    const hasEncryptedPwd = Boolean(
                      emp.accessPinHash || emp.accessPinUniversalHash || emp.accessPin === '••••'
                    );

                    return (
                      <tr key={emp.id} className="hover:bg-amber-50/30 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={
                                emp.avatarUrl ||
                                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80'
                              }
                              alt={emp.fullName}
                              className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                            />
                            <div>
                              <div className="font-bold text-slate-900">{emp.fullName}</div>
                              <div className="text-[11px] text-slate-500">{emp.role}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono font-semibold text-slate-700">
                          {emp.nik}
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-medium text-[11px]">
                            {emp.department}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          {hasEncryptedPwd ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[11px]">
                              <Lock className="w-3 h-3 text-emerald-600" />
                              <span>Terenkripsi (Hash)</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-bold text-[11px]">
                              <KeyRound className="w-3 h-3 text-amber-600" />
                              <span>Belum Diatur</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <div className="space-y-1 max-w-[230px]">
                            <div className="flex items-center gap-1">
                              <input
                                type={showAllPasswords ? 'text' : 'password'}
                                maxLength={PASSWORD_MAX_LENGTH}
                                value={editedPwd}
                                onChange={(e) =>
                                  setEmployeePasswords({
                                    ...employeePasswords,
                                    [emp.id]: e.target.value.slice(0, PASSWORD_MAX_LENGTH),
                                  })
                                }
                                placeholder="Min. 6 (Huruf+Angka+Simbol)"
                                className="w-full px-2.5 py-1.5 rounded-lg font-mono font-bold text-xs border bg-white border-slate-300 text-slate-900 focus:outline-hidden focus:border-amber-600"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const pwd = generateStrongPassword(10);
                                  setEmployeePasswords({ ...employeePasswords, [emp.id]: pwd });
                                  setShowAllPasswords(true);
                                }}
                                className="p-1.5 text-amber-700 hover:bg-amber-100 rounded-lg cursor-pointer shrink-0"
                                title="Buat Kata Sandi kuat otomatis"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                              </button>
                              {isModified && (
                                <button
                                  type="button"
                                  onClick={() => handleCopyText(emp.id, editedPwd)}
                                  className="p-1.5 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded-lg cursor-pointer shrink-0"
                                  title="Salin Kata Sandi sebelum disimpan"
                                >
                                  {copiedId === emp.id ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              )}
                            </div>
                            {isModified && !pwdPolicy.valid && (
                              <div className="text-[10px] text-amber-700 font-medium">
                                {pwdPolicy.message}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            disabled={!isModified || !pwdPolicy.valid}
                            onClick={() => handleSaveSingleEmployeePassword(emp)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                              isModified && pwdPolicy.valid
                                ? 'bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-neutral-950 shadow-xs'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>Simpan Kata Sandi</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ONE-TIME MODAL FOR BATCH GENERATED STRONG PASSWORDS */}
      {generatedBatchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-sm font-bold">
                    Daftar Kata Sandi Sementara (Tampil Satu Kali)
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    Seluruh kata sandi telah di-hash ke Supabase. Salin sekarang sebelum jendela ini ditutup.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGeneratedBatchModal(null)}
                className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1">
              <table className="w-full text-left text-xs border-collapse border border-slate-200 rounded-xl overflow-hidden">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <th className="py-2 px-3">Karyawan</th>
                    <th className="py-2 px-3">NIK</th>
                    <th className="py-2 px-3">Kata Sandi Baru</th>
                    <th className="py-2 px-3 text-right">Salin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {generatedBatchModal.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2 px-3 font-bold text-slate-900">{item.fullName}</td>
                      <td className="py-2 px-3 font-mono text-slate-600">{item.nik}</td>
                      <td className="py-2 px-3 font-mono font-bold text-indigo-700">
                        {item.tempPassword}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleCopyText(`batch-${item.id}`, item.tempPassword)}
                          className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-700 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedId === `batch-${item.id}` ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span>Tersalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Salin</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  const text = generatedBatchModal
                    .map((x) => `${x.nik} | ${x.fullName} | ${x.tempPassword}`)
                    .join('\n');
                  handleCopyText('batch-all', text);
                  showToast('Seluruh daftar kata sandi sementara disalin ke clipboard.');
                }}
                className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Salin Semua Daftar</span>
              </button>
              <button
                type="button"
                onClick={() => setGeneratedBatchModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                Selesai &amp; Hapus dari Layar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

