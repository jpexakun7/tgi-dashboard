import React, { useState, useMemo, useEffect } from 'react';
import {
  Shield,
  Check,
  X,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Users,
  Wallet,
  Clock,
  Calendar,
  Receipt,
  Boxes,
  Percent,
  Award,
  Target,
  BarChart3,
  History,
  Lock,
  Search,
  Settings as SettingsIcon,
  LayoutDashboard,
  ShieldCheck,
  Zap,
  Table,
  SlidersHorizontal,
  Plus,
  Trash2,
  Edit2,
  Mail,
  UserPlus,
  KeyRound,
  UserCheck,
  UserX,
  Gift,
  FileMinus2,
  HandCoins,
  Eye,
  EyeOff,
  RefreshCw,
  Copy,
} from 'lucide-react';
import {
  CompanyConfig,
  DashboardModule,
  GoogleAdminRole,
  GoogleAdminUser,
  GoogleAdminAccount,
  RolePermissionConfig,
  GranularRolePermission,
  ActivityActionType,
  ActivityCategory,
  Employee,
} from '../types';
import { initialRolePermissions } from '../mockData';
import {
  registerAllowedAdminEmails,
  updateAdminPinSecure,
  validatePasswordPolicy,
  generateStrongPassword,
  getCloudAdminPinHashMap,
  hasConfiguredAdminPasswordForEmail,
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
} from '../services/authSecurityService';

export interface ModuleDefinition {
  id: DashboardModule;
  label: string;
  category:
    | 'Ringkasan & Personalia'
    | 'Penggajian & Keuangan'
    | 'Operasional & Presensi'
    | 'Kinerja & Laporan'
    | 'Administrasi & Keamanan';
  icon: React.ComponentType<{ className?: string }>;
  description: string;
  badge?: string;
  sensitive?: boolean;
}

export const ALL_DASHBOARD_MODULES: ModuleDefinition[] = [
  {
    id: 'overview',
    label: 'Ringkasan Dashboard',
    category: 'Ringkasan & Personalia',
    icon: LayoutDashboard,
    description:
      'Metrik utama perusahaan, pengingat persetujuan cuti/lembur, dan papan peringkat kedisiplinan.',
  },
  {
    id: 'employees',
    label: 'Data Karyawan & Kontrak',
    category: 'Ringkasan & Personalia',
    icon: Users,
    description:
      'Master database seluruh karyawan, nomor NIK, berkas kontrak PKWT/PKWTT, dan status kepegawaian.',
    sensitive: true,
  },
  {
    id: 'payroll',
    label: 'Penggajian & Slip Gaji (Payroll)',
    category: 'Penggajian & Keuangan',
    icon: Wallet,
    description:
      'Kalkulasi gaji bulanan, rincian potongan, PPh 21 TER, BPJS, cicilan kasbon, dan penerbitan slip gaji.',
    sensitive: true,
  },
  {
    id: 'part_time_payroll',
    label: 'Payroll Part-Time (Mingguan)',
    category: 'Penggajian & Keuangan',
    icon: Clock,
    description:
      'Rekapitulasi jam kerja harian staf Part-Time dan pencairan gaji mingguan setiap hari Minggu.',
    sensitive: true,
  },
  {
    id: 'thr_management',
    label: 'THR & Hari Raya',
    category: 'Penggajian & Keuangan',
    icon: Gift,
    description:
      'Perhitungan Tunjangan Hari Raya (THR) proporsional masa kerja dan integrasi ke slip gaji.',
    sensitive: true,
  },
  {
    id: 'payroll_adjustments',
    label: 'Tunjangan & Kedisiplinan',
    category: 'Penggajian & Keuangan',
    icon: SlidersHorizontal,
    description:
      'Evaluasi otomatis & override Tunjangan Kerajinan, Tunjangan Kedisiplinan, dan denda kesalahan.',
    sensitive: true,
  },
  {
    id: 'payroll_deductions',
    label: 'Potongan Absensi & Kasbon',
    category: 'Penggajian & Keuangan',
    icon: FileMinus2,
    description:
      'Rekap potongan tanpa keterangan (Alpha), izin jam/hari, BPJS manual, dan cicilan kasbon.',
    sensitive: true,
  },
  {
    id: 'bonus_management',
    label: 'Manajemen Bonus & Apresiasi',
    category: 'Penggajian & Keuangan',
    icon: Award,
    description:
      'Pemberian bonus pencapaian karyawan yang terhubung otomatis ke Portal Karyawan dan Slip Gaji.',
    sensitive: true,
  },
  {
    id: 'attendance',
    label: 'Presensi & Absensi',
    category: 'Operasional & Presensi',
    icon: Clock,
    description:
      'Catatan presensi harian datang/pulang, radius geolokasi GPS kantor, snapshot scan wajah, dan jam kerja.',
  },
  {
    id: 'work_shifts',
    label: 'Jadwal & Shift Kerja',
    category: 'Operasional & Presensi',
    icon: Clock,
    description:
      'Pengaturan jam masuk/pulang multi-shift, toleransi keterlambatan, dan skema 6 atau 7 hari kerja.',
  },
  {
    id: 'leave',
    label: 'Cuti & Izin Karyawan',
    category: 'Operasional & Presensi',
    icon: Calendar,
    description:
      'Formulir permohonan cuti tahunan, kuota sisa cuti, cuti sakit, dan persetujuan manajerial.',
  },
  {
    id: 'overtime',
    label: 'Klaim Lembur & SPL',
    category: 'Operasional & Presensi',
    icon: Clock,
    description:
      'Pengajuan jam lembur staf, opsi lembur Minggu / tukar hari libur, dan verifikasi persetujuan atasan.',
  },
  {
    id: 'reimbursement',
    label: 'Klaim Reimbursement & Biaya',
    category: 'Penggajian & Keuangan',
    icon: Receipt,
    description:
      'Pengajuan klaim bon/nota bensin, transportasi, medis, konsumsi lembur, dan pencairan biaya.',
  },
  {
    id: 'cash_advance',
    label: 'Kasbon & Pinjaman Karyawan',
    category: 'Penggajian & Keuangan',
    icon: HandCoins,
    description:
      'Pengajuan kasbon darurat staf, persetujuan plafon, pencairan dana, dan cicilan potong gaji otomatis.',
    sensitive: true,
  },
  {
    id: 'assets',
    label: 'Manajemen Aset & Inventaris',
    category: 'Operasional & Presensi',
    icon: Boxes,
    description:
      'Pendataan laptop, barcode scanner, kendaraan dinas, kondisi aset, dan riwayat peminjaman.',
  },
  {
    id: 'tax_bpjs',
    label: 'Pajak PPh 21 & Iuran BPJS',
    category: 'Penggajian & Keuangan',
    icon: Percent,
    description:
      'Perhitungan tarif TER 2026 PPh 21, plafon BPJS Kesehatan, dan BPJS Ketenagakerjaan perusahaan.',
    sensitive: true,
  },
  {
    id: 'performance_review',
    label: 'Performance Review & Bonus',
    category: 'Kinerja & Laporan',
    icon: Award,
    description:
      'Evaluasi berkala KPI bawahan, penilaian grade prestasi kerja, dan integrasi bonus ke payroll.',
  },
  {
    id: 'kpi_performance',
    label: 'Kinerja KPI Departemen',
    category: 'Kinerja & Laporan',
    icon: Target,
    description:
      'Analisis grafik pencapaian target kinerja divisi (IT, Keuangan, Operasional, HR, Bisnis).',
  },
  {
    id: 'reports',
    label: 'Laporan & Rekapitulasi',
    category: 'Kinerja & Laporan',
    icon: BarChart3,
    description:
      'Unduhan rekap payroll bulanan format bank BCA/Mandiri, rekap kehadiran, dan laporan operasional.',
  },
  {
    id: 'audit_logs',
    label: 'Log Aktivitas Sistem (Audit Trail)',
    category: 'Administrasi & Keamanan',
    icon: History,
    description:
      'Pencatatan riwayat perubahan gaji, mutasi data personal, pemberian wewenang role, dan aktivitas sensitif.',
    sensitive: true,
  },
  {
    id: 'roles_management',
    label: 'Hak Akses & Role (RBAC)',
    category: 'Administrasi & Keamanan',
    icon: Shield,
    description:
      'Matriks visibilitas menu sidebar, penambahan role kustom, dan manajemen akun email admin.',
    sensitive: true,
  },
  {
    id: 'settings',
    label: 'Setting Kata Sandi & Sistem',
    category: 'Administrasi & Keamanan',
    icon: SettingsIcon,
    description:
      'Konfigurasi cut-off payroll, lokasi GPS multi-cabang, kata sandi terenkripsi, dan parameter perusahaan.',
    sensitive: true,
  },
];

export interface RoleDescriptor {
  role: GoogleAdminRole;
  shortLabel: string;
  label: string;
  description: string;
  badgeColor: string;
  activeColor: string;
  isSuperAdmin?: boolean;
  isCustom?: boolean;
}

export const STANDARD_ROLE_DESCRIPTORS: RoleDescriptor[] = [
  {
    role: 'Super Admin',
    shortLabel: 'Super Admin',
    label: 'Super Admin (Administrator Utama)',
    description:
      'Otoritas tertinggi tanpa batasan: berhak melihat dan mengelola seluruh modul sistem.',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
    activeColor: 'text-purple-700 bg-purple-50 border-purple-300',
    isSuperAdmin: true,
    isCustom: false,
  },
  {
    role: 'HR & Payroll Admin',
    shortLabel: 'HR & Payroll',
    label: 'HR & Payroll Admin (HR Manager)',
    description:
      'Pengelolaan data personil karyawan, absensi, cuti, lembur, aset kantor, dan penggajian bulanan.',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
    activeColor: 'text-blue-700 bg-blue-50 border-blue-300',
    isCustom: false,
  },
  {
    role: 'Finance & Reimbursement',
    shortLabel: 'Finance & Klaim',
    label: 'Finance & Reimbursement (Finance)',
    description:
      'Fokus pada perhitungan gaji, pajak PPh 21 TER, BPJS, klaim reimbursement, dan pencairan kasbon.',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
    activeColor: 'text-amber-700 bg-amber-50 border-amber-300',
    isCustom: false,
  },
  {
    role: 'Operations Manager',
    shortLabel: 'Operations',
    label: 'Operations Manager (Operations)',
    description:
      'Pengawasan presensi tim lapangan, pengesahan cuti/lembur divisi, inventaris gudang, dan KPI staf.',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    activeColor: 'text-emerald-700 bg-emerald-50 border-emerald-300',
    isCustom: false,
  },
  {
    role: 'Viewer / Auditor',
    shortLabel: 'Auditor',
    label: 'Viewer / Auditor (Auditor)',
    description:
      'Akses audit baca-saja (read-only) untuk pemantauan kepatuhan laporan, KPI, dan log audit.',
    badgeColor: 'bg-slate-100 text-slate-800 border-slate-200',
    activeColor: 'text-slate-700 bg-slate-50 border-slate-300',
    isCustom: false,
  },
];

const STANDARD_ROLE_NAMES = new Set(STANDARD_ROLE_DESCRIPTORS.map((r) => r.role));

