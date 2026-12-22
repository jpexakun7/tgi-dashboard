import React from 'react';
import {
  LayoutDashboard,
  Users,
  WalletCards,
  CalendarCheck2,
  CalendarDays,
  Clock,
  Percent,
  BarChart3,
  Settings,
  ChevronRight,
  Shield,
  HelpCircle,
  LogOut,
  Target,
  Receipt,
  History,
  UserCheck,
  Boxes,
  Award,
  HandCoins,
  SlidersHorizontal,
  FileMinus2,
  Gift,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { GoogleAdminUser, DashboardModule, CompanyConfig } from '../types';
import { isPayrollPeriodPastCutoff } from '../utils/formatters';

export type ActiveTab =
  | 'overview'
  | 'employees'
  | 'payroll'
  | 'part_time_payroll'
  | 'thr_management'
  | 'payroll_adjustments'
  | 'payroll_deductions'
  | 'bonus_management'
  | 'attendance'
  | 'work_shifts'
  | 'leave'
  | 'overtime'
  | 'reimbursement'
  | 'cash_advance'
  | 'assets'
  | 'performance_review'
  | 'tax_bpjs'
  | 'kpi_performance'
  | 'reports'
  | 'audit_logs'
  | 'roles_management'
  | 'settings';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  pendingLeavesCount: number;
  pendingOvertimeCount: number;
  pendingReimbursementsCount?: number;
  pendingCashAdvancesCount?: number;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  adminUser?: GoogleAdminUser | null;
  onLogout?: () => void;
  allowedModules?: DashboardModule[];
  onOpenEmployeePortal?: () => void;
  companyConfig?: CompanyConfig;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  pendingLeavesCount,
  pendingOvertimeCount,
  pendingReimbursementsCount = 0,
  pendingCashAdvancesCount = 0,
  isOpen,
  setIsOpen,
  isCollapsed = false,
  onToggleCollapse,
  adminUser,
  onLogout,
  allowedModules,
  onOpenEmployeePortal,
  companyConfig,
}) => {
  const activePeriodLabel = companyConfig?.currentPayrollPeriod || 'November 2026';
  const cutOffEndDay = companyConfig?.cutOffEndDay || 25;
  const isPeriodArchivedOrLocked = Boolean(
    (companyConfig?.lockedPayrollPeriods || []).includes(activePeriodLabel) ||
      isPayrollPeriodPastCutoff(
        activePeriodLabel,
        new Date(),
        companyConfig?.cutOffStartDay || 26,
        cutOffEndDay
      )
  );
  const menuItems = [
    {
      id: 'overview' as ActiveTab,
      label: 'Ringkasan Dashboard',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'employees' as ActiveTab,
      label: 'Data Karyawan',
      icon: Users,
      badge: null,
    },
    {
      id: 'payroll' as ActiveTab,
      label: 'Penggajian (Payroll)',
      icon: WalletCards,
      badge: 'Aktif',
      badgeColor: 'bg-amber-100 text-amber-800',
    },
    {
      id: 'part_time_payroll' as ActiveTab,
      label: 'Payroll Part-Time (Minggu)',
      icon: Clock,
      badge: 'Mingguan',
      badgeColor: 'bg-orange-100 text-orange-800',
    },
    {
      id: 'thr_management' as ActiveTab,
      label: 'THR & Hari Raya',
      icon: Gift,
      badge: 'THR',
      badgeColor: 'bg-amber-100 text-amber-800',
    },
    {
      id: 'payroll_adjustments' as ActiveTab,
      label: 'Tunjangan & Kedisiplinan',
      icon: SlidersHorizontal,
      badge: 'Penyesuaian',
      badgeColor: 'bg-indigo-100 text-indigo-800',
    },
    {
      id: 'payroll_deductions' as ActiveTab,
      label: 'Potongan Absensi & Kasbon',
      icon: FileMinus2,
      badge: 'Pengurangan',
      badgeColor: 'bg-rose-100 text-rose-800',
    },
    {
      id: 'bonus_management' as ActiveTab,
      label: 'Manajemen Bonus',
      icon: Award,
      badge: 'Apresiasi',
      badgeColor: 'bg-amber-100 text-amber-800',
    },
    {
      id: 'attendance' as ActiveTab,
      label: 'Presensi & Absensi',
      icon: CalendarCheck2,
      badge: null,
    },
    {
      id: 'work_shifts' as ActiveTab,
      label: 'Jadwal & Shift Kerja',
      icon: Clock,
      badge: 'Multi-Shift',
      badgeColor: 'bg-amber-100 text-amber-800',
    },
    {
      id: 'leave' as ActiveTab,
      label: 'Cuti & Izin',
      icon: CalendarDays,
      badge: pendingLeavesCount > 0 ? `${pendingLeavesCount}` : null,
      badgeColor: 'bg-amber-100 text-amber-800',
    },
    {
      id: 'overtime' as ActiveTab,
      label: 'Klaim Lembur',
      icon: Clock,
      badge: pendingOvertimeCount > 0 ? `${pendingOvertimeCount}` : null,
      badgeColor: 'bg-indigo-100 text-indigo-800',
    },
    {
      id: 'reimbursement' as ActiveTab,
      label: 'Klaim Reimbursement',
      icon: Receipt,
      badge: pendingReimbursementsCount > 0 ? `${pendingReimbursementsCount}` : null,
      badgeColor: 'bg-rose-100 text-rose-800',
    },
    {
      id: 'cash_advance' as ActiveTab,
      label: 'Kasbon & Pinjaman',
      icon: HandCoins,
      badge: pendingCashAdvancesCount > 0 ? `${pendingCashAdvancesCount}` : 'Cicilan',
      badgeColor:
        pendingCashAdvancesCount > 0
          ? 'bg-amber-100 text-amber-800'
          : 'bg-amber-100 text-amber-800',
    },
    {
      id: 'assets' as ActiveTab,
      label: 'Manajemen Aset',
      icon: Boxes,
      badge: 'Inventaris',
      badgeColor: 'bg-amber-100 text-amber-800',
    },
    {
      id: 'tax_bpjs' as ActiveTab,
      label: 'Pajak PPh 21 & BPJS',
      icon: Percent,
      badge: 'TER 2026',
      badgeColor: 'bg-purple-100 text-purple-800',
    },
    {
      id: 'performance_review' as ActiveTab,
      label: 'Performance Review',
      icon: Award,
      badge: 'KPI & Bonus',
      badgeColor: 'bg-indigo-100 text-indigo-800',
    },
    {
      id: 'kpi_performance' as ActiveTab,
      label: 'Kinerja KPI Departemen',
      icon: Target,
      badge: 'Analisis',
      badgeColor: 'bg-amber-100 text-amber-800',
    },
    {
      id: 'reports' as ActiveTab,
      label: 'Laporan & Rekap',
      icon: BarChart3,
      badge: null,
    },
    {
      id: 'audit_logs' as ActiveTab,
      label: 'Log Aktivitas Sistem',
      icon: History,
      badge: 'Audit',
      badgeColor: 'bg-indigo-100 text-indigo-800',
    },
    {
      id: 'roles_management' as ActiveTab,
      label: 'Hak Akses & Role',
      icon: Shield,
      badge: 'RBAC',
      badgeColor: 'bg-purple-100 text-purple-800',
    },
    {
      id: 'settings' as ActiveTab,
      label: 'Setting Kata Sandi & Sistem',
      icon: Settings,
      badge: 'Kata Sandi',
      badgeColor: 'bg-purple-100 text-purple-800',
      path: 'settings',
    },
  ];

  return (
    <>
      {/* Mobile / Tablet (<1024px) Slide-Over Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container: Slide-over Drawer below 1024px (lg), Collapsible w-64 <-> w-20 on Desktop (lg+) */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 ${
          isCollapsed ? 'lg:w-20' : 'lg:w-64'
        } bg-[#121212] text-neutral-300 flex flex-col shrink-0 transition-all duration-300 ease-in-out border-r border-amber-500/20 lg:static lg:z-auto lg:translate-x-0 ${
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div
          className={`h-16 px-4 flex items-center justify-between gap-2 border-b border-amber-500/20 bg-neutral-950/80 ${
            isCollapsed ? 'lg:px-2 lg:justify-center' : ''
          }`}
        >
          <div
            className={`flex items-center gap-3 min-w-0 ${
              isCollapsed ? 'lg:justify-center' : ''
            }`}
          >
            <div
              onClick={onToggleCollapse}
              title={
                isCollapsed
                  ? 'Lebarkan Sidebar Navigasi (Tampilkan Teks)'
                  : 'TGI Dashboard — Klik tombol di kanan untuk menciutkan sidebar'
              }
              className={`w-10 h-10 rounded-xl bg-[#161616] border border-amber-500/40 flex items-center justify-center shadow-lg shadow-amber-500/15 shrink-0 overflow-hidden ${
                isCollapsed ? 'lg:cursor-pointer' : ''
              }`}
            >
              <img
                src="/assets/aistudio/WhatsApp_Image_2026-11-25_at_09.41.19_a4e57460.jpeg"
                alt="TGI Logo"
                className="w-full h-full object-cover object-center scale-125 select-none"
              />
            </div>
            <div className={`flex flex-col min-w-0 ${isCollapsed ? 'lg:hidden' : ''}`}>
              <span className="font-bold text-white text-base tracking-wide flex items-center gap-1.5 truncate">
                TGI Dashboard
              </span>
              <span className="text-[11px] text-amber-400 font-medium truncate">
                Platform Penggajian &amp; HR
              </span>
            </div>
          </div>

          {/* Desktop Toggle Button (w-64 <-> w-20) */}
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className={`hidden lg:inline-flex items-center justify-center p-1.5 rounded-lg text-neutral-400 hover:text-amber-300 hover:bg-amber-500/10 border border-transparent hover:border-amber-500/30 transition-colors cursor-pointer shrink-0 ${
                isCollapsed ? 'lg:hidden' : ''
              }`}
              title="Ciutkan Sidebar (Mode Ikon Saja)"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}

          {/* Mobile Drawer Close Button (<1024px) */}
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="lg:hidden inline-flex items-center justify-center p-1.5 rounded-lg text-neutral-400 hover:text-amber-300 hover:bg-amber-500/10 transition-colors cursor-pointer shrink-0"
            title="Tutup Menu Sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Desktop Expand Trigger Bar when Collapsed (w-20 mode) */}
        {onToggleCollapse && isCollapsed && (
          <div className="hidden lg:flex justify-center py-2 border-b border-amber-500/20 bg-neutral-950/90">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="p-2 rounded-xl bg-neutral-900/90 hover:bg-amber-500/20 text-amber-400 hover:text-amber-300 border border-amber-500/25 hover:border-amber-500/40 transition-all cursor-pointer"
              title="Lebarkan Sidebar (w-64)"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Company Quick Badge */}
        <div
          className={`px-4 py-3 mx-3 my-3 rounded-xl bg-neutral-900/90 border border-amber-500/25 flex items-center gap-2.5 ${
            isCollapsed ? 'lg:mx-2 lg:px-2 lg:py-2.5 lg:justify-center' : ''
          }`}
          title={`${companyConfig?.companyName || 'Tas Grosir Import'} • Periode: ${activePeriodLabel} (Cut-off ${cutOffEndDay})`}
        >
          <div
            className="w-2.5 h-2.5 rounded-full shrink-0 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)] animate-pulse"
          />
          <div className={`overflow-hidden min-w-0 flex-1 ${isCollapsed ? 'lg:hidden' : ''}`}>
            <div className="flex items-center justify-between gap-1">
              <p className="text-xs font-medium text-neutral-100 truncate">
                {companyConfig?.companyName || 'Tas Grosir Import'}
              </p>
              {isPeriodArchivedOrLocked && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[9px] font-bold shrink-0">
                  <Lock className="w-2.5 h-2.5" />
                  Arsip
                </span>
              )}
            </div>
            <p className="text-[10px] text-neutral-400 truncate">
              Periode: {activePeriodLabel} (Cut-off {cutOffEndDay})
            </p>
          </div>
        </div>

        {/* Navigation Menu */}
        <div className={`flex-1 overflow-y-auto px-3 py-2 space-y-1 ${isCollapsed ? 'lg:px-2' : ''}`}>
          {onOpenEmployeePortal && (
            <div className="pb-2">
              <button
                type="button"
                onClick={() => {
                  onOpenEmployeePortal();
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between p-2.5 rounded-xl bg-gradient-to-r from-amber-500/15 via-amber-600/10 to-neutral-900 hover:from-amber-500/25 hover:via-amber-600/20 hover:to-neutral-900 border border-amber-500/40 text-amber-300 text-xs font-bold transition-all group cursor-pointer shadow-xs ${
                  isCollapsed ? 'lg:justify-center lg:px-2' : ''
                }`}
                title="Buka Portal Layanan Mandiri Karyawan (Self-Service)"
              >
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform shrink-0" />
                  <span className={isCollapsed ? 'lg:hidden' : ''}>Portal Karyawan</span>
                </div>
                <span
                  className={`text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.5 rounded font-semibold ${
                    isCollapsed ? 'lg:hidden' : ''
                  }`}
                >
                  Self-Service
                </span>
              </button>
            </div>
          )}

          {/* Quick Nav: Pengaturan Sistem (RBAC & Config) - Hanya tampil jika role memiliki akses settings */}
          {((adminUser?.role === 'admin' ? 'Super Admin' : (adminUser?.role || 'Super Admin')) ===
            'Super Admin' ||
            !allowedModules ||
            allowedModules.includes('settings' as any)) && (
            <div className="pb-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('settings');
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-bold transition-all group cursor-pointer shadow-xs ${
                  isCollapsed ? 'lg:justify-center lg:px-2' : ''
                } ${
                  activeTab === 'settings'
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-600 text-neutral-950 border-amber-400 shadow-md shadow-amber-500/20'
                    : 'bg-neutral-900/80 hover:bg-amber-500/10 border-amber-500/20 text-neutral-200 hover:text-amber-300 hover:border-amber-500/40'
                }`}
                title="Buka Pengaturan Sistem, Konfigurasi Payroll & Hak Akses Role RBAC"
              >
                <div className="flex items-center gap-2">
                  <Settings
                    className={`w-4 h-4 shrink-0 ${
                      activeTab === 'settings'
                        ? 'text-neutral-950'
                        : 'text-amber-400 group-hover:rotate-45'
                    } transition-transform duration-300`}
                  />
                  <span className={isCollapsed ? 'lg:hidden' : ''}>Pengaturan Sistem</span>
                </div>
                <span
                  className={`text-[9px] px-1.5 py-0.5 rounded font-extrabold uppercase tracking-wider ${
                    isCollapsed ? 'lg:hidden' : ''
                  } ${
                    activeTab === 'settings'
                      ? 'bg-black/20 text-neutral-950'
                      : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  RBAC &amp; Config
                </span>
              </button>
            </div>
          )}

          <div
            className={`flex items-center justify-between px-3 py-1.5 ${
              isCollapsed ? 'lg:hidden' : ''
            }`}
          >
            <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
              Menu Utama
            </p>
            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30 truncate max-w-[115px]">
              {adminUser?.role === 'admin' ? 'Super Admin' : (adminUser?.role || 'Admin')}
            </span>
          </div>
          {(() => {
            const userRole = adminUser?.role === 'admin' ? 'Super Admin' : (adminUser?.role || 'Super Admin');
            const visibleMenuItems = menuItems.filter((item) => {
              if (userRole === 'Super Admin') return true;
              if (!allowedModules) return true;
              return allowedModules.includes(item.id as any);
            });

            return visibleMenuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsOpen(false);
                  }}
                  title={item.badge ? `${item.label} (${item.badge})` : item.label}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-all group cursor-pointer relative ${
                    isCollapsed ? 'lg:justify-center lg:px-2' : ''
                  } ${
                    isActive
                      ? 'bg-gradient-to-r from-amber-500 to-yellow-600 text-neutral-950 font-bold shadow-md shadow-amber-500/20'
                      : 'text-neutral-300 font-medium hover:bg-amber-500/10 hover:text-amber-300'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isActive ? 'text-neutral-950' : 'text-neutral-400 group-hover:text-amber-400'
                    }`}
                  />
                  <span className={`flex-1 text-left truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                    {item.label}
                  </span>
                  {item.badge && (
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-bold rounded-md uppercase shrink-0 ${
                        isCollapsed ? 'lg:hidden' : ''
                      } ${isActive ? 'bg-black/20 text-neutral-950' : item.badgeColor}`}
                    >
                      {item.badge}
                    </span>
                  )}
                  {isActive && (
                    <ChevronRight
                      className={`w-3.5 h-3.5 text-neutral-950/75 shrink-0 ${
                        isCollapsed ? 'lg:hidden' : ''
                      }`}
                    />
                  )}
                </button>
              );
            });
          })()}
        </div>

        {/* Help / Support box */}
        <div
          className={`px-4 py-3 mx-3 my-2 rounded-xl bg-gradient-to-br from-neutral-900/90 to-neutral-900/50 border border-amber-500/20 ${
            isCollapsed ? 'lg:hidden' : ''
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-neutral-200">
            <HelpCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Pusat Bantuan TGI</span>
          </div>
          <p className="text-[11px] text-neutral-400 mt-1">
            Panduan TER PPh 21, BPJS, &amp; ekspor bank BCA/Mandiri format.
          </p>
        </div>

        {/* Admin User Footer */}
        <div className={`p-3 border-t border-amber-500/20 bg-neutral-950/90 ${isCollapsed ? 'lg:p-2' : ''}`}>
          <div
            className={`flex items-center gap-2.5 p-2 rounded-xl bg-neutral-900/70 border border-amber-500/20 ${
              isCollapsed ? 'lg:flex-col lg:gap-2 lg:p-1.5' : ''
            }`}
          >
            <div className="relative shrink-0" title={adminUser?.email || 'Administrator Utama'}>
              <img
                src={
                  adminUser?.picture ||
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=128&h=128&q=80'
                }
                alt="Google Admin"
                className="w-9 h-9 rounded-full object-cover ring-2 ring-amber-500/50"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-neutral-950" />
            </div>
            <div className={`overflow-hidden flex-1 min-w-0 ${isCollapsed ? 'lg:hidden' : ''}`}>
              <p className="text-xs font-semibold text-neutral-100 truncate">
                {adminUser?.name || 'Administrator Utama'}
              </p>
              <p className="text-[10px] text-amber-400 truncate font-mono">
                {adminUser?.email || 'jpexakun7@gmail.com'}
              </p>
              <span className="inline-block text-[9px] font-bold text-amber-300 bg-amber-500/15 px-1.5 py-0.5 rounded border border-amber-500/30 truncate mt-0.5">
                {adminUser?.role === 'admin' ? 'Super Admin' : (adminUser?.role || 'Admin')}
              </span>
            </div>
            {((adminUser?.role === 'admin' ? 'Super Admin' : (adminUser?.role || 'Super Admin')) ===
              'Super Admin' ||
              !allowedModules ||
              allowedModules.includes('settings' as any)) && (
              <button
                onClick={() => {
                  setActiveTab('settings');
                  setIsOpen(false);
                }}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                  activeTab === 'settings'
                    ? 'text-amber-300 bg-amber-500/20 ring-1 ring-amber-500/40'
                    : 'text-neutral-400 hover:text-amber-300 hover:bg-amber-500/10'
                }`}
                title="Buka Pengaturan Sistem (RBAC & Konfigurasi)"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}
            {onLogout && (
              <button
                onClick={onLogout}
                className="p-1.5 text-neutral-400 hover:text-rose-400 hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer shrink-0"
                title="Keluar (Logout Google Admin)"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};