const IGNORED_GRANULAR_ROLE_NAMES = new Set([
  'Super Admin',
  'HR Manager',
  'Finance / Payroll Admin',
  'Division Lead / Supervisor',
  'Viewer / Auditor',
  'Employee (Staf Biasa)',
]);

const CUSTOM_ROLE_QUICK_TEMPLATES: {
  roleName: string;
  shortLabel: string;
  description: string;
  badgeColor: string;
  allowedModules: DashboardModule[];
}[] = [
  {
    roleName: 'Admin Absensi',
    shortLabel: 'Admin Absensi',
    description: 'Khusus mengelola presensi harian, jadwal shift kerja, cuti, dan klaim lembur tanpa akses gaji.',
    badgeColor: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    allowedModules: ['overview', 'attendance', 'work_shifts', 'leave', 'overtime', 'reports'],
  },
  {
    roleName: 'Staff Payroll',
    shortLabel: 'Staff Payroll',
    description: 'Khusus menangani penggajian bulanan, part-time, tunjangan, potongan, bonus, dan pajak/BPJS.',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
    allowedModules: [
      'overview',
      'payroll',
      'part_time_payroll',
      'thr_management',
      'payroll_adjustments',
      'payroll_deductions',
      'bonus_management',
      'cash_advance',
      'reimbursement',
      'tax_bpjs',
      'reports',
    ],
  },
  {
    roleName: 'Admin Personalia',
    shortLabel: 'Admin Personalia',
    description: 'Mengelola master data karyawan, kontrak kerja, inventaris aset, presensi, dan izin cuti.',
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    allowedModules: ['overview', 'employees', 'attendance', 'work_shifts', 'leave', 'assets', 'reports'],
  },
  {
    roleName: 'Lead HR',
    shortLabel: 'Lead HR',
    description: 'Supervisor HR dengan akses penuh ke data karyawan, presensi, evaluasi KPI, dan laporan.',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
    allowedModules: [
      'overview',
      'employees',
      'attendance',
      'work_shifts',
      'leave',
      'overtime',
      'assets',
      'performance_review',
      'kpi_performance',
      'reports',
      'audit_logs',
    ],
  },
];

export function deriveAllowedModulesFromGranularRole(
  gRole: GranularRolePermission
): DashboardModule[] {
  const mods = new Set<DashboardModule>(['overview']);
  const mp = gRole.modulePermissions;
  if (mp?.employees?.view) {
    mods.add('employees');
  }
  if (mp?.payroll?.view) {
    mods.add('payroll');
    mods.add('part_time_payroll');
    mods.add('thr_management');
    mods.add('payroll_adjustments');
    mods.add('payroll_deductions');
    mods.add('bonus_management');
    mods.add('tax_bpjs');
  }
  if (mp?.leave_overtime?.view) {
    mods.add('attendance');
    mods.add('work_shifts');
    mods.add('leave');
    mods.add('overtime');
  }
  if (mp?.cash_advance?.view) {
    mods.add('cash_advance');
    mods.add('reimbursement');
  }
  if (mp?.kpi_performance?.view) {
    mods.add('performance_review');
    mods.add('kpi_performance');
    mods.add('reports');
    mods.add('assets');
  }
  if (mp?.audit_trail?.view) {
    mods.add('audit_logs');
  }
  if (mp?.system_settings?.view) {
    mods.add('roles_management');
    mods.add('settings');
  }
  return Array.from(mods);
}

export interface RoleModuleVisibilityPanelProps {
  companyConfig: CompanyConfig;
  onUpdateConfig: (newConfig: CompanyConfig) => void;
  onLogAudit?: (
    actionType: ActivityActionType,
    category: ActivityCategory,
    description: string,
    meta?: any
  ) => void;
  adminUser?: GoogleAdminUser | null;
  onSwitchAdminUserRole?: (roleName: string) => void;
  employees?: Employee[];
  initialSection?: 'matrix' | 'admin_accounts';
}

export const RoleModuleVisibilityPanel: React.FC<RoleModuleVisibilityPanelProps> = ({
  companyConfig,
  onUpdateConfig,
  onLogAudit,
  adminUser,
  onSwitchAdminUserRole,
  employees = [],
  initialSection,
}) => {
  const [viewLayout, setViewLayout] = useState<'matrix' | 'cards' | 'admin_accounts'>(
    initialSection === 'admin_accounts' ? 'admin_accounts' : 'matrix'
  );
  const [selectedRole, setSelectedRole] = useState<GoogleAdminRole>('HR & Payroll Admin');
  const [searchModuleQuery, setSearchModuleQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  // Modal state for adding/editing a Custom Role
  const [isAddCustomRoleModalOpen, setIsAddCustomRoleModalOpen] = useState(false);
  const [editingCustomRoleKey, setEditingCustomRoleKey] = useState<string | null>(null);
  const [customRoleDraft, setCustomRoleDraft] = useState<{
    roleName: string;
    shortLabel: string;
    description: string;
    badgeColor: string;
    cloneFromRole: string;
  }>({
    roleName: '',
    shortLabel: '',
    description: '',
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    cloneFromRole: 'Operations Manager',
  });

  // State for Admin Accounts & Role Mapping Management
  const [newAdminForm, setNewAdminForm] = useState<{
    email: string;
    name: string;
    role: string;
    department: string;
    accessPin: string;
  }>({
    email: '',
    name: '',
    role: 'HR & Payroll Admin',
    department: 'Human Resources & GA',
    accessPin: '',
  });
  const [adminAccountSearch, setAdminAccountSearch] = useState('');
  const [isSavingAdminPin, setIsSavingAdminPin] = useState(false);
  const [showNewAdminPassword, setShowNewAdminPassword] = useState(false);

  // Modal state for setting / resetting an Admin account's Kata Sandi
  const [passwordModalTarget, setPasswordModalTarget] = useState<GoogleAdminAccount | null>(null);
  const [modalNewPassword, setModalNewPassword] = useState('');
  const [modalConfirmPassword, setModalConfirmPassword] = useState('');
  const [showModalPassword, setShowModalPassword] = useState(false);
  const [isUpdatingModalPassword, setIsUpdatingModalPassword] = useState(false);
  const [modalPasswordError, setModalPasswordError] = useState<string | null>(null);

  useEffect(() => {
    if (initialSection === 'admin_accounts') {
      setViewLayout('admin_accounts');
    }
  }, [initialSection]);

  // Merge standard roles + any custom roles from companyConfig.rolePermissions & granularRoles
  const buildMergedRolePermissions = (
    cfg: CompanyConfig
  ): Record<string, RolePermissionConfig> => {
    const base: Record<string, RolePermissionConfig> = {
      ...initialRolePermissions,
      ...(cfg.rolePermissions || {}),
    };

    // Also inspect granularRoles from companyConfig or localStorage so any custom role created in GranularRbacPanel appears here automatically
    const granularList: GranularRolePermission[] = [...(cfg.granularRoles || [])];
    try {
      const rawGranular = localStorage.getItem('tgi_granular_rbac_roles_v1');
      if (rawGranular) {
        const parsed = JSON.parse(rawGranular);
        if (Array.isArray(parsed)) {
          for (const g of parsed) {
            if (g && g.roleName && !granularList.some((x) => x.roleName === g.roleName)) {
              granularList.push(g);
            }
          }
        }
      }
    } catch {
      // ignore
    }

    for (const gRole of granularList) {
      const rName = (gRole.roleName || '').trim();
      if (!rName) continue;
      if (IGNORED_GRANULAR_ROLE_NAMES.has(rName) && !gRole.isCustom) continue;
      if (!base[rName]) {
        const derivedModules = deriveAllowedModulesFromGranularRole(gRole);
        base[rName] = {
          role: rName,
          shortLabel: rName.length > 18 ? rName.slice(0, 18) : rName,
          badgeColor: gRole.badgeColor || 'bg-indigo-100 text-indigo-800 border-indigo-200',
          isCustom: true,
          isAllowedToLogin: true,
          allowedModules: derivedModules,
          canApproveLeave: Boolean(gRole.modulePermissions?.leave_overtime?.approve),
          canApproveOvertime: Boolean(gRole.modulePermissions?.leave_overtime?.approve),
          canApproveReimbursement: Boolean(gRole.modulePermissions?.cash_advance?.approve),
          canEditEmployees: Boolean(gRole.modulePermissions?.employees?.edit),
          canRunPayroll: Boolean(gRole.modulePermissions?.payroll?.create),
          canEditCompanySettings: Boolean(gRole.modulePermissions?.system_settings?.edit),
          description: gRole.description || `Peran kustom ${rName}`,
        };
      }
    }

    return base;
  };

  const [rolePermissions, setRolePermissions] = useState<Record<string, RolePermissionConfig>>(
    () => buildMergedRolePermissions(companyConfig)
  );

  // Sync state when companyConfig.rolePermissions or companyConfig.granularRoles changes
  useEffect(() => {
    setRolePermissions(buildMergedRolePermissions(companyConfig));
  }, [companyConfig]);

  // Dynamic list of all roles (5 standard + all custom roles)
  const allRolesList = useMemo<RoleDescriptor[]>(() => {
    const list: RoleDescriptor[] = [...STANDARD_ROLE_DESCRIPTORS];
    Object.entries(rolePermissions).forEach(([roleKey, conf]) => {
      if (!STANDARD_ROLE_NAMES.has(roleKey)) {
        list.push({
          role: roleKey,
          shortLabel: conf.shortLabel || roleKey,
          label: `${roleKey} (Role Kustom)`,
          description: conf.description || `Peran kustom dengan akses modul terpilih.`,
          badgeColor:
            conf.badgeColor || 'bg-indigo-100 text-indigo-800 border-indigo-200',
          activeColor: 'text-indigo-700 bg-indigo-50 border-indigo-300',
          isSuperAdmin: false,
          isCustom: true,
        });
      }
    });
    return list;
  }, [rolePermissions]);

  const activeRoleConfig = useMemo(() => {
    return (
      rolePermissions[selectedRole] || {
        role: selectedRole,
        isAllowedToLogin: true,
        allowedModules: ['overview'] as DashboardModule[],
        canApproveLeave: false,
        canApproveOvertime: false,
        canApproveReimbursement: false,
        canEditEmployees: false,
        canRunPayroll: false,
        canEditCompanySettings: false,
        description: '',
      }
    );
  }, [rolePermissions, selectedRole]);

  const isCurrentSuperAdmin = selectedRole === 'Super Admin';

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Sync custom roles back into granularRoles in localStorage & companyConfig so both RBAC tabs stay 100% in sync
  const syncRolePermissionsToGranularStorage = (
    updatedPerms: Record<string, RolePermissionConfig>
  ): GranularRolePermission[] => {
    let existingGranular: GranularRolePermission[] = [...(companyConfig.granularRoles || [])];
    try {
      const saved = localStorage.getItem('tgi_granular_rbac_roles_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          existingGranular = parsed;
        }
      }
    } catch {
      // ignore
    }

    const updatedGranular = [...existingGranular];

    Object.entries(updatedPerms).forEach(([roleName, perm]) => {
      if (STANDARD_ROLE_NAMES.has(roleName)) return;
      const mods = perm.allowedModules || [];
      const hasEmp = mods.includes('employees');
      const hasPay =
        mods.includes('payroll') ||
        mods.includes('part_time_payroll') ||
        mods.includes('thr_management') ||
        mods.includes('payroll_adjustments') ||
        mods.includes('payroll_deductions') ||
        mods.includes('bonus_management') ||
        mods.includes('tax_bpjs');
      const hasLeaveOt =
        mods.includes('attendance') ||
        mods.includes('work_shifts') ||
        mods.includes('leave') ||
        mods.includes('overtime');
      const hasCash = mods.includes('cash_advance') || mods.includes('reimbursement');
      const hasKpi =
        mods.includes('performance_review') ||
        mods.includes('kpi_performance') ||
        mods.includes('reports') ||
        mods.includes('assets');
      const hasAudit = mods.includes('audit_logs');
      const hasSettings = mods.includes('roles_management') || mods.includes('settings');

      const existingIdx = updatedGranular.findIndex(
        (g) => g.roleName.toLowerCase() === roleName.toLowerCase()
      );

      const granularEntry: GranularRolePermission = {
        roleId:
          existingIdx >= 0
            ? updatedGranular[existingIdx].roleId
            : `role_${roleName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
        roleName,
        description: perm.description || `Peran kustom ${roleName}`,
        badgeColor: perm.badgeColor || 'bg-indigo-100 text-indigo-800 border-indigo-200',
        userCount:
          (companyConfig.allowedGoogleAdmins || []).filter(
            (a) => a.role.toLowerCase() === roleName.toLowerCase()
          ).length || 0,
        isCustom: true,
        modulePermissions:
          existingIdx >= 0
            ? {
                ...updatedGranular[existingIdx].modulePermissions,
                employees: {
                  ...updatedGranular[existingIdx].modulePermissions.employees,
                  view: hasEmp,
                },
                payroll: {
                  ...updatedGranular[existingIdx].modulePermissions.payroll,
                  view: hasPay,
                },
                leave_overtime: {
                  ...updatedGranular[existingIdx].modulePermissions.leave_overtime,
                  view: hasLeaveOt,
                },
                cash_advance: {
                  ...updatedGranular[existingIdx].modulePermissions.cash_advance,
                  view: hasCash,
                },
                kpi_performance: {
                  ...updatedGranular[existingIdx].modulePermissions.kpi_performance,
                  view: hasKpi,
                },
                audit_trail: {
                  ...updatedGranular[existingIdx].modulePermissions.audit_trail,
                  view: hasAudit,
                },
                system_settings: {
                  ...updatedGranular[existingIdx].modulePermissions.system_settings,
                  view: hasSettings,
                },
              }
            : {
                employees: {
                  view: hasEmp,
                  create: hasEmp,
                  edit: hasEmp,
                  delete: false,
                  approve: false,
                  export: hasEmp,
                },
                payroll: {
                  view: hasPay,
                  create: hasPay,
                  edit: hasPay,
                  delete: false,
                  approve: false,
                  export: hasPay,
                },
                leave_overtime: {
                  view: hasLeaveOt,
                  create: hasLeaveOt,
                  edit: hasLeaveOt,
                  delete: false,
                  approve: hasLeaveOt,
                  export: hasLeaveOt,
                },
                cash_advance: {
                  view: hasCash,
                  create: hasCash,
                  edit: hasCash,
                  delete: false,
                  approve: false,
                  export: hasCash,
                },
                kpi_performance: {
                  view: hasKpi,
                  create: hasKpi,
                  edit: hasKpi,
                  delete: false,
                  approve: false,
                  export: hasKpi,
                },
                audit_trail: {
                  view: hasAudit,
                  create: false,
                  edit: false,
                  delete: false,
                  approve: false,
                  export: hasAudit,
                },
                system_settings: {
                  view: hasSettings,
                  create: false,
                  edit: hasSettings,
                  delete: false,
                  approve: false,
                  export: false,
                },
              },
      };

      if (existingIdx >= 0) {
        updatedGranular[existingIdx] = granularEntry;
      } else {
        updatedGranular.push(granularEntry);
      }
    });

    try {
      localStorage.setItem('tgi_granular_rbac_roles_v1', JSON.stringify(updatedGranular));
    } catch {
      // ignore
    }

    return updatedGranular;
  };

  // Helper to commit changes immediately to system state & Supabase
  const commitPermissionsUpdate = (
    updated: Record<string, RolePermissionConfig>,
    message?: string,
    extraConfig?: Partial<CompanyConfig>
  ) => {
    setRolePermissions(updated);
    setHasChanges(false);
    const syncedGranular = syncRolePermissionsToGranularStorage(updated);
    const allRoleKeys = Object.keys(updated);
    const updatedAuthSettings = companyConfig.googleAuthSettings
      ? {
          ...companyConfig.googleAuthSettings,
          allowedRolesForLogin: Array.from(
            new Set([
              ...(companyConfig.googleAuthSettings.allowedRolesForLogin || []),
              ...allRoleKeys,
            ])
          ),
        }
      : undefined;

    onUpdateConfig({
      ...companyConfig,
      ...extraConfig,
      rolePermissions: updated,
      granularRoles: syncedGranular,
      ...(updatedAuthSettings ? { googleAuthSettings: updatedAuthSettings } : {}),
    });
    if (message) {
      triggerToast(message);
    }
  };

  // Create or Update Custom Role
  const handleSaveCustomRole = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = customRoleDraft.roleName.trim();
    if (!cleanName) {
      triggerToast('Nama Role Kustom tidak boleh kosong.');
      return;
    }

    if (!editingCustomRoleKey && rolePermissions[cleanName]) {
      triggerToast(`Role "${cleanName}" sudah terdaftar di matriks RBAC.`);
      return;
    }

    const templateModules =
      rolePermissions[customRoleDraft.cloneFromRole]?.allowedModules || ['overview'];

    const existingPerm = editingCustomRoleKey ? rolePermissions[editingCustomRoleKey] : undefined;

    const newPermConfig: RolePermissionConfig = {
      role: cleanName,
      shortLabel: (customRoleDraft.shortLabel || cleanName).trim(),
      badgeColor:
        customRoleDraft.badgeColor || 'bg-indigo-100 text-indigo-800 border-indigo-200',
      isCustom: true,
      isAllowedToLogin: true,
      allowedModules: existingPerm ? existingPerm.allowedModules : [...templateModules],
      canApproveLeave: existingPerm ? existingPerm.canApproveLeave : false,
      canApproveOvertime: existingPerm ? existingPerm.canApproveOvertime : false,
      canApproveReimbursement: existingPerm ? existingPerm.canApproveReimbursement : false,
      canEditEmployees: existingPerm ? existingPerm.canEditEmployees : false,
      canRunPayroll: existingPerm ? existingPerm.canRunPayroll : false,
      canEditCompanySettings: existingPerm ? existingPerm.canEditCompanySettings : false,
      description:
        customRoleDraft.description.trim() ||
        `Peran kustom ${cleanName} dengan akses modul khusus.`,
    };

    const nextPerms = { ...rolePermissions };
    if (editingCustomRoleKey && editingCustomRoleKey !== cleanName) {
      delete nextPerms[editingCustomRoleKey];
    }
    nextPerms[cleanName] = newPermConfig;

    // If role was renamed, also update any admin accounts assigned to the old role name
    let updatedAdmins = companyConfig.allowedGoogleAdmins;
    if (editingCustomRoleKey && editingCustomRoleKey !== cleanName && Array.isArray(updatedAdmins)) {
      updatedAdmins = updatedAdmins.map((adm) =>
        adm.role === editingCustomRoleKey ? { ...adm, role: cleanName } : adm
      );
    }

    commitPermissionsUpdate(
      nextPerms,
      editingCustomRoleKey
        ? `Role kustom "${cleanName}" berhasil diperbarui & disimpan ke Supabase!`
        : `Role kustom baru "${cleanName}" berhasil ditambahkan ke matriks & disimpan ke Supabase!`,
      updatedAdmins ? { allowedGoogleAdmins: updatedAdmins } : undefined
    );

    setSelectedRole(cleanName);
    setIsAddCustomRoleModalOpen(false);
    setEditingCustomRoleKey(null);
    setCustomRoleDraft({
      roleName: '',
      shortLabel: '',
      description: '',
      badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      cloneFromRole: 'Operations Manager',
    });

    if (onLogAudit) {
      onLogAudit(
        'ROLE_UPDATED',
        'Hak Akses & Admin',
        `${editingCustomRoleKey ? 'Memperbarui' : 'Menambahkan'} role kustom RBAC: "${cleanName}" (${newPermConfig.allowedModules.length} modul diizinkan).`,
        {
          targetId: cleanName,
          targetName: cleanName,
          severity: 'info',
        }
      );
    }
  };

  // Quick Add Preset Custom Role (e.g. Admin Absensi, Staff Payroll, Admin Personalia, Lead HR)
  const handleQuickAddPresetRole = (preset: (typeof CUSTOM_ROLE_QUICK_TEMPLATES)[number]) => {
    if (rolePermissions[preset.roleName]) {
      setSelectedRole(preset.roleName);
      triggerToast(`Role "${preset.roleName}" sudah aktif di matriks.`);
      return;
    }

    const nextPerms: Record<string, RolePermissionConfig> = {
      ...rolePermissions,
      [preset.roleName]: {
        role: preset.roleName,
        shortLabel: preset.shortLabel,
        badgeColor: preset.badgeColor,
        isCustom: true,
        isAllowedToLogin: true,
        allowedModules: [...preset.allowedModules],
        canApproveLeave: preset.allowedModules.includes('leave'),
        canApproveOvertime: preset.allowedModules.includes('overtime'),
        canApproveReimbursement: preset.allowedModules.includes('reimbursement'),
        canEditEmployees: preset.allowedModules.includes('employees'),
        canRunPayroll: preset.allowedModules.includes('payroll'),
        canEditCompanySettings: false,
        description: preset.description,
      },
    };

    commitPermissionsUpdate(
      nextPerms,
      `Role kustom "${preset.roleName}" berhasil ditambahkan ke matriks & disinkronkan ke Supabase!`
    );
    setSelectedRole(preset.roleName);
  };

  // Delete Custom Role
  const handleDeleteCustomRole = (roleName: string) => {
    if (STANDARD_ROLE_NAMES.has(roleName)) {
      triggerToast('5 peran utama sistem tidak dapat dihapus.');
      return;
    }

    const nextPerms = { ...rolePermissions };
    delete nextPerms[roleName];

    // Also remove from granular storage
    try {
      const saved = localStorage.getItem('tgi_granular_rbac_roles_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter(
            (g: any) => String(g?.roleName || '').toLowerCase() !== roleName.toLowerCase()
          );
          localStorage.setItem('tgi_granular_rbac_roles_v1', JSON.stringify(filtered));
        }
      }
    } catch {
      // ignore
    }

    if (selectedRole === roleName) {
      setSelectedRole('HR & Payroll Admin');
    }

    commitPermissionsUpdate(
      nextPerms,
      `Role kustom "${roleName}" telah dihapus dari matriks RBAC & Supabase.`
    );
  };

  // Toggle single module visibility for any role (used in Matrix and Cards view)
  const handleToggleModuleForRole = (role: GoogleAdminRole, moduleId: DashboardModule) => {
    if (role === 'Super Admin') {
      triggerToast(
        'Peran Super Admin selalu memiliki akses ke seluruh modul untuk mencegah penguncian sistem.'
      );
      return;
    }

    const currentConf = rolePermissions[role] || {
      role,
      isAllowedToLogin: true,
      allowedModules: initialRolePermissions[role]?.allowedModules || ['overview'],
      canApproveLeave: false,
      canApproveOvertime: false,
      canApproveReimbursement: false,
      canEditEmployees: false,
      canRunPayroll: false,
      canEditCompanySettings: false,
      description: '',
    };

    const currentModules = currentConf.allowedModules || [];
    const isCurrentlyAllowed = currentModules.includes(moduleId);

    let updatedModules: DashboardModule[];
    if (isCurrentlyAllowed) {
      if (currentModules.length === 1 && currentModules[0] === moduleId) {
        triggerToast(`Peran ${role} harus memiliki minimal 1 modul aktif.`);
        return;
      }
      updatedModules = currentModules.filter((id) => id !== moduleId);
    } else {
      updatedModules = [...currentModules, moduleId];
    }

    const updated = {
      ...rolePermissions,
      [role]: {
        ...currentConf,
        allowedModules: updatedModules,
      },
    };

    const moduleObj = ALL_DASHBOARD_MODULES.find((m) => m.id === moduleId);
    const actionLabel = isCurrentlyAllowed ? 'ditutup untuk' : 'diaktifkan untuk';
    commitPermissionsUpdate(
      updated,
      `Modul "${moduleObj?.label || moduleId}" berhasil ${actionLabel} peran ${role}.`
    );
  };

  // Toggle single module visibility for currently selected role
  const handleToggleModule = (moduleId: DashboardModule) => {
    handleToggleModuleForRole(selectedRole, moduleId);
  };

  // Toggle all modules for a specific role (Column Action in Matrix)
  const handleToggleAllModulesForRole = (role: GoogleAdminRole, enableAll: boolean) => {
    if (role === 'Super Admin') return;

    const currentConf = rolePermissions[role] || {
      role,
      isAllowedToLogin: true,
      allowedModules: [],
      canApproveLeave: false,
      canApproveOvertime: false,
      canApproveReimbursement: false,
      canEditEmployees: false,
      canRunPayroll: false,
      canEditCompanySettings: false,
      description: '',
    };

    const newModules = enableAll
      ? ALL_DASHBOARD_MODULES.map((m) => m.id)
      : (['overview'] as DashboardModule[]);

    const updated = {
      ...rolePermissions,
      [role]: {
        ...currentConf,
        allowedModules: newModules,
      },
    };

    commitPermissionsUpdate(
      updated,
      enableAll
        ? `Seluruh ${ALL_DASHBOARD_MODULES.length} modul dibuka untuk peran "${role}".`
        : `Seluruh modul ditutup (kecuali Ringkasan Dashboard) untuk peran "${role}".`
    );
  };

  // Toggle module visibility across all non-Super-Admin roles (Row Action in Matrix)
  const handleToggleModuleForAllRoles = (moduleId: DashboardModule) => {
    const operationalRoles = allRolesList
      .filter((r) => !r.isSuperAdmin)
      .map((r) => r.role);

    const allCurrentlyEnabled = operationalRoles.every((r) =>
      (rolePermissions[r]?.allowedModules || []).includes(moduleId)
    );

    const updated = { ...rolePermissions };
    operationalRoles.forEach((r) => {
      const conf = updated[r] || {
        role: r,
        isAllowedToLogin: true,
        allowedModules: ['overview'] as DashboardModule[],
        canApproveLeave: false,
        canApproveOvertime: false,
        canApproveReimbursement: false,
        canEditEmployees: false,
        canRunPayroll: false,
        canEditCompanySettings: false,
        description: '',
      };
      const curMods = conf.allowedModules || [];
      if (allCurrentlyEnabled) {
        if (curMods.length > 1) {
          updated[r] = {
            ...conf,
            allowedModules: curMods.filter((id) => id !== moduleId),
          };
        }
      } else {
        if (!curMods.includes(moduleId)) {
          updated[r] = {
            ...conf,
            allowedModules: [...curMods, moduleId],
          };
        }
      }
    });

    commitPermissionsUpdate(
      updated,
      allCurrentlyEnabled
        ? `Modul "${moduleId}" ditutup untuk seluruh peran non-SuperAdmin.`
        : `Modul "${moduleId}" dibuka untuk seluruh peran non-SuperAdmin.`
    );
  };

  // Quick preset: Select all modules for currently selected role
  const handleSelectAllModules = () => {
    handleToggleAllModulesForRole(selectedRole, true);
  };

  // Quick preset: Reset standard roles while keeping custom roles if desired
  const handleResetAllRolesToStandard = () => {
    const customEntries: Record<string, RolePermissionConfig> = {};
    Object.entries(rolePermissions).forEach(([k, v]) => {
      if (!STANDARD_ROLE_NAMES.has(k)) {
        customEntries[k] = v;
      }
    });
    commitPermissionsUpdate(
      {
        ...initialRolePermissions,
        ...customEntries,
      },
      'Matriks hak akses peran bawaan telah dikembalikan ke standar awal sistem.'
    );
  };

  // Quick preset: Reset single role to standard default
  const handleResetToDefaultPreset = () => {
    if (isCurrentSuperAdmin) return;
    const initialPerm =
      initialRolePermissions[selectedRole as keyof typeof initialRolePermissions];
    if (initialPerm) {
      const updated = {
        ...rolePermissions,
        [selectedRole]: {
          ...initialPerm,
        },
      };
      commitPermissionsUpdate(
        updated,
        `Visibilitas role ${selectedRole} dikembalikan ke rekomendasi standar.`
      );
    } else {
      handleToggleAllModulesForRole(selectedRole, false);
    }
  };

  // Quick preset: Hide sensitive modules for all non-superadmin roles
  const handleHideSensitiveModules = () => {
    const nonSensitive = ALL_DASHBOARD_MODULES.filter((m) => !m.sensitive).map((m) => m.id);
    const nonAdminRoles = allRolesList.filter((r) => !r.isSuperAdmin).map((r) => r.role);

    const updated = { ...rolePermissions };
    nonAdminRoles.forEach((r) => {
      const conf = updated[r] || {
        role: r,
        isAllowedToLogin: true,
        allowedModules: [],
        canApproveLeave: false,
        canApproveOvertime: false,
        canApproveReimbursement: false,
        canEditEmployees: false,
        canRunPayroll: false,
        canEditCompanySettings: false,
        description: '',
      };
      updated[r] = {
        ...conf,
        allowedModules: nonSensitive.length > 0 ? nonSensitive : ['overview'],
      };
    });
    commitPermissionsUpdate(
      updated,
      'Modul sensitif (Payroll, Karyawan, Pajak, Kasbon, Audit, Settings) ditutup untuk seluruh peran non-SuperAdmin.'
    );
  };

  // Save changes to companyConfig & Supabase
  const handleSaveConfiguration = () => {
    commitPermissionsUpdate(
      rolePermissions,
      'Konfigurasi hak akses modul peran (RBAC) berhasil disimpan permanen ke Supabase!'
    );

    if (onLogAudit) {
      onLogAudit(
        'ROLE_PERMISSION_UPDATE',
        'Hak Akses & Admin',
        `Memperbarui matriks visibilitas modul peran RBAC untuk ${allRolesList.length} peran aktif.`,
        {
          targetId: 'rbac-matrix-update',
          targetName: `Matriks RBAC (${allRolesList.length} Peran)`,
          newValue: 'Konfigurasi hak akses modul telah disinkronkan ke Supabase',
          severity: 'warning',
          notes: `Diperbarui oleh ${adminUser?.name || 'Administrator Utama'} (${adminUser?.email || 'admin@tgi.co.id'}).`,
        }
      );
    }
  };

  // ============================================================================
  // ADMIN ACCOUNTS & ROLE MAPPING HANDLERS
  // ============================================================================
  const allowedAdminsList: GoogleAdminAccount[] = useMemo(() => {
    return companyConfig.allowedGoogleAdmins && companyConfig.allowedGoogleAdmins.length > 0
      ? companyConfig.allowedGoogleAdmins
      : [
          {
            id: 'gadmin-01',
            email: 'jpexakun7@gmail.com',
            name: 'Administrator Utama (Tas Grosir Import)',
            role: 'Super Admin',
            avatarUrl:
              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&h=256&q=80',
            addedAt: '2024-01-15',
            status: 'active',
            department: 'Management',
          },
        ];
  }, [companyConfig.allowedGoogleAdmins]);

  const handleAddAdminAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = newAdminForm.email.trim().toLowerCase();
    const cleanName = newAdminForm.name.trim() || cleanEmail.split('@')[0];
    const cleanRole = newAdminForm.role.trim() || 'Viewer / Auditor';
    const cleanPassword = newAdminForm.accessPin.trim();

    if (!cleanEmail || !cleanEmail.includes('@')) {
      triggerToast('Masukkan alamat email administrator/staf yang valid.');
      return;
    }

    if (allowedAdminsList.some((a) => a.email.trim().toLowerCase() === cleanEmail)) {
      triggerToast(`Email "${cleanEmail}" sudah terdaftar. Silakan ubah role atau kata sandi pada tabel di bawah.`);
      return;
    }

    if (cleanPassword) {
      const policy = validatePasswordPolicy(cleanPassword);
      if (!policy.valid) {
        triggerToast(policy.message);
        return;
      }
    }

    setIsSavingAdminPin(true);
    try {
      const newAcc: GoogleAdminAccount = {
        id: `gadmin-${Date.now()}`,
        email: cleanEmail,
        name: cleanName,
        role: cleanRole,
        department: newAdminForm.department || 'Operasional',
        avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(cleanName)}&background=f59e0b&color=171717&bold=true`,
        addedAt: new Date().toISOString().slice(0, 10),
        status: 'active',
      };

      const nextAdmins = [...allowedAdminsList, newAcc];
      registerAllowedAdminEmails(
        nextAdmins.filter((a) => a.status === 'active').map((a) => a.email),
        nextAdmins
      );

      if (cleanPassword) {
        const hashRes = await updateAdminPinSecure(cleanEmail, cleanRole, cleanPassword, {
          isMasterUpdate: false,
        });
        if (!hashRes.success) {
          triggerToast(hashRes.message || 'Gagal mengenkripsi & menyimpan kata sandi ke Supabase.');
          return;
        }
      }

      const syncedHashMap = getCloudAdminPinHashMap();
      onUpdateConfig({
        ...companyConfig,
        allowedGoogleAdmins: nextAdmins,
        rolePermissions,
        securitySettings: {
          ...(companyConfig.securitySettings || {}),
          requirePinForWebAccess:
            companyConfig.securitySettings?.requirePinForWebAccess ?? true,
          requirePinForAdminMode:
            companyConfig.securitySettings?.requirePinForAdminMode ?? true,
          adminPin: '',
          defaultEmployeePin: '',
          adminPinObfuscated: undefined,
          adminPinConfigured: true,
          adminPinHashMap: {
            ...(companyConfig.securitySettings?.adminPinHashMap || {}),
            ...syncedHashMap,
          },
          adminPinUpdatedAt: new Date().toISOString(),
        },
      });

      setNewAdminForm({
        email: '',
        name: '',
        role: cleanRole,
        department: 'Human Resources & GA',
        accessPin: '',
      });
      setShowNewAdminPassword(false);

      triggerToast(
        cleanPassword
          ? `Akun staf "${cleanName}" (${cleanEmail}) role "${cleanRole}" & Kata Sandi terenkripsi berhasil disimpan ke Supabase!`
          : `Akun staf "${cleanName}" (${cleanEmail}) role "${cleanRole}" berhasil didaftarkan. Atur Kata Sandi pada tabel di bawah.`
      );

      if (onLogAudit) {
        onLogAudit(
          'ADMIN_CREATE',
          'Hak Akses & Admin',
          `Menambahkan akun email admin/staf resmi: ${cleanName} (${cleanEmail}) dengan role "${cleanRole}"${cleanPassword ? ' beserta Kata Sandi terenkripsi (PBKDF2)' : ''}.`,
          {
            targetId: newAcc.id,
            targetName: `${cleanName} (${cleanEmail})`,
            newValue: `Role: ${cleanRole}`,
            severity: 'warning',
          }
        );
      }
    } finally {
      setIsSavingAdminPin(false);
    }
  };

  const handleOpenPasswordModal = (acc: GoogleAdminAccount) => {
    setPasswordModalTarget(acc);
    setModalNewPassword('');
    setModalConfirmPassword('');
    setShowModalPassword(false);
    setModalPasswordError(null);
  };

  const handleSaveModalPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordModalTarget) return;
    setModalPasswordError(null);

    const trimmed = modalNewPassword.trim();
    const policy = validatePasswordPolicy(trimmed);
    if (!policy.valid) {
      setModalPasswordError(policy.message);
      return;
    }
    if (trimmed !== modalConfirmPassword.trim()) {
      setModalPasswordError('Konfirmasi Kata Sandi tidak cocok.');
      return;
    }

    setIsUpdatingModalPassword(true);
    try {
      const targetEmail = passwordModalTarget.email.trim().toLowerCase();
      const isMasterRoot = targetEmail === 'jpexakun7@gmail.com';
      const saveRes = await updateAdminPinSecure(targetEmail, passwordModalTarget.role, trimmed, {
        isMasterUpdate: isMasterRoot,
      });
      if (!saveRes.success) {
        setModalPasswordError(saveRes.message || 'Gagal menyimpan Kata Sandi ke Supabase.');
        return;
      }

      const syncedHashMap = getCloudAdminPinHashMap();
      onUpdateConfig({
        ...companyConfig,
        securitySettings: {
          ...(companyConfig.securitySettings || {}),
          requirePinForWebAccess:
            companyConfig.securitySettings?.requirePinForWebAccess ?? true,
          requirePinForAdminMode:
            companyConfig.securitySettings?.requirePinForAdminMode ?? true,
          adminPin: '',
          defaultEmployeePin: '',
          adminPinObfuscated: undefined,
          adminPinConfigured: true,
          adminPinHashMap: {
            ...(companyConfig.securitySettings?.adminPinHashMap || {}),
            ...syncedHashMap,
          },
          adminPinUpdatedAt: new Date().toISOString(),
        },
      });

      triggerToast(
        `Kata Sandi untuk ${passwordModalTarget.name} (${targetEmail}) berhasil di-hash & disimpan ke Supabase!`
      );

      if (onLogAudit) {
        onLogAudit(
          'SETTINGS_MODIFIED',
          'Hak Akses & Admin',
          `Memperbarui Kata Sandi login terenkripsi (PBKDF2) untuk akun ${passwordModalTarget.name} (${targetEmail}, role: ${passwordModalTarget.role}).`,
          {
            targetId: passwordModalTarget.id,
            targetName: `${passwordModalTarget.name} (${targetEmail})`,
            severity: 'warning',
          }
        );
      }

      setPasswordModalTarget(null);
      setModalNewPassword('');
      setModalConfirmPassword('');
    } finally {
      setIsUpdatingModalPassword(false);
    }
  };

  const handleChangeAdminAccountRole = (accountId: string, nextRole: string) => {
    const nextAdmins = allowedAdminsList.map((adm) =>
      adm.id === accountId ? { ...adm, role: nextRole } : adm
    );
    registerAllowedAdminEmails(
      nextAdmins.filter((a) => a.status === 'active').map((a) => a.email),
      nextAdmins
    );
    onUpdateConfig({
      ...companyConfig,
      allowedGoogleAdmins: nextAdmins,
      rolePermissions,
    });
    const target = allowedAdminsList.find((a) => a.id === accountId);
    triggerToast(
      `Role untuk ${target?.email || 'akun'} berhasil diubah menjadi "${nextRole}" & disimpan ke Supabase!`
    );
  };

  const handleToggleAdminAccountStatus = (accountId: string) => {
    const target = allowedAdminsList.find((a) => a.id === accountId);
    if (!target) return;
    if (target.email.toLowerCase() === 'jpexakun7@gmail.com') {
      triggerToast('Akun Master Super Admin utama tidak dapat dinonaktifkan.');
      return;
    }
    const nextStatus: 'active' | 'suspended' =
      target.status === 'active' ? 'suspended' : 'active';
    const nextAdmins = allowedAdminsList.map((adm) =>
      adm.id === accountId ? { ...adm, status: nextStatus } : adm
    );
    registerAllowedAdminEmails(
      nextAdmins.filter((a) => a.status === 'active').map((a) => a.email),
      nextAdmins
    );
    onUpdateConfig({
      ...companyConfig,
      allowedGoogleAdmins: nextAdmins,
      rolePermissions,
    });
    triggerToast(
      `Status akun ${target.email} diubah menjadi ${nextStatus === 'active' ? 'Aktif' : 'Nonaktif (Suspended)'}.`
    );
  };

  const handleDeleteAdminAccount = (accountId: string) => {
    const target = allowedAdminsList.find((a) => a.id === accountId);
    if (!target) return;
    if (target.email.toLowerCase() === 'jpexakun7@gmail.com') {
      triggerToast('Akun Master Super Admin utama tidak dapat dihapus.');
      return;
    }
    const nextAdmins = allowedAdminsList.filter((adm) => adm.id !== accountId);
    registerAllowedAdminEmails(
      nextAdmins.filter((a) => a.status === 'active').map((a) => a.email),
      nextAdmins
    );
    onUpdateConfig({
      ...companyConfig,
      allowedGoogleAdmins: nextAdmins,
      rolePermissions,
    });
    triggerToast(`Akun ${target.email} telah dihapus dari daftar pengelola.`);
  };

  // Filter modules based on search & category
  const filteredModules = useMemo(() => {
    return ALL_DASHBOARD_MODULES.filter((mod) => {
      const matchSearch =
        mod.label.toLowerCase().includes(searchModuleQuery.toLowerCase()) ||
        mod.description.toLowerCase().includes(searchModuleQuery.toLowerCase()) ||
        mod.id.toLowerCase().includes(searchModuleQuery.toLowerCase());
      const matchCat = selectedCategory === 'ALL' || mod.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [searchModuleQuery, selectedCategory]);

  const categories = [
    'ALL',
    'Ringkasan & Personalia',
    'Penggajian & Keuangan',
    'Operasional & Presensi',
    'Kinerja & Laporan',
    'Administrasi & Keamanan',
  ];

  const allowedCount = isCurrentSuperAdmin
    ? ALL_DASHBOARD_MODULES.length
    : (activeRoleConfig.allowedModules || []).length;

  const filteredAdminsList = useMemo(() => {
    const q = adminAccountSearch.trim().toLowerCase();
    if (!q) return allowedAdminsList;
    return allowedAdminsList.filter(
      (a) =>
        a.email.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.role.toLowerCase().includes(q) ||
        (a.department || '').toLowerCase().includes(q)
    );
  }, [allowedAdminsList, adminAccountSearch]);

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2.5 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl text-xs font-semibold animate-fade-in border border-slate-700">
          <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Overview Banner & Layout Switcher */}
      <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white p-6 rounded-2xl border border-indigo-800/60 shadow-md space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
              <Shield className="w-3.5 h-3.5 text-indigo-400" />
              <span>Kontrol Akses Peran Dinamis &amp; Multi-Role (RBAC)</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white">
              Pengaturan Hak Akses Modul untuk Berbagai Peran ({allRolesList.length} Role Aktif)
            </h2>
            <p className="text-xs text-indigo-200/80 leading-relaxed">
              Atur hak akses {ALL_DASHBOARD_MODULES.length} modul sidebar untuk peran bawaan maupun{' '}
              <strong>Role Kustom Baru</strong> (seperti <em>Admin Absensi</em>,{' '}
              <em>Staff Payroll</em>, <em>Admin Personalia</em>, <em>Lead HR</em>). Menu berstatus{' '}
              <strong>Tutup</strong> otomatis disembunyikan dari sidebar dan diblokir aksesnya saat staf login.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* View Mode Layout Switcher */}
            <div className="flex items-center bg-slate-800/90 p-1 rounded-xl border border-slate-700 flex-wrap">
              <button
                type="button"
                onClick={() => setViewLayout('matrix')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewLayout === 'matrix'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Table className="w-3.5 h-3.5" />
                <span>Matriks {allRolesList.length} Peran</span>
              </button>
              <button
                type="button"
                onClick={() => setViewLayout('cards')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewLayout === 'cards'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Kartu Per Peran</span>
              </button>
              <button
                type="button"
                onClick={() => setViewLayout('admin_accounts')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewLayout === 'admin_accounts'
                    ? 'bg-amber-500 text-slate-950 shadow-xs'
                    : 'text-amber-300 hover:text-white'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Akun Email Admin &amp; Mapping Role ({allowedAdminsList.length})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingCustomRoleKey(null);
                setCustomRoleDraft({
                  roleName: '',
                  shortLabel: '',
                  description: '',
                  badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
                  cloneFromRole: 'Operations Manager',
                });
                setIsAddCustomRoleModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl text-xs font-extrabold bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-neutral-950 flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Role Kustom Baru</span>
            </button>

            <button
              type="button"
              onClick={handleSaveConfiguration}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-400/40 flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Simpan ke Supabase</span>
            </button>
          </div>
        </div>

        {/* Quick Add Custom Role Templates Strip */}
        <div className="pt-3 border-t border-indigo-800/50 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-indigo-200">
              Template Cepat Role Kustom:
            </span>
            {CUSTOM_ROLE_QUICK_TEMPLATES.map((tpl) => {
              const exists = Boolean(rolePermissions[tpl.roleName]);
              return (
                <button
                  key={tpl.roleName}
                  type="button"
                  onClick={() => handleQuickAddPresetRole(tpl)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all flex items-center gap-1 cursor-pointer ${
                    exists
                      ? 'bg-emerald-950/70 text-emerald-300 border-emerald-700/60'
                      : 'bg-slate-800/80 hover:bg-indigo-600 text-slate-200 hover:text-white border-slate-700'
                  }`}
                  title={tpl.description}
                >
                  {exists ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Plus className="w-3 h-3 text-amber-400" />
                  )}
                  <span>{tpl.roleName}</span>
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-indigo-300/80">
            Seluruh perubahan role otomatis tersimpan permanen ke Cloud Supabase
          </span>
        </div>
      </div>

      {/* VIEW MODE 1: MATRIKS KOMPARASI SELURUH PERAN SEKALIGUS (GRID VIEW) */}
      {viewLayout === 'matrix' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden space-y-4 p-5">
          {/* Matrix Top Filters and Presets Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 max-w-xl">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Cari modul (contoh: Karyawan, Payroll, Presensi, Audit)..."
                  value={searchModuleQuery}
                  onChange={(e) => setSearchModuleQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c === 'ALL' ? 'Semua Kategori' : c}
                  </option>
                ))}
              </select>
            </div>

            {/* Quick Bulk Presets */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleHideSensitiveModules}
                className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                title="Kunci modul Gaji, Pajak, dan Audit untuk semua peran non-SuperAdmin"
              >
                Kunci Modul Sensitif
              </button>
              <button
                type="button"
                onClick={handleResetAllRolesToStandard}
                className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
                title="Kembalikan peran bawaan ke konfigurasi rekomendasi standar"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                <span>Reset Standar</span>
              </button>
            </div>
          </div>

          {/* Responsive Comparison Matrix Table */}
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-900 text-white">
                <tr>
                  <th className="py-3.5 px-4 font-bold text-xs uppercase tracking-wider min-w-[270px]">
                    Modul Sidebar ({filteredModules.length})
                  </th>
                  {allRolesList.map((r) => {
                    const activeCount = r.isSuperAdmin
                      ? ALL_DASHBOARD_MODULES.length
                      : (rolePermissions[r.role]?.allowedModules || []).length;
                    return (
                      <th
                        key={r.role}
                        className="py-3 px-3 font-semibold text-center border-l border-slate-800 min-w-[155px]"
                      >
                        <div className="flex flex-col items-center gap-1">
                          <div className="flex items-center gap-1">
                            <span
                              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${r.badgeColor}`}
                            >
                              {r.shortLabel}
                            </span>
                            {r.isCustom && (
                              <button
                                type="button"
                                onClick={() => handleDeleteCustomRole(r.role)}
                                className="p-0.5 rounded bg-rose-950/80 hover:bg-rose-700 text-rose-200 border border-rose-700/50 cursor-pointer"
                                title={`Hapus role kustom ${r.role}`}
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-300 font-mono">
                            {activeCount}/{ALL_DASHBOARD_MODULES.length} Modul
                          </span>

                          {/* Quick Column Actions */}
                          {!r.isSuperAdmin ? (
                            <div className="flex items-center gap-1 pt-1">
                              <button
                                type="button"
                                onClick={() => handleToggleAllModulesForRole(r.role, true)}
                                className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 cursor-pointer"
                                title="Buka seluruh modul untuk peran ini"
                              >
                                Buka Semua
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleAllModulesForRole(r.role, false)}
                                className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-rose-300 border border-slate-700 cursor-pointer"
                                title="Tutup seluruh modul kecuali Ringkasan Dashboard"
                              >
                                Tutup Semua
                              </button>
                            </div>
                          ) : (
                            <span className="text-[9px] text-purple-300 font-bold pt-1">
                              Akses Root Penuh
                            </span>
                          )}

                          {/* Instant Simulation Button */}
                          {onSwitchAdminUserRole && (
                            <button
                              type="button"
                              onClick={() => {
                                onSwitchAdminUserRole(r.role);
                                triggerToast(
                                  `Simulasi peran aktif beralih ke: "${r.role}". Perhatikan menu sidebar di kiri!`
                                );
                              }}
                              className="mt-1 text-[9px] font-bold px-2 py-0.5 rounded-full bg-indigo-600/80 hover:bg-indigo-500 text-white flex items-center gap-1 transition-colors cursor-pointer"
                              title="Uji coba langsung tampilan sidebar & pembatasan akses dengan peran ini"
                            >
                              <Zap className="w-2.5 h-2.5 text-amber-300" />
                              <span>Simulasi</span>
                            </button>
                          )}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredModules.map((mod, idx) => {
                  const Icon = mod.icon;
                  return (
                    <tr
                      key={mod.id}
                      className={`hover:bg-indigo-50/30 transition-colors ${
                        idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'
                      }`}
                    >
                      {/* Module Info & Row Toggle */}
                      <td className="py-2.5 px-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div className="p-1.5 rounded-lg bg-slate-100 text-slate-700 mt-0.5 shrink-0">
                              <Icon className="w-4 h-4 text-slate-600" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-slate-900 truncate">
                                  {mod.label}
                                </span>
                                {mod.sensitive && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200">
                                    Sensitif
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-slate-400 block">
                                {mod.category}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleToggleModuleForAllRoles(mod.id)}
                            className="text-[9px] font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200/60 shrink-0 cursor-pointer"
                            title="Aktifkan/nonaktifkan modul ini untuk seluruh peran operasional"
                          >
                            Semua Peran
                          </button>
                        </div>
                      </td>

                      {/* Role Checkbox Cells */}
                      {allRolesList.map((r) => {
                        const isSuper = r.isSuperAdmin;
                        const isAllowed =
                          isSuper ||
                          (rolePermissions[r.role]?.allowedModules || []).includes(mod.id);

                        return (
                          <td
                            key={r.role}
                            className="py-2.5 px-3 text-center border-l border-slate-200/60 align-middle"
                          >
                            {isSuper ? (
                              <div className="flex items-center justify-center gap-1 text-purple-700 font-bold text-[10px]">
                                <Lock className="w-3.5 h-3.5 text-purple-500" />
                                <span>Penuh</span>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleToggleModuleForRole(r.role, mod.id)}
                                className={`w-full py-1.5 px-2 rounded-lg font-bold text-[11px] transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
                                  isAllowed
                                    ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100 shadow-2xs'
                                    : 'bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200/70 hover:text-slate-600'
                                }`}
                                title={`Klik untuk mengubah akses modul ${mod.label} bagi peran ${r.role}`}
                              >
                                {isAllowed ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-amber-600" />
                                    <span>Aktif</span>
                                  </>
                                ) : (
                                  <>
                                    <X className="w-3.5 h-3.5 text-slate-400" />
                                    <span>Tutup</span>
                                  </>
                                )}
                              </button>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-100 border-t-2 border-slate-300 font-bold text-slate-800">
                <tr>
                  <td className="py-3 px-4 font-extrabold uppercase text-[11px]">
                    Total Akses Modul Aktif
                  </td>
                  {allRolesList.map((r) => {
                    const count = r.isSuperAdmin
                      ? ALL_DASHBOARD_MODULES.length
                      : (rolePermissions[r.role]?.allowedModules || []).length;
                    return (
                      <td
                        key={r.role}
                        className="py-3 px-3 text-center border-l border-slate-300 font-mono text-xs"
                      >
                        <span className="font-extrabold text-slate-900">
                          {count} / {ALL_DASHBOARD_MODULES.length}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* VIEW MODE 2: KARTU PER PERAN (CARD VIEW WITH LIVE SIMULATOR) */}
      {viewLayout === 'cards' && (
        <div className="space-y-6">
          {/* Role Selector Tabs */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
                Pilih Role / Peran yang Ingin Dikonfigurasi ({allRolesList.length} Peran):
              </label>
              <button
                type="button"
                onClick={() => {
                  setEditingCustomRoleKey(null);
                  setIsAddCustomRoleModalOpen(true);
                }}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Role Kustom</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
              {allRolesList.map((r) => {
                const isSelected = selectedRole === r.role;
                const roleCount = r.isSuperAdmin
                  ? ALL_DASHBOARD_MODULES.length
                  : (rolePermissions[r.role]?.allowedModules || []).length;

                return (
                  <button
                    key={r.role}
                    type="button"
                    onClick={() => setSelectedRole(r.role)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-indigo-50/80 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
                        : 'bg-slate-50/70 hover:bg-slate-100/80 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-2">
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border truncate ${r.badgeColor}`}
                      >
                        {r.shortLabel}
                      </span>
                      {r.isSuperAdmin ? (
                        <span className="text-[9px] font-bold text-purple-700 bg-purple-100 px-1.5 py-0.2 rounded shrink-0">
                          Root
                        </span>
                      ) : r.isCustom ? (
                        <span className="text-[9px] font-bold text-indigo-700 bg-indigo-100 px-1.5 py-0.2 rounded shrink-0">
                          Kustom
                        </span>
                      ) : null}
                    </div>
                    <div className="space-y-1">
                      <p
                        className={`text-xs font-bold truncate ${
                          isSelected ? 'text-indigo-900' : 'text-slate-800'
                        }`}
                      >
                        {r.role}
                      </p>
                      <p className="text-[11px] text-slate-500 flex items-center justify-between">
                        <span>Menu Aktif:</span>
                        <strong
                          className={`font-mono ${
                            isSelected ? 'text-indigo-700' : 'text-slate-700'
                          }`}
                        >
                          {roleCount}/{ALL_DASHBOARD_MODULES.length} Menu
                        </strong>
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Role Status Strip */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-base shadow-xs shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 text-sm">{selectedRole}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800">
                      {allowedCount} Modul Terbuka
                    </span>
                    {isCurrentSuperAdmin && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                        Akses Permanen Root
                      </span>
                    )}
                  </div>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    {allRolesList.find((r) => r.role === selectedRole)?.description ||
                      activeRoleConfig.description}
                  </p>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex items-center gap-2 flex-wrap">
                {!isCurrentSuperAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={handleSelectAllModules}
                      className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg font-semibold transition-colors cursor-pointer"
                    >
                      Buka Semua ({ALL_DASHBOARD_MODULES.length}/{ALL_DASHBOARD_MODULES.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleAllModulesForRole(selectedRole, false)}
                      className="px-3 py-1.5 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-lg font-semibold transition-colors cursor-pointer"
                    >
                      Tutup Semua
                    </button>
                    {!STANDARD_ROLE_NAMES.has(selectedRole) && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const cur = rolePermissions[selectedRole];
                            setEditingCustomRoleKey(selectedRole);
                            setCustomRoleDraft({
                              roleName: selectedRole,
                              shortLabel: cur?.shortLabel || selectedRole,
                              description: cur?.description || '',
                              badgeColor:
                                cur?.badgeColor ||
                                'bg-indigo-100 text-indigo-800 border-indigo-200',
                              cloneFromRole: 'Operations Manager',
                            });
                            setIsAddCustomRoleModalOpen(true);
                          }}
                          className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Edit Role</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomRole(selectedRole)}
                          className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Hapus Role</span>
                        </button>
                      </>
                    )}
                    {STANDARD_ROLE_NAMES.has(selectedRole) && (
                      <button
                        type="button"
                        onClick={handleResetToDefaultPreset}
                        className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg font-semibold transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3 text-slate-400" />
                        <span>Preset Standar</span>
                      </button>
                    )}
                  </>
                )}

                {onSwitchAdminUserRole && (
                  <button
                    type="button"
                    onClick={() => {
                      onSwitchAdminUserRole(selectedRole);
                      triggerToast(
                        `Beralih simulasi ke peran: ${selectedRole}. Cek menu sidebar sekarang!`
                      );
                    }}
                    className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5 text-amber-300" />
                    <span>Uji Coba Peran Ini</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Main Grid: Modules Visibility Cards + Live Sidebar Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Cols: Modules List & Toggles */}
            <div className="lg:col-span-2 space-y-4">
              {/* Search & Category Filter */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center gap-3">
                <div className="relative flex-1 w-full">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Cari modul (contoh: Karyawan, Gaji, Cuti, Pajak)..."
                    value={searchModuleQuery}
                    onChange={(e) => setSearchModuleQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>

                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium w-full sm:w-auto"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c === 'ALL' ? 'Semua Kategori' : c}
                    </option>
                  ))}
                </select>
              </div>

              {/* Module Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredModules.map((module) => {
                  const Icon = module.icon;
                  const isAllowed =
                    isCurrentSuperAdmin ||
                    (activeRoleConfig.allowedModules || []).includes(module.id);

                  return (
                    <div
                      key={module.id}
                      onClick={() => !isCurrentSuperAdmin && handleToggleModule(module.id)}
                      className={`p-4 rounded-2xl border transition-all select-none ${
                        isCurrentSuperAdmin ? 'cursor-default' : 'cursor-pointer'
                      } ${
                        isAllowed
                          ? 'bg-white border-amber-300/80 shadow-xs ring-1 ring-amber-500/10 hover:border-amber-400'
                          : 'bg-slate-50/70 border-slate-200 opacity-65 hover:opacity-85 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                              isAllowed
                                ? 'bg-amber-50 text-amber-600 border border-amber-200'
                                : 'bg-slate-200 text-slate-500 border border-slate-300'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`text-xs font-bold leading-tight ${
                                  isAllowed ? 'text-slate-900' : 'text-slate-500 line-through'
                                }`}
                              >
                                {module.label}
                              </span>
                              {module.sensitive && (
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200">
                                  Sensitif
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-400 block font-medium">
                              {module.category}
                            </span>
                            <p className="text-[11px] text-slate-600 leading-relaxed">
                              {module.description}
                            </p>
                          </div>
                        </div>

                        {/* Toggle Switch Component */}
                        <div className="shrink-0 pt-0.5">
                          <div
                            className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center ${
                              isAllowed ? 'bg-amber-600 justify-end' : 'bg-slate-300 justify-start'
                            }`}
                          >
                            <div className="w-5 h-5 rounded-full bg-white shadow-xs flex items-center justify-center">
                              {isAllowed ? (
                                <Check className="w-3 h-3 text-amber-600" />
                              ) : (
                                <X className="w-3 h-3 text-slate-400" />
                              )}
                            </div>
                          </div>
                          <span
                            className={`text-[9px] font-bold block text-center mt-1 ${
                              isAllowed ? 'text-amber-700' : 'text-slate-400'
                            }`}
                          >
                            {isAllowed ? 'Aktif' : 'Tutup'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Col: Live Sidebar Preview Simulator */}
            <div className="space-y-4">
              <div className="bg-slate-900 text-slate-200 p-5 rounded-2xl border border-slate-800 shadow-lg sticky top-6">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                    <span className="text-xs font-bold text-white tracking-wide">
                      Simulasi Tampilan Sidebar ({selectedRole})
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-amber-400 bg-amber-950/80 px-2 py-0.5 rounded border border-amber-800/60">
                    {allowedCount}/{ALL_DASHBOARD_MODULES.length} Menu
                  </span>
                </div>

                <p className="text-[11px] text-slate-400 mb-3 leading-relaxed">
                  Berikut adalah menu navigasi yang akan terlihat di sidebar kiri ketika staf dengan
                  role <strong className="text-slate-200">{selectedRole}</strong> login:
                </p>

                <div className="space-y-1 max-h-[520px] overflow-y-auto pr-1">
                  {ALL_DASHBOARD_MODULES.map((mod) => {
                    const Icon = mod.icon;
                    const isVisible =
                      isCurrentSuperAdmin ||
                      (activeRoleConfig.allowedModules || []).includes(mod.id);

                    if (isVisible) {
                      return (
                        <div
                          key={mod.id}
                          className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium bg-slate-800/80 text-amber-300 border border-slate-700/60 group transition-all"
                        >
                          <div className="flex items-center gap-2.5 truncate">
                            <Icon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            <span className="truncate text-slate-200">{mod.label}</span>
                          </div>
                          <span className="text-[9px] font-bold text-amber-400 bg-amber-950/90 px-1.5 py-0.5 rounded border border-amber-800/40 shrink-0">
                            Aktif
                          </span>
                        </div>
                      );
                    } else {
                      return (
                        <div
                          key={mod.id}
                          className="flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-950/40 text-slate-600 border border-slate-800/40 line-through select-none"
                        >
                          <div className="flex items-center gap-2.5 truncate">
                            <Icon className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                            <span className="truncate text-slate-600">{mod.label}</span>
                          </div>
                          <span className="text-[9px] font-semibold text-slate-500 flex items-center gap-1 shrink-0">
                            <Lock className="w-2.5 h-2.5" />
                            <span>Tutup</span>
                          </span>
                        </div>
                      );
                    }
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* BAGIAN MANAJEMEN AKUN ADMIN RESMI & MAPPING ROLE (SELALU TAMPIL DI BAWAH */}
      {/* ATAU SAAT TAB AKUN EMAIL ADMIN DIPILIH)                                  */}
      {/* ======================================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 flex-wrap">
                <span>Manajemen Akun Email Administrator Resmi &amp; Mapping Role RBAC</span>
                <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {allowedAdminsList.length} Email Terdaftar
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Tambahkan alamat email resmi staf dan pasangkan dengan <strong>Role Spesifik</strong>{' '}
                (termasuk role kustom baru seperti <em>Admin Absensi</em>, <em>Staff Payroll</em>,{' '}
                <em>Admin Personalia</em>). Ketika staf login menggunakan email tersebut, sidebar &amp;
                hak akses halaman akan otomatis menyesuaikan role yang dipasang.
              </p>
            </div>
          </div>
        </div>

        {/* Form Tambah Email Staf & Mapping Role */}
        <form
          onSubmit={handleAddAdminAccount}
          className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-indigo-600" />
              <span>Daftarkan Email Staf / Admin Baru &amp; Pasang Role</span>
            </span>

            {employees.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-500 font-medium">
                  Isi Cepat dari Data Karyawan:
                </span>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const emp = employees.find((x) => x.id === e.target.value);
                    if (emp) {
                      setNewAdminForm((prev) => ({
                        ...prev,
                        name: emp.fullName,
                        email: emp.email || emp.googleEmail || prev.email,
                        department: emp.department || prev.department,
                      }));
                    }
                  }}
                  className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 font-semibold"
                >
                  <option value="">-- Pilih Staf --</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.fullName} ({emp.email || emp.nik})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 text-xs">
            <div className="lg:col-span-3">
              <label className="block font-bold text-slate-700 mb-1">
                Email Resmi Staf / Admin *
              </label>
              <input
                type="email"
                required
                placeholder="contoh: staf.absensi@gmail.com"
                value={newAdminForm.email}
                onChange={(e) =>
                  setNewAdminForm((prev) => ({ ...prev, email: e.target.value }))
                }
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 font-mono focus:outline-hidden focus:border-indigo-500"
              />
            </div>

            <div className="lg:col-span-3">
              <label className="block font-bold text-slate-700 mb-1">
                Nama Lengkap Staf *
              </label>
              <input
                type="text"
                required
                placeholder="Nama Pengelola / Staf"
                value={newAdminForm.name}
                onChange={(e) =>
                  setNewAdminForm((prev) => ({ ...prev, name: e.target.value }))
                }
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:border-indigo-500"
              />
            </div>

            <div className="lg:col-span-3">
              <label className="block font-bold text-slate-700 mb-1">
                Pilih Role RBAC Aktif *
              </label>
              <select
                value={newAdminForm.role}
                onChange={(e) =>
                  setNewAdminForm((prev) => ({ ...prev, role: e.target.value }))
                }
                className="w-full px-3 py-2 bg-white border border-indigo-300 rounded-xl text-xs text-indigo-950 font-bold focus:outline-hidden focus:border-indigo-600"
              >
                {allRolesList.map((r) => (
                  <option key={r.role} value={r.role}>
                    {r.role} {r.isCustom ? '(Kustom)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3">
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-700">
                  Kata Sandi Login (Min. 6)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const pwd = generateStrongPassword(10);
                    setNewAdminForm((prev) => ({ ...prev, accessPin: pwd }));
                    setShowNewAdminPassword(true);
                  }}
                  className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5 cursor-pointer"
                  title="Generate Kata Sandi kuat (Huruf, Angka & Simbol)"
                >
                  <RefreshCw className="w-2.5 h-2.5" />
                  <span>Otomatis</span>
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <input
                    type={showNewAdminPassword ? 'text' : 'password'}
                    placeholder="Huruf+Angka+Simbol"
                    maxLength={PASSWORD_MAX_LENGTH}
                    value={newAdminForm.accessPin}
                    onChange={(e) =>
                      setNewAdminForm((prev) => ({
                        ...prev,
                        accessPin: e.target.value.slice(0, PASSWORD_MAX_LENGTH),
                      }))
                    }
                    className="w-full pl-3 pr-8 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 font-mono focus:outline-hidden focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewAdminPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    title={showNewAdminPassword ? 'Sembunyikan' : 'Tampilkan'}
                  >
                    {showNewAdminPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={isSavingAdminPin}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-1 shrink-0 shadow-xs cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah</span>
                </button>
              </div>
              {newAdminForm.accessPin.trim().length > 0 && (
                <p
                  className={`text-[10px] mt-1 font-medium ${
                    validatePasswordPolicy(newAdminForm.accessPin.trim()).valid
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                  }`}
                >
                  {validatePasswordPolicy(newAdminForm.accessPin.trim()).valid
                    ? '✓ Memenuhi syarat (akan di-hash sebelum disimpan)'
                    : validatePasswordPolicy(newAdminForm.accessPin.trim()).message}
                </p>
              )}
            </div>
          </div>
        </form>

        {/* Search & Table of Registered Admin Emails and Mapped Roles */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="relative max-w-md w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Cari email staf, nama, atau role..."
                value={adminAccountSearch}
                onChange={(e) => setAdminAccountSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
              />
            </div>
            <span className="text-[11px] text-slate-500">
              Ubah dropdown <strong>Role yang Terpasang</strong> pada tabel di bawah untuk mengganti hak akses staf secara real-time.
            </span>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white font-bold">
                  <th className="py-3 px-4">Nama &amp; Email Administrator Resmi</th>
                  <th className="py-3 px-3">Role yang Terpasang (Dropdown Seluruh Role)</th>
                  <th className="py-3 px-3 text-center">Akses Modul</th>
                  <th className="py-3 px-3 text-center">Status Login</th>
                  <th className="py-3 px-4 text-right">Aksi &amp; Simulasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAdminsList.map((acc) => {
                  const isMasterRoot = acc.email.toLowerCase() === 'jpexakun7@gmail.com';
                  const roleModulesCount =
                    acc.role === 'Super Admin'
                      ? ALL_DASHBOARD_MODULES.length
                      : (rolePermissions[acc.role]?.allowedModules || []).length;

                  return (
                    <tr
                      key={acc.id}
                      className={`hover:bg-slate-50/90 transition-colors ${
                        acc.status === 'suspended' ? 'opacity-60 bg-rose-50/20' : ''
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              acc.avatarUrl ||
                              `https://ui-avatars.com/api/?name=${encodeURIComponent(acc.name)}&background=6366f1&color=fff`
                            }
                            alt={acc.name}
                            className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-200 shrink-0"
                          />
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{acc.name}</span>
                              {isMasterRoot && (
                                <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-purple-100 text-purple-800 border border-purple-200">
                                  Master Root
                                </span>
                              )}
                            </div>
                            <div className="font-mono text-[11px] text-indigo-600 flex items-center gap-1 mt-0.5">
                              <Mail className="w-3 h-3 shrink-0" />
                              <span>{acc.email}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <select
                          disabled={isMasterRoot}
                          value={acc.role}
                          onChange={(e) =>
                            handleChangeAdminAccountRole(acc.id, e.target.value)
                          }
                          className="w-full max-w-[240px] px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-hidden focus:border-indigo-600 disabled:bg-slate-100 disabled:text-purple-800"
                        >
                          {allRolesList.map((r) => (
                            <option key={r.role} value={r.role}>
                              {r.role} {r.isCustom ? '(Kustom)' : ''}
                            </option>
                          ))}
                          {!allRolesList.some((r) => r.role === acc.role) && (
                            <option value={acc.role}>{acc.role}</option>
                          )}
                        </select>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-mono font-bold text-[11px]">
                          {roleModulesCount} / {ALL_DASHBOARD_MODULES.length} Menu
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              acc.status === 'active'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                acc.status === 'active' ? 'bg-emerald-500' : 'bg-rose-500'
                              }`}
                            />
                            {acc.status === 'active' ? 'Aktif' : 'Nonaktif'}
                          </span>
                          {hasConfiguredAdminPasswordForEmail(acc.email) ||
                          Boolean(
                            companyConfig.securitySettings?.adminPinHashMap?.[
                              acc.email.trim().toLowerCase()
                            ]
                          ) ? (
                            <span className="text-[9px] font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">
                              Sandi Terenkripsi
                            </span>
                          ) : (
                            <span className="text-[9px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                              Sandi Belum Diatur
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleOpenPasswordModal(acc)}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                            title={`Atur atau reset Kata Sandi login untuk ${acc.email}`}
                          >
                            <KeyRound className="w-3 h-3 text-amber-600" />
                            <span>Kata Sandi</span>
                          </button>

                          {onSwitchAdminUserRole && (
                            <button
                              type="button"
                              onClick={() => {
                                onSwitchAdminUserRole(acc.role);
                                triggerToast(
                                  `Simulasi tampilan staf "${acc.name}" dengan role "${acc.role}" aktif!`
                                );
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                              title={`Uji tampilan sidebar saat ${acc.email} login`}
                            >
                              <Zap className="w-3 h-3 text-amber-500" />
                              <span>Uji Role</span>
                            </button>
                          )}

                          {!isMasterRoot && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleToggleAdminAccountStatus(acc.id)}
                                className={`p-1.5 rounded-lg border cursor-pointer ${
                                  acc.status === 'active'
                                    ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200'
                                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                                }`}
                                title={
                                  acc.status === 'active'
                                    ? 'Tangguhkan akses login email ini'
                                    : 'Aktifkan kembali akses login'
                                }
                              >
                                {acc.status === 'active' ? (
                                  <UserX className="w-3.5 h-3.5" />
                                ) : (
                                  <UserCheck className="w-3.5 h-3.5" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteAdminAccount(acc.id)}
                                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 cursor-pointer"
                                title="Hapus email admin ini"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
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

      {/* MODAL ATUR / UBAH KATA SANDI ADMIN PER AKUN */}
      {passwordModalTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden animate-fade-in">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
              <div className="flex items-center gap-2.5 min-w-0">
                <KeyRound className="w-5 h-5 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <h3 className="font-bold text-sm truncate">
                    Atur Kata Sandi Login Admin
                  </h3>
                  <p className="text-[11px] text-slate-300 truncate font-mono">
                    {passwordModalTarget.email} ({passwordModalTarget.role})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPasswordModalTarget(null)}
                className="text-slate-400 hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModalPassword} className="p-5 space-y-4 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700">
                    Kata Sandi Baru *
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const pwd = generateStrongPassword(10);
                        setModalNewPassword(pwd);
                        setModalConfirmPassword(pwd);
                        setShowModalPassword(true);
                        setModalPasswordError(null);
                      }}
                      className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Buat Otomatis</span>
                    </button>
                    {modalNewPassword && (
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(modalNewPassword);
                          triggerToast('Kata sandi sementara disalin ke clipboard.');
                        }}
                        className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-0.5 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Salin</span>
                      </button>
                    )}
                  </div>
                </div>
                <div className="relative">
                  <input
                    type={showModalPassword ? 'text' : 'password'}
                    required
                    maxLength={PASSWORD_MAX_LENGTH}
                    placeholder="Contoh: Staf@2026!"
                    value={modalNewPassword}
                    onChange={(e) => {
                      setModalNewPassword(e.target.value.slice(0, PASSWORD_MAX_LENGTH));
                      setModalPasswordError(null);
                    }}
                    className="w-full pl-3.5 pr-9 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono text-slate-900 focus:outline-hidden focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowModalPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showModalPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {(() => {
                const check = validatePasswordPolicy(modalNewPassword.trim());
                return (
                  <div className="grid grid-cols-2 gap-1.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px]">
                    <span className={`flex items-center gap-1 ${check.checks.minLength ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                      <Check className="w-3.5 h-3.5 shrink-0" /> Min. {PASSWORD_MIN_LENGTH} karakter
                    </span>
                    <span className={`flex items-center gap-1 ${check.checks.hasLetter ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                      <Check className="w-3.5 h-3.5 shrink-0" /> Huruf (A-Z / a-z)
                    </span>
                    <span className={`flex items-center gap-1 ${check.checks.hasNumber ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                      <Check className="w-3.5 h-3.5 shrink-0" /> Angka (0-9)
                    </span>
                    <span className={`flex items-center gap-1 ${check.checks.hasSymbol ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                      <Check className="w-3.5 h-3.5 shrink-0" /> Simbol (!@#$%^&*)
                    </span>
                  </div>
                );
              })()}

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Konfirmasi Kata Sandi Baru *
                </label>
                <input
                  type={showModalPassword ? 'text' : 'password'}
                  required
                  maxLength={PASSWORD_MAX_LENGTH}
                  placeholder="Ketik ulang Kata Sandi baru"
                  value={modalConfirmPassword}
                  onChange={(e) => {
                    setModalConfirmPassword(e.target.value.slice(0, PASSWORD_MAX_LENGTH));
                    setModalPasswordError(null);
                  }}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono text-slate-900 focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              <p className="text-[11px] text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-xl p-2.5 leading-relaxed">
                Kata sandi akan langsung di-hash secara kriptografis (PBKDF2) sebelum disimpan ke Supabase. Hak akses role <strong>{passwordModalTarget.role}</strong> tetap terjaga penuh.
              </p>

              {modalPasswordError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                  {modalPasswordError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPasswordModalTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingModalPassword}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isUpdatingModalPassword ? 'Mengenkripsi & Menyimpan...' : 'Simpan Kata Sandi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH / EDIT ROLE KUSTOM BARU */}
      {isAddCustomRoleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden animate-fade-in">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
              <div className="flex items-center gap-2.5">
                <Shield className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-sm">
                  {editingCustomRoleKey
                    ? `Edit Role Kustom: ${editingCustomRoleKey}`
                    : 'Tambah Role Kustom Baru ke Matriks RBAC'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAddCustomRoleModalOpen(false);
                  setEditingCustomRoleKey(null);
                }}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomRole} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Role Kustom *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Admin Absensi, Staff Payroll, Lead HR"
                  value={customRoleDraft.roleName}
                  onChange={(e) =>
                    setCustomRoleDraft((prev) => ({
                      ...prev,
                      roleName: e.target.value,
                      shortLabel: prev.shortLabel || e.target.value,
                    }))
                  }
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-bold focus:outline-hidden focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Label Singkat Kolom Matriks
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Admin Absensi"
                  value={customRoleDraft.shortLabel}
                  onChange={(e) =>
                    setCustomRoleDraft((prev) => ({ ...prev, shortLabel: e.target.value }))
                  }
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-hidden focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Deskripsi Tugas &amp; Wewenang
                </label>
                <textarea
                  rows={2}
                  placeholder="Jelaskan tanggung jawab dan batasan modul role ini..."
                  value={customRoleDraft.description}
                  onChange={(e) =>
                    setCustomRoleDraft((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-hidden focus:border-indigo-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Warna Badge Role
                  </label>
                  <select
                    value={customRoleDraft.badgeColor}
                    onChange={(e) =>
                      setCustomRoleDraft((prev) => ({ ...prev, badgeColor: e.target.value }))
                    }
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-semibold"
                  >
                    <option value="bg-indigo-100 text-indigo-800 border-indigo-200">
                      Indigo Royal
                    </option>
                    <option value="bg-cyan-100 text-cyan-800 border-cyan-200">
                      Cyan Operasional
                    </option>
                    <option value="bg-emerald-100 text-emerald-800 border-emerald-200">
                      Emerald Hijau
                    </option>
                    <option value="bg-amber-100 text-amber-800 border-amber-200">
                      Amber Gold
                    </option>
                    <option value="bg-rose-100 text-rose-800 border-rose-200">
                      Rose Merah
                    </option>
                  </select>
                </div>

                {!editingCustomRoleKey && (
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Salin Akses Awal Dari
                    </label>
                    <select
                      value={customRoleDraft.cloneFromRole}
                      onChange={(e) =>
                        setCustomRoleDraft((prev) => ({
                          ...prev,
                          cloneFromRole: e.target.value,
                        }))
                      }
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-semibold"
                    >
                      {allRolesList
                        .filter((r) => !r.isSuperAdmin)
                        .map((r) => (
                          <option key={r.role} value={r.role}>
                            {r.role}
                          </option>
                        ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddCustomRoleModalOpen(false);
                    setEditingCustomRoleKey(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Simpan &amp; Tambahkan ke Matriks</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
