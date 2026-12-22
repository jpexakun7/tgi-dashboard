import React, { useState, useEffect, useMemo, useRef, Suspense, lazy } from 'react';
import {
  initialEmployees,
  initialPayrollRecords,
  initialAttendanceRecords,
  initialLeaveRequests,
  initialOvertimeRequests,
  initialCompanyConfig,
  initialReimbursements,
  initialSystemAuditLogs,
  initialCompanyAssets,
  initialAssetHistoryLogs,
  initialPerformanceReviews,
  initialNotifications,
  initialCashAdvances,
  ensureDefaultOfficeBranches,
} from './mockData';
import {
  Employee,
  PayrollRecord,
  AttendanceRecord,
  LeaveRequest,
  OvertimeRequest,
  CompanyConfig,
  GoogleAdminUser,
  GoogleAdminAccount,
  GoogleAdminRole,
  ReimbursementClaim,
  SystemAuditLog,
  ActivityActionType,
  ActivityCategory,
  ActivitySeverity,
  CompanyAsset,
  AssetHistoryLog,
  AssetCondition,
  PerformanceReview,
  ReviewPeriodType,
  AppNotification,
  RolePermissionConfig,
  CashAdvance,
  CashAdvanceInstallment,
  WorkShift,
  AttendancePenaltyPolicy,
  PartTimeWorkLog,
  PartTimeWeeklyPayout,
  EmployeeBonus,
  EmployeeAdjustment,
  PayrollDeductionRecord,
  ThrPayoutRecord,
  DashboardModule,
  SundayWorkType,
} from './types';
import {
  calculatePayroll,
  getOvertimeMinutes,
  getOvertimeRatePerMinute,
  DEFAULT_WORK_SHIFTS,
  DEFAULT_ATTENDANCE_PENALTY_POLICY,
  getAttendancePenaltyPolicy,
  deduplicateDailyAttendances,
  calculateEmployeeAttendancePenalty,
  getEmployeeShift,
  evaluateAttendanceAgainstShift,
  getEmployeeHourlyRate,
  getEmployeeStandardDailyHours,
  isEmployeeWeeklyRestDay,
  getApprovedOvertimeHoursForEmployeeDate,
  STANDARD_WORK_HOURS_PER_DAY,
  isEmployeePartTime,
  normalizeEmploymentType,
  getEmployeeAdjustmentForPeriod,
  getEmployeePayrollDeductionForPeriod,
  getActiveEmployeeThrForPayslip,
  getEmployeeBonusesForPeriod,
  getCurrentRealTimePayrollPeriod,
  getActivePayrollPeriodByDate,
  getPreviousPayrollPeriod,
  isPayrollPeriodPastCutoff,
  getMonthlyCutoffDateRange,
  filterOvertimeRequestsForPeriod,
  normalizePeriodToYearMonth,
  addDaysToDateString,
  getDayOfWeekFromDateString,
  getJakartaIsoTimestamp,
  formatEndOfPeriodPrintDate,
  getJakartaDateString,
  getEffectiveOvertimeMinutesForPayroll,
  isSundayDateString,
  resolveSundayWorkType,
  calculateOvertimeBreakdown,
} from './utils/formatters';
import { computeHoursFromClockInOut } from './components/PartTimeLogs';
import { Sidebar, ActiveTab } from './components/Sidebar';
import { Header } from './components/Header';
import { PayslipModal } from './components/PayslipModal';
import { GoogleLoginView } from './components/GoogleLoginView';
import { SupabaseSyncModal } from './components/SupabaseSyncModal';
import { AdminPinAuthModal } from './components/AdminPinAuthModal';
import { WebPinGatekeeper } from './components/WebPinGatekeeper';

import { DashboardOverview } from './components/DashboardOverview';
import { EmployeeManagement } from './components/EmployeeManagement';
import { PayrollManagement } from './components/PayrollManagement';
import { AttendanceView } from './components/AttendanceView';
import { LeaveAndOvertime } from './components/LeaveAndOvertime';
import { ReimbursementView } from './components/ReimbursementView';
import { CashAdvanceView } from './components/CashAdvanceView';
import { AssetManagementView } from './components/AssetManagementView';
import { PerformanceReviewView } from './components/PerformanceReviewView';
import { TaxAndBpjsView } from './components/TaxAndBpjsView';
import { DepartmentKpiView } from './components/DepartmentKpiView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { AuditLogsView } from './components/AuditLogsView';
import { EmployeePortalView } from './components/EmployeePortalView';
import { RoleManagementView } from './components/RoleManagementView';
import { PartTimePayrollSummary } from './components/PartTimePayrollSummary';
import { BonusManagementView } from './components/BonusManagementView';
import { PayrollAdjustmentPanel } from './components/PayrollAdjustmentPanel';
import { PayrollDeductionPanel } from './components/PayrollDeductionPanel';
import { ThrManagementPanel } from './components/ThrManagementPanel';

import {
  checkSupabaseStatus,
  autoSeedSupabaseIfEmpty,
  fetchEmployeesFromSupabase,
  fetchEmployeeByIdFromSupabase,
  insertEmployeeToSupabase,
  updateEmployeeInSupabase,
  syncEmployeeLiveColumnsToSupabase,
  deleteEmployeeFromSupabase,
  fetchAssetsFromSupabase,
  insertAssetToSupabase,
  updateAssetInSupabase,
  deleteAssetFromSupabase,
  fetchPayrollsFromSupabase,
  upsertPayrollToSupabase,
  getSavedPayrollArchivesLocal,
  savePayrollArchivesLocal,
  upsertPayrollPeriodArchiveSnapshotToSupabase,
  getPayrollArchiveKey,
  fetchAttendancesFromSupabase,
  upsertAttendanceToSupabase,
  deleteAttendanceFromSupabase,
  fetchLeaveRequestsFromSupabase,
  upsertLeaveRequestToSupabase,
  fetchOvertimeRequestsFromSupabase,
  upsertOvertimeRequestToSupabase,
  saveSundayWorkTypeLocal,
  fetchReimbursementsFromSupabase,
  upsertReimbursementToSupabase,
  deleteReimbursementFromSupabase,
  SupabaseSyncStatus,
  dbToEmployee,
  dbToAsset,
  dbToPayroll,
  dbToAttendance,
  dbToLeave,
  dbToOvertime,
  dbToReimbursement,
  getDeletedEmployeeIds,
  addDeletedEmployeeId,
  removeDeletedEmployeeId,
  markEmployeesModified,
  isEmployeesModified,
  dbToLivestreamSession,
  getSavedPartTimeLogs,
  savePartTimeLogsLocal,
  getSavedPartTimePayouts,
  savePartTimePayoutsLocal,
  fetchPartTimeLogsFromSupabase,
  fetchPartTimeWeeklyPayoutsFromSupabase,
  upsertPartTimeLogToSupabase,
  generateSessionUuid,
  getEmployeeEmploymentMetaLocal,
  saveEmployeeEmploymentMetaLocal,
  applyPartTimeOverridesToEmployees,
  getSavedEmployeeBonuses,
  fetchEmployeeBonuses,
  addEmployeeBonus,
  markBonusAsRead,
  deleteEmployeeBonus,
  getSavedEmployeeAdjustments,
  fetchEmployeeAdjustments,
  upsertEmployeeAdjustment,
  deleteEmployeeAdjustment,
  getSavedPayrollDeductions,
  fetchPayrollDeductions,
  upsertPayrollDeduction,
  deletePayrollDeduction,
  getSavedThrPayouts,
  fetchThrPayoutsFromSupabase,
  upsertThrPayoutToSupabase,
  batchUpsertThrPayoutsToSupabase,
  fetchCashAdvancesFromSupabase,
  upsertCashAdvanceToSupabase,
  fetchCompanyConfigFromSupabase,
  upsertCompanyConfigToSupabase,
  notifySupabaseSyncStatus,
  SupabaseSyncToastPayload,
} from './services/supabaseService';
import {
  isAdminSessionVerified,
  isOfficialAdminEmail,
  getVerifiedAdminEmail,
  markAdminSessionVerified,
  markEmployeeSessionLocked,
  clearAllAuthSessions,
  sanitizeEmployeesListForStorage,
  hydrateEmployeesListFromStorage,
  registerAllowedAdminEmails,
  getMappedAdminRoleByEmail,
} from './services/authSecurityService';
import { supabase } from './lib/supabase';

function sanitizeAttendancesForStorage(records: AttendanceRecord[]): AttendanceRecord[] {
  if (!Array.isArray(records)) return [];
  return records.slice(0, 250).map((att) => {
    const cleanInPhoto =
      att.facePhotoSnapshot && att.facePhotoSnapshot.length > 1024
        ? undefined
        : att.facePhotoSnapshot;
    const cleanOutPhoto =
      att.checkOutPhotoSnapshot && att.checkOutPhotoSnapshot.length > 1024
        ? undefined
        : att.checkOutPhotoSnapshot;
    if (cleanInPhoto === att.facePhotoSnapshot && cleanOutPhoto === att.checkOutPhotoSnapshot) {
      return att;
    }
    const copy: AttendanceRecord = { ...att };
    if (!cleanInPhoto) delete copy.facePhotoSnapshot;
    if (!cleanOutPhoto) delete copy.checkOutPhotoSnapshot;
    return copy;
  });
}

function safeSetLocalStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    try {
      // Free up heavy cache keys if browser localStorage quota is full
      const rawAtts = localStorage.getItem('tgi_attendances_data');
      if (rawAtts && rawAtts.length > 100_000) {
        try {
          const parsedAtts = JSON.parse(rawAtts);
          if (Array.isArray(parsedAtts)) {
            localStorage.setItem(
              'tgi_attendances_data',
              JSON.stringify(sanitizeAttendancesForStorage(parsedAtts).slice(0, 100))
            );
          } else {
            localStorage.removeItem('tgi_attendances_data');
          }
        } catch {
          localStorage.removeItem('tgi_attendances_data');
        }
      }
      localStorage.removeItem('tgi_leave_attachments_map');
      localStorage.setItem(key, value);
    } catch {
      // Silently ignore if browser storage remains restricted
    }
  }
}

try {
  const existingRawAtts = localStorage.getItem('tgi_attendances_data');
  if (existingRawAtts && existingRawAtts.length > 250_000) {
    const parsed = JSON.parse(existingRawAtts);
    if (Array.isArray(parsed)) {
      localStorage.setItem(
        'tgi_attendances_data',
        JSON.stringify(sanitizeAttendancesForStorage(parsed))
      );
    } else {
      localStorage.removeItem('tgi_attendances_data');
    }
  }
} catch {
  try {
    localStorage.removeItem('tgi_attendances_data');
  } catch {
    // ignore
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddEmployeeModalOpen, setIsAddEmployeeModalOpen] = useState(false);
  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState(false);
  const [isSeedingSupabase, setIsSeedingSupabase] = useState(false);
  const [supabaseToast, setSupabaseToast] = useState<SupabaseSyncToastPayload | null>(null);
  const [supabaseStatus, setSupabaseStatus] = useState<SupabaseSyncStatus>({
    isConnected: false,
    isTablesCreated: false,
    statusText: 'Memeriksa koneksi Supabase...',
    lastSyncTime: null,
  });

  useEffect(() => {
    const handleToastEvent = (e: Event) => {
      const detail = (e as CustomEvent<SupabaseSyncToastPayload>).detail;
      if (detail) {
        setSupabaseToast(detail);
      }
    };
    window.addEventListener('tgi_supabase_sync_toast', handleToastEvent);
    return () => window.removeEventListener('tgi_supabase_sync_toast', handleToastEvent);
  }, []);

  useEffect(() => {
    if (!supabaseToast) return;
    const timer = setTimeout(() => {
      setSupabaseToast(null);
    }, 6000);
    return () => clearTimeout(timer);
  }, [supabaseToast]);

  // Google Admin Auth State (Strictly verified against official Admin session & email allowlist)
  const [adminUser, setAdminUser] = useState<GoogleAdminUser | null>(() => {
    try {
      if (!isAdminSessionVerified()) return null;
      const saved = localStorage.getItem('tgi_admin_google_user');
      if (!saved) return null;
      const parsed = JSON.parse(saved) as GoogleAdminUser;
      if (!parsed?.email || !isOfficialAdminEmail(parsed.email)) return null;
      return parsed;
    } catch {
      return null;
    }
  });

  const handleLoginSuccess = (user: GoogleAdminUser) => {
    if (!user?.email || !isOfficialAdminEmail(user.email)) {
      clearAllAuthSessions();
      setIsAdminUnlocked(false);
      setAdminUser(null);
      return;
    }
    markAdminSessionVerified(user.email);
    setIsAdminUnlocked(true);
    setAdminUser(user);
    safeSetLocalStorage('tgi_admin_google_user', JSON.stringify(user));
  };

  const handleLogout = () => {
    clearAllAuthSessions();
    setIsAdminUnlocked(false);
    setAdminUser(null);
    try {
      localStorage.removeItem('tgi_admin_google_user');
    } catch (e) {
      console.error('Storage error', e);
    }
  };

  // Helper to detect and purge any legacy dummy records from LocalStorage
  const isLegacyDummyRecord = (item: any): boolean => {
    if (!item || typeof item !== 'object') return true;
    const dummyIds = new Set([
      'emp-01', 'emp-02', 'emp-03', 'emp-04', 'emp-05',
      'emp-06', 'emp-07', 'emp-08', 'emp-09', 'emp-10',
      'att-001', 'att-002', 'att-003', 'att-004', 'att-005',
      'att-006', 'att-007', 'att-008', 'att-009', 'att-010',
      'lv-001', 'lv-002', 'lv-003', 'lv-004',
      'ot-001', 'ot-002', 'ot-003', 'ot-004',
      'rmb-001', 'rmb-002', 'rmb-003', 'rmb-004', 'rmb-005',
      'ast-001', 'ast-002', 'ast-003', 'ast-004', 'ast-005',
      'ast-006', 'ast-007', 'ast-008', 'ast-009', 'ast-010',
      'ah-001', 'ah-002', 'ah-003', 'ah-004', 'ah-005',
      'ah-006', 'ah-007', 'ah-008', 'ah-009', 'ah-010',
      'pr-001', 'pr-002', 'pr-003', 'pr-004', 'pr-005',
      'ca-001', 'ca-002', 'ca-003', 'ca-004',
      'notif-001', 'notif-002', 'notif-003', 'notif-004', 'notif-005',
      'log-001', 'log-002', 'log-003', 'log-004', 'log-005',
      'log-006', 'log-007', 'log-008', 'log-009', 'log-010', 'log-011',
      'log-ca-001', 'log-ca-002', 'log-ca-003',
    ]);
    if (item.id && dummyIds.has(String(item.id))) return true;
    if (item.employeeId && dummyIds.has(String(item.employeeId))) return true;
    if (item.assignedToEmployeeId && dummyIds.has(String(item.assignedToEmployeeId))) return true;
    if (item.recipientEmployeeId && dummyIds.has(String(item.recipientEmployeeId))) return true;
    if (item.targetId && dummyIds.has(String(item.targetId))) return true;
    if (item.assetId && dummyIds.has(String(item.assetId))) return true;

    const dummyNames = [
      'Arya Wicaksono',
      'Siti Rahmawati',
      'Dimas Prasetyo',
      'Nadia Putri',
      'Rizky Kurniawan',
      'Dewi Anggraini',
      'Fajar Nugroho',
      'Budi Santoso',
      'Kevin Pratama',
      'Anisa Ramadhani',
      'Bambang Sudiro',
      'Hendro Gunawan',
      'Dewi Lestari',
    ];
    const combinedText = [
      item.fullName,
      item.name,
      item.employeeName,
      item.assignedToEmployeeName,
      item.recipientName,
      item.targetName,
      item.reviewerName,
      item.description,
      item.message,
    ]
      .filter(Boolean)
      .join(' ');
    if (dummyNames.some((dn) => combinedText.includes(dn))) return true;
    return false;
  };

  // Monotonic sequence & collision-proof ID helper to prevent duplicate React keys when multiple logs fire in the same millisecond
  const uniqueIdSeqRef = useRef<number>(0);
  const makeCollisionProofId = (prefix: string): string => {
    uniqueIdSeqRef.current += 1;
    const tsPart = Date.now().toString().slice(-6);
    const seqPart = uniqueIdSeqRef.current.toString(36);
    const randPart = Math.random().toString(36).substring(2, 5);
    return `${prefix}-${tsPart}-${seqPart}${randPart}`;
  };

  const ensureUniqueRecordIds = <T extends { id: string }>(items: T[], prefix = 'log'): T[] => {
    const seen = new Set<string>();
    return items.map((item, idx) => {
      const rawId = item?.id ? String(item.id).trim() : `${prefix}-${idx}`;
      if (!seen.has(rawId)) {
        seen.add(rawId);
        return item.id === rawId ? item : { ...item, id: rawId };
      }
      let uniqueId = `${rawId}-${idx + 1}`;
      let attempt = 1;
      while (seen.has(uniqueId)) {
        attempt += 1;
        uniqueId = `${rawId}-${idx + 1}-${attempt}`;
      }
      seen.add(uniqueId);
      return { ...item, id: uniqueId };
    });
  };

  // System Audit Logs State (History of critical admin actions: salary, employee deletion, role permissions)
  const [systemAuditLogs, setSystemAuditLogs] = useState<SystemAuditLog[]>(() => {
    try {
      const saved = localStorage.getItem('tgi_system_audit_logs');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return ensureUniqueRecordIds(
            parsed.filter((l) => !isLegacyDummyRecord(l)),
            'log'
          );
        }
      }
    } catch (e) {
      console.error('Failed to parse audit logs', e);
    }
    return ensureUniqueRecordIds(initialSystemAuditLogs, 'log');
  });

  useEffect(() => {
    safeSetLocalStorage('tgi_system_audit_logs', JSON.stringify(systemAuditLogs.slice(0, 200)));
  }, [systemAuditLogs]);

  // Centralized System Audit Logger Helper
  const logActivity = (
    actionType: ActivityActionType,
    actionCategory: ActivityCategory,
    description: string,
    meta?: {
      targetId?: string;
      targetName?: string;
      oldValue?: string;
      newValue?: string;
      severity?: ActivitySeverity;
      notes?: string;
    }
  ) => {
    const now = new Date();
    const formatted = `${now.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;

    const newLog: SystemAuditLog = {
      id: makeCollisionProofId('log'),
      timestamp: now.toISOString(),
      formattedTime: formatted,
      adminEmail: adminUser?.email || 'admin@tasgrosirimport.co.id',
      adminName: adminUser?.name || 'Administrator Utama (TGI)',
      adminRole: adminUser?.role || 'Super Admin',
      actionType,
      actionCategory,
      description,
      targetId: meta?.targetId,
      targetName: meta?.targetName,
      oldValue: meta?.oldValue,
      newValue: meta?.newValue,
      severity: meta?.severity || 'info',
      ipAddress: '182.253.112.45',
      device: 'Chrome / Web Browser',
      notes: meta?.notes,
    };

    setSystemAuditLogs((prev) => ensureUniqueRecordIds([newLog, ...prev], 'log'));
  };

  // System Notifications & Reminder State
  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    try {
      const saved = localStorage.getItem('tgi_notifications');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((n) => !isLegacyDummyRecord(n));
        }
      }
    } catch (e) {
      console.error('Failed to parse notifications', e);
    }
    return initialNotifications;
  });

  useEffect(() => {
    safeSetLocalStorage('tgi_notifications', JSON.stringify(notifications.slice(0, 150)));
  }, [notifications]);

  // Employee Portal Tab override controller from notifications
  const [portalTabOverride, setPortalTabOverride] = useState<'payroll' | 'attendance' | 'leave' | 'claims' | 'cash_advance' | 'assets' | 'performance' | 'profile' | null>(null);

  // Send Notification Helper (Dispatches in-app message & logs to Audit Trail)
  const sendNotification = (params: {
    recipientType: 'admin' | 'employee' | 'all';
    recipientEmployeeId?: string;
    recipientName?: string;
    title: string;
    message: string;
    category: AppNotification['category'];
    priority?: AppNotification['priority'];
    actionUrl?: string;
    actionLabel?: string;
    relatedReviewId?: string;
    metadata?: any;
  }) => {
    const newNotif: AppNotification = {
      id: `notif-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(2, 5)}`,
      recipientType: params.recipientType,
      recipientEmployeeId: params.recipientEmployeeId,
      recipientName: params.recipientName,
      title: params.title,
      message: params.message,
      category: params.category,
      priority: params.priority || 'normal',
      createdAt: new Date().toISOString(),
      isRead: false,
      actionUrl: params.actionUrl,
      actionLabel: params.actionLabel,
      relatedReviewId: params.relatedReviewId,
      metadata: params.metadata,
    };

    setNotifications((prev) => [newNotif, ...prev]);

    // Mandatory Audit Trail Logging under 'Notifikasi Sistem'
    const targetLabel =
      params.recipientName ||
      (params.recipientType === 'admin' ? 'Semua Atasan & Tim HRD' : 'Portal Karyawan');

    logActivity(
      'NOTIFICATION_SENT',
      'Notifikasi Sistem',
      `Pengiriman notifikasi otomatis "${params.title}" ke ${targetLabel}: "${params.message.slice(0, 90)}..."`,
      {
        targetId: params.recipientEmployeeId || params.recipientType,
        targetName: targetLabel,
        newValue: `Kategori: ${params.category}, Prioritas: ${params.priority || 'normal'}${
          params.metadata?.period ? `, Periode: ${params.metadata.period}` : ''
        }`,
        severity: params.priority === 'urgent' ? 'warning' : 'info',
        notes: 'Otomasi Sistem Notifikasi & Reminder Penilaian Kinerja TGI.',
      }
    );
  };

  const handleMarkNotificationAsRead = (id: string) => {
    const target = notifications.find((n) => n.id === id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n))
    );

    if (target) {
      logActivity(
        'NOTIFICATION_READ',
        'Notifikasi Sistem',
        `Pesan notifikasi dibaca oleh pengguna: "${target.title}".`,
        {
          targetId: id,
          targetName: target.recipientName || 'Notifikasi',
          severity: 'info',
        }
      );
    }
  };

  const handleMarkAllNotificationsAsRead = () => {
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    if (unreadCount === 0) return;

    setNotifications((prev) =>
      prev.map((n) => ({ ...n, isRead: true, readAt: new Date().toISOString() }))
    );

    logActivity(
      'NOTIFICATION_READ',
      'Notifikasi Sistem',
      `Menandai semua notifikasi (${unreadCount} pesan) telah dibaca oleh pengguna aktif.`,
      {
        newValue: `Jumlah notifikasi dibaca: ${unreadCount}`,
        severity: 'info',
      }
    );
  };

  const handleDeleteNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const handleClearAllNotifications = () => {
    setNotifications([]);
  };

  const handleNavigateNotificationAction = (actionUrl: string) => {
    if (actionUrl === 'rapor_kinerja') {
      setDashboardMode('employee');
      setPortalTabOverride('performance');
    } else if (actionUrl === 'payroll') {
      if (dashboardMode === 'employee') {
        setPortalTabOverride('payroll');
      } else {
        setActiveTab('payroll');
      }
    } else if (actionUrl === 'performance_review') {
      setDashboardMode('admin');
      setActiveTab('performance_review');
    } else if (actionUrl === 'cash_advance') {
      if (dashboardMode === 'employee') {
        setPortalTabOverride('cash_advance');
      } else {
        setActiveTab('cash_advance');
      }
    } else {
      setActiveTab(actionUrl as any);
    }
  };

  const handleOpenNewReviewPeriod = (data: {
    period: string;
    periodType: ReviewPeriodType;
    department: string;
    deadlineDate: string;
    notes?: string;
  }) => {
    // 1. Notifikasi ke Atasan & HRD
    sendNotification({
      recipientType: 'admin',
      recipientName: 'Semua Atasan & Tim HRD',
      title: `Periode Penilaian Kinerja ${data.period} Telah Dibuka`,
      message: `Periode penilaian (${data.department}) telah resmi dibuka. Seluruh atasan diharapkan menyelesaikan evaluasi KPI staf sebelum batas tenggat ${data.deadlineDate}. ${
        data.notes ? `Catatan: "${data.notes}"` : ''
      }`,
      category: 'PERIOD_OPENED',
      priority: 'high',
      actionUrl: 'performance_review',
      actionLabel: 'Mulai Penilaian Staf',
      metadata: {
        period: data.period,
        department: data.department,
        deadlineDate: data.deadlineDate,
      },
    });

    // 2. Notifikasi ke Portal Karyawan
    sendNotification({
      recipientType: 'all',
      recipientName:
        data.department === 'Semua Departemen'
          ? 'Seluruh Karyawan Tas Grosir Import'
          : `Karyawan ${data.department}`,
      title: `Periode Evaluasi Kinerja ${data.period} Telah Dimulai`,
      message: `Proses evaluasi kinerja & review KPI periode ${data.period} telah dimulai. Hasil rapor kerja & rekomendasi bonus insentif akan dipublikasikan setelah disetujui atasan.`,
      category: 'PERIOD_OPENED',
      priority: 'normal',
      actionUrl: 'rapor_kinerja',
      actionLabel: 'Info Rapor Kinerja',
      metadata: {
        period: data.period,
        department: data.department,
        deadlineDate: data.deadlineDate,
      },
    });
  };

  const handleSendDeadlineReminder = (data: {
    period: string;
    deadlineDate: string;
    department?: string;
    pendingCount: number;
  }) => {
    sendNotification({
      recipientType: 'admin',
      recipientName: 'Atasan & Manager Divisi',
      title: `Peringatan Deadline: Penilaian Kinerja Periode ${data.period}`,
      message: `Mendekati batas akhir tenggat waktu (${data.deadlineDate})! Masih terdapat ${data.pendingCount} staf ${
        data.department || ''
      } yang belum dievaluasi. Segera lengkapi formulir review sebelum cut-off payroll.`,
      category: 'DEADLINE_REMINDER',
      priority: 'urgent',
      actionUrl: 'performance_review',
      actionLabel: 'Lengkapi Evaluasi KPI',
      metadata: {
        period: data.period,
        deadlineDate: data.deadlineDate,
        department: data.department,
      },
    });
  };

  const handleSwitchAdminUser = (account: GoogleAdminAccount) => {
    if (!isAdminSessionVerified() || !isOfficialAdminEmail(account.email)) {
      return;
    }
    const newUser: GoogleAdminUser = {
      id: account.id,
      email: account.email,
      name: account.name,
      picture: account.avatarUrl,
      role: account.role,
      lastLogin: new Date().toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
      phone: account.phone,
    };
    markAdminSessionVerified(account.email);
    setAdminUser(newUser);
    try {
      localStorage.setItem('tgi_admin_google_user', JSON.stringify(newUser));
    } catch (e) {
      console.error('Storage error', e);
    }

    logActivity(
      'LOGIN_ACTIVITY',
      'Autentikasi',
      `Beralih akun admin aktif ke ${account.name} (${account.email}) dengan peran ${account.role}.`,
      {
        targetId: account.id,
        targetName: account.name,
        newValue: `Peran: ${account.role}`,
        severity: 'info',
      }
    );
  };

  const handleRegisterNewAdmin = (account: GoogleAdminAccount) => {
    setCompanyConfig((prev) => {
      const existing = prev.allowedGoogleAdmins || [];
      const updated = [...existing, account];
      return {
        ...prev,
        allowedGoogleAdmins: updated,
      };
    });

    logActivity(
      'ADMIN_CREATE',
      'Hak Akses & Admin',
      `Mendaftarkan akun Google Admin baru: ${account.name} (${account.email}) dengan peran "${account.role}".`,
      {
        targetId: account.id,
        targetName: `${account.name} (${account.email})`,
        newValue: `Peran: ${account.role}, Status: active`,
        severity: 'warning',
        notes: 'Pendaftaran mandiri akun Google baru oleh pengguna/admin.',
      }
    );
  };

  // Core Data State
  const [companyConfig, setCompanyConfig] = useState<CompanyConfig>(() => {
    try {
      const saved = localStorage.getItem('tgi_company_config');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!parsed.allowedGoogleAdmins || parsed.allowedGoogleAdmins.length === 0) {
          parsed.allowedGoogleAdmins = initialCompanyConfig.allowedGoogleAdmins;
        } else {
          const cleanedAdmins = parsed.allowedGoogleAdmins.filter(
            (adm: any) => !isLegacyDummyRecord(adm)
          );
          parsed.allowedGoogleAdmins =
            cleanedAdmins.length > 0 ? cleanedAdmins : initialCompanyConfig.allowedGoogleAdmins;
        }
        if (!parsed.rolePermissions) {
          parsed.rolePermissions = initialCompanyConfig.rolePermissions;
        } else {
          // Ensure Super Admin always retains settings and roles_management access
          const superAdminConf = parsed.rolePermissions['Super Admin'];
          if (superAdminConf && Array.isArray(superAdminConf.allowedModules)) {
            if (!superAdminConf.allowedModules.includes('settings')) {
              superAdminConf.allowedModules.push('settings');
            }
            if (!superAdminConf.allowedModules.includes('roles_management')) {
              superAdminConf.allowedModules.push('roles_management');
            }
          }
        }
        if (!parsed.workShifts || !Array.isArray(parsed.workShifts) || parsed.workShifts.length === 0) {
          parsed.workShifts = DEFAULT_WORK_SHIFTS;
        } else {
          parsed.workShifts = parsed.workShifts.map((sh: WorkShift) => ({
            ...sh,
            location: sh.location || 'Jl. Sumber Mas I Blok C No. 191, Tangerang, Banten, ID',
          }));
        }
        parsed.officeBranches = ensureDefaultOfficeBranches(parsed.officeBranches);
        if (!parsed.address || parsed.address.includes('Hayam Wuruk')) {
          parsed.address = 'Jl. Sumber Mas I Blok C No. 191, Tangerang, Banten, ID';
        }
        // Normalize company name to "Tas Grosir Import" without PT prefix
        if (!parsed.companyName || /^PT\.?\s+/i.test(parsed.companyName)) {
          parsed.companyName = (parsed.companyName || 'Tas Grosir Import')
            .replace(/^PT\.?\s+/i, '')
            .trim() || 'Tas Grosir Import';
        }
        // Strip any legacy hardcoded PINs from securitySettings
        if (parsed.securitySettings) {
          parsed.securitySettings = {
            ...parsed.securitySettings,
            adminPin: '',
            defaultEmployeePin: '',
          };
        }
        parsed.attendancePenaltyPolicy = getAttendancePenaltyPolicy(parsed.attendancePenaltyPolicy);
        const cutOffEnd = Number(parsed.cutOffEndDay) || 25;
        const realTimePeriod = getActivePayrollPeriodByDate(new Date(), cutOffEnd);
        const prevCyclePeriod = getPreviousPayrollPeriod(realTimePeriod);
        const lockedSet = new Set<string>(
          Array.isArray(parsed.lockedPayrollPeriods) ? parsed.lockedPayrollPeriods : []
        );
        // Pastikan periode sebelumnya yang sudah melewati tanggal 25 otomatis masuk ke lockedPayrollPeriods
        for (const histP of [prevCyclePeriod, 'Oktober 2026', 'September 2026', 'Agustus 2026']) {
          if (
            histP &&
            isPayrollPeriodPastCutoff(histP, new Date(), parsed.cutOffStartDay || 26, cutOffEnd)
          ) {
            lockedSet.add(histP);
          }
        }
        parsed.lockedPayrollPeriods = Array.from(lockedSet);

        if (
          !parsed.currentPayrollPeriod ||
          parsed.currentPayrollPeriod === 'Oktober 2026' ||
          parsed.currentPayrollPeriod === 'Maret 2026' ||
          isPayrollPeriodPastCutoff(
            parsed.currentPayrollPeriod,
            new Date(),
            parsed.cutOffStartDay || 26,
            cutOffEnd
          )
        ) {
          parsed.currentPayrollPeriod = realTimePeriod;
        }
        return parsed;
      }
    } catch (e) {
      console.error('Failed to parse saved company config', e);
    }
    return initialCompanyConfig;
  });

  useEffect(() => {
    safeSetLocalStorage('tgi_company_config', JSON.stringify(companyConfig));
  }, [companyConfig]);

  // Helper Cloud-First: Utamakan nilai dari Supabase Cloud (incomingList) agar pembaruan dari perangkat lain langsung menimpa cache lokal
  const mergePreservingPartTimeStatus = (
    incomingList: Employee[],
    prevLocalList: Employee[] = []
  ): Employee[] => {
    const localMap = new Map<string, Employee>();
    for (const loc of prevLocalList) {
      if (loc?.id) localMap.set(loc.id, loc);
    }
    const baseMerged = incomingList.map((emp) => {
      const prevEmp = localMap.get(emp.id);
      const savedMeta = getEmployeeEmploymentMetaLocal(emp.id, emp.nik);
      const isPt = isEmployeePartTime(emp);
      const resolvedType = isPt
        ? 'Part-Time'
        : normalizeEmploymentType(emp.employmentType || emp.employment_type) ||
          savedMeta?.employmentType ||
          normalizeEmploymentType(prevEmp?.employmentType || prevEmp?.employment_type) ||
          (emp.employmentStatus === 'PKWTT (Tetap)' ? 'Full-Time' : 'Contract');
      const resolvedStatus = isPt
        ? 'Part-Time'
        : emp.employmentStatus || prevEmp?.employmentStatus || 'PKWT (Kontrak)';
      const resolvedStdHours =
        Number(emp.standard_daily_hours ?? emp.standardDailyHours) ||
        Number(savedMeta?.standard_daily_hours ?? savedMeta?.standardDailyHours) ||
        Number(prevEmp?.standard_daily_hours ?? prevEmp?.standardDailyHours) ||
        STANDARD_WORK_HOURS_PER_DAY;
      const resolvedHourly =
        Number(emp.hourlyRate ?? emp.hourly_rate) ||
        Number(savedMeta?.hourlyRate) ||
        Number(prevEmp?.hourlyRate ?? prevEmp?.hourly_rate) ||
        0;
      const resolvedOvertime =
        Number(emp.overtimeRate ?? emp.overtime_rate) ||
        Number(savedMeta?.overtimeRate) ||
        Number(prevEmp?.overtimeRate ?? prevEmp?.overtime_rate) ||
        Math.round(resolvedHourly * 1.5);
      const isPkwttResolved = resolvedStatus === 'PKWTT (Tetap)';
      const resolvedContractEnd = isPkwttResolved
        ? undefined
        : emp.contractEndDate ||
          emp.contract_end_date ||
          prevEmp?.contractEndDate ||
          prevEmp?.contract_end_date;
      const resolvedProbationEnd = isPkwttResolved
        ? undefined
        : emp.probationEndDate ||
          emp.probation_end_date ||
          prevEmp?.probationEndDate ||
          prevEmp?.probation_end_date;
      const resolvedLetters =
        Array.isArray(emp.generatedLetters) && emp.generatedLetters.length > 0
          ? emp.generatedLetters
          : Array.isArray(prevEmp?.generatedLetters)
          ? prevEmp!.generatedLetters
          : [];
      const mergedEmp: Employee = {
        ...emp,
        employmentStatus: resolvedStatus as any,
        status: resolvedStatus,
        employmentType: resolvedType,
        employment_type: resolvedType,
        standard_daily_hours: resolvedStdHours,
        standardDailyHours: resolvedStdHours,
        hourlyRate: resolvedHourly > 0 ? resolvedHourly : emp.hourlyRate,
        hourly_rate: resolvedHourly > 0 ? resolvedHourly : emp.hourly_rate,
        overtimeRate: resolvedOvertime > 0 ? resolvedOvertime : emp.overtimeRate,
        overtime_rate: resolvedOvertime > 0 ? resolvedOvertime : emp.overtime_rate,
        contractEndDate: resolvedContractEnd,
        contract_end_date: resolvedContractEnd,
        probationEndDate: resolvedProbationEnd,
        probation_end_date: resolvedProbationEnd,
        contractUpdatedAt: emp.contractUpdatedAt || prevEmp?.contractUpdatedAt,
        contractDocumentUrl: emp.contractDocumentUrl || prevEmp?.contractDocumentUrl,
        contractDocumentName: emp.contractDocumentName || prevEmp?.contractDocumentName,
        contractDocumentNumber: emp.contractDocumentNumber || prevEmp?.contractDocumentNumber,
        generatedLetters: resolvedLetters,
      };
      saveEmployeeEmploymentMetaLocal(mergedEmp);
      return mergedEmp;
    });
    safeSetLocalStorage(
      'tgi_employees_data',
      JSON.stringify(sanitizeEmployeesListForStorage(baseMerged))
    );
    return baseMerged;
  };

  // 100% Real-Time Supabase Data State (dengan backup localStorage terenkripsi agar status Part-Time tidak pernah ter-reset)
  const [employees, setEmployees] = useState<Employee[]>(() => {
    const deletedIds = new Set(getDeletedEmployeeIds());
    try {
      const saved = localStorage.getItem('tgi_employees_data');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const hydrated = hydrateEmployeesListFromStorage(parsed);
          const valid = hydrated.filter(
            (e: Employee) => e && !deletedIds.has(e.id) && !isLegacyDummyRecord(e)
          );
          return mergePreservingPartTimeStatus(valid, valid);
        }
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [payrolls, setPayrolls] = useState<PayrollRecord[]>(() => getSavedPayrollArchivesLocal());
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([]);
  const [partTimeLogs, setPartTimeLogs] = useState<PartTimeWorkLog[]>(() => getSavedPartTimeLogs());
  const [partTimePayouts, setPartTimePayouts] = useState<PartTimeWeeklyPayout[]>(() =>
    getSavedPartTimePayouts()
  );
  const [employeeBonuses, setEmployeeBonuses] = useState<EmployeeBonus[]>(() =>
    getSavedEmployeeBonuses()
  );
  const [employeeAdjustments, setEmployeeAdjustments] = useState<EmployeeAdjustment[]>(() =>
    getSavedEmployeeAdjustments()
  );
  const [payrollDeductions, setPayrollDeductions] = useState<PayrollDeductionRecord[]>(() =>
    getSavedPayrollDeductions()
  );
  const [thrPayouts, setThrPayouts] = useState<ThrPayoutRecord[]>(() =>
    getSavedThrPayouts()
  );

  useEffect(() => {
    let mounted = true;
    fetchEmployeeBonuses()
      .then((bonuses) => {
        if (mounted && Array.isArray(bonuses)) {
          setEmployeeBonuses(bonuses);
        }
      })
      .catch(() => {});

    fetchEmployeeAdjustments()
      .then((adjustments) => {
        if (mounted && Array.isArray(adjustments)) {
          setEmployeeAdjustments(adjustments);
        }
      })
      .catch(() => {});

    fetchPayrollDeductions()
      .then((deductions) => {
        if (mounted && Array.isArray(deductions)) {
          setPayrollDeductions(deductions);
        }
      })
      .catch(() => {});

    fetchThrPayoutsFromSupabase()
      .then((thrList) => {
        if (mounted && Array.isArray(thrList)) {
          setThrPayouts(thrList);
        }
      })
      .catch(() => {});

    const handleBonusesUpdated = () => {
      if (mounted) {
        setEmployeeBonuses(getSavedEmployeeBonuses());
      }
    };
    const handleAdjustmentsUpdated = () => {
      if (mounted) {
        setEmployeeAdjustments(getSavedEmployeeAdjustments());
      }
    };
    const handleDeductionsUpdated = () => {
      if (mounted) {
        setPayrollDeductions(getSavedPayrollDeductions());
      }
    };
    const handleThrUpdated = () => {
      if (mounted) {
        setThrPayouts(getSavedThrPayouts());
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'tgi_employee_bonuses' && mounted) {
        setEmployeeBonuses(getSavedEmployeeBonuses());
      }
      if (e.key === 'tgi_employee_adjustments' && mounted) {
        setEmployeeAdjustments(getSavedEmployeeAdjustments());
      }
      if (e.key === 'tgi_payroll_deductions' && mounted) {
        setPayrollDeductions(getSavedPayrollDeductions());
      }
      if (e.key === 'tgi_thr_payouts' && mounted) {
        setThrPayouts(getSavedThrPayouts());
      }
    };
    window.addEventListener('tgi_employee_bonuses_updated', handleBonusesUpdated);
    window.addEventListener('tgi_employee_adjustments_updated', handleAdjustmentsUpdated);
    window.addEventListener('tgi_payroll_deductions_updated', handleDeductionsUpdated);
    window.addEventListener('tgi_thr_payouts_updated', handleThrUpdated);
    window.addEventListener('storage', handleStorage);
    return () => {
      mounted = false;
      window.removeEventListener('tgi_employee_bonuses_updated', handleBonusesUpdated);
      window.removeEventListener('tgi_employee_adjustments_updated', handleAdjustmentsUpdated);
      window.removeEventListener('tgi_payroll_deductions_updated', handleDeductionsUpdated);
      window.removeEventListener('tgi_thr_payouts_updated', handleThrUpdated);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const handleSaveThrPayout = async (record: ThrPayoutRecord) => {
    await upsertThrPayoutToSupabase(record);
    setThrPayouts(getSavedThrPayouts());
  };

  const handleBatchSaveThrPayouts = async (records: ThrPayoutRecord[]) => {
    await batchUpsertThrPayoutsToSupabase(records);
    setThrPayouts(getSavedThrPayouts());
  };

  const handleAddEmployeeBonus = async (
    payload: Omit<EmployeeBonus, 'id' | 'date_awarded' | 'is_read'> & {
      id?: string;
      date_awarded?: string;
      is_read?: boolean;
    }
  ): Promise<EmployeeBonus> => {
    const created = await addEmployeeBonus(payload);
    setEmployeeBonuses(getSavedEmployeeBonuses());
    return created;
  };

  const handleDeleteEmployeeBonus = async (bonusId: string) => {
    await deleteEmployeeBonus(bonusId);
    setEmployeeBonuses(getSavedEmployeeBonuses());
  };

  const handleMarkBonusAsRead = async (bonusId: string) => {
    await markBonusAsRead(bonusId);
    setEmployeeBonuses(getSavedEmployeeBonuses());
  };

  const handleSaveEmployeeAdjustment = async (
    payload: Omit<EmployeeAdjustment, 'id' | 'updated_at'> & {
      id?: string;
      updated_at?: string;
    }
  ): Promise<EmployeeAdjustment> => {
    const saved = await upsertEmployeeAdjustment(payload);
    setEmployeeAdjustments(getSavedEmployeeAdjustments());
    return saved;
  };

  const handleDeleteEmployeeAdjustment = async (adjustmentId: string) => {
    await deleteEmployeeAdjustment(adjustmentId);
    setEmployeeAdjustments(getSavedEmployeeAdjustments());
  };

  const handleSavePayrollDeduction = async (
    payload: Omit<PayrollDeductionRecord, 'id' | 'updated_at' | 'sisa_kasbon_depan'> & {
      id?: string;
      sisa_kasbon_depan?: number;
      updated_at?: string;
    }
  ): Promise<PayrollDeductionRecord> => {
    const saved = await upsertPayrollDeduction(payload);
    setPayrollDeductions(getSavedPayrollDeductions());
    return saved;
  };

  const handleDeletePayrollDeduction = async (deductionId: string) => {
    await deletePayrollDeduction(deductionId);
    setPayrollDeductions(getSavedPayrollDeductions());
  };

  const handleSavePartTimeLog = (log: PartTimeWorkLog) => {
    if (log?.employeeId || log?.employeeNik) {
      saveEmployeeEmploymentMetaLocal({
        id: log.employeeId || log.employee_id,
        nik: log.employeeNik,
        employmentType: 'Part-Time',
        employment_type: 'Part-Time',
        employmentStatus: 'Part-Time',
        status: 'Part-Time',
        hourlyRate: Number(log.hourlyRate ?? log.hourlyRateSnapshot ?? log.hourly_rate) || undefined,
        hourly_rate: Number(log.hourlyRate ?? log.hourlyRateSnapshot ?? log.hourly_rate) || undefined,
        overtimeRate: Number(log.overtimeRate ?? log.overtime_rate) || undefined,
        overtime_rate: Number(log.overtimeRate ?? log.overtime_rate) || undefined,
      });
    }
    setPartTimeLogs((prev) => {
      const next = [
        log,
        ...prev.filter(
          (l) => l.id !== log.id && !(l.employeeId === log.employeeId && l.date === log.date)
        ),
      ];
      savePartTimeLogsLocal(next);
      return next;
    });
  };

  // Otomatis sinkronkan absensi karyawan Part-Time ke tabel `tgi_parttime_logs`
  const syncAttendanceToPartTimeLogs = async (att: AttendanceRecord) => {
    const emp = employees.find((e) => e.id === att.employeeId);
    if (!emp) return;
    if (!isEmployeePartTime(emp)) return;
    if (['Sakit', 'Izin', 'Cuti', 'Alpa'].includes(att.status)) return;

    const existing = partTimeLogs.find(
      (l) => l.employeeId === emp.id && l.date === att.date
    );
    const clockIn =
      att.checkIn && att.checkIn !== '-' ? att.checkIn : existing?.clockIn || '';
    const clockOut =
      att.checkOut && att.checkOut !== '-' ? att.checkOut : existing?.clockOut || '';
    // Hitung durasi kerja dengan batas maksimal sesuai target harian karyawan (5, 6, atau 9 jam) & kunci lembur wajib approval Admin
    const empShift = getEmployeeShift(emp, companyConfig.workShifts);
    const empStdHours = getEmployeeStandardDailyHours(emp, STANDARD_WORK_HOURS_PER_DAY, empShift);
    const approvedOt = getApprovedOvertimeHoursForEmployeeDate(
      emp.id,
      att.date,
      overtimeRequests
    );
    const computed =
      clockIn && clockOut && clockIn.trim() !== clockOut.trim()
        ? computeHoursFromClockInOut(clockIn, clockOut, empStdHours, approvedOt, att.date)
        : {
            totalHours: 0,
            normalHours: 0,
            overtimeHours: 0,
          };
    const hrRate =
      Number(emp.hourlyRate ?? emp.hourly_rate) ||
      getEmployeeHourlyRate(emp, empStdHours, 25);
    const otRate =
      Number(emp.overtimeRate ?? emp.overtime_rate) || Math.round(hrRate * 1.5);
    const wage = Math.round(computed.normalHours * hrRate + computed.overtimeHours * otRate);

    const logItem: PartTimeWorkLog = {
      id: existing?.id || generateSessionUuid(),
      employeeId: emp.id,
      employee_id: emp.id,
      employeeName: emp.fullName,
      employee_name: emp.fullName,
      date: att.date,
      clockIn,
      clock_in: clockIn,
      clockOut,
      clock_out: clockOut,
      normalHours: computed.normalHours,
      normal_hours: computed.normalHours,
      overtimeHours: computed.overtimeHours,
      overtime_hours: computed.overtimeHours,
      hoursWorked: computed.totalHours,
      hours_worked: computed.totalHours,
      hourlyRateSnapshot: hrRate,
      hourlyRate: hrRate,
      hourly_rate: hrRate,
      overtimeRate: otRate,
      overtime_rate: otRate,
      dailyWage: wage,
      daily_wage: wage,
      notes: att.notes || existing?.notes || 'Sinkronisasi otomatis absensi Portal Part-Time',
      source: 'portal',
      status: existing?.status === 'Paid' ? 'Paid' : 'Unpaid',
    };
    handleSavePartTimeLog(logItem);
    await upsertPartTimeLogToSupabase(logItem);
  };

  // Tombol "Tarik Data Absensi Minggu Ini" pada modul Payroll Part-Time
  const handlePullWeeklyPartTimeAttendance = async () => {
    const deletedIds = new Set(getDeletedEmployeeIds());
    const [freshPtLogs, freshAtts, freshEmps] = await Promise.all([
      fetchPartTimeLogsFromSupabase(),
      fetchAttendancesFromSupabase(),
      fetchEmployeesFromSupabase(),
    ]);

    const rawEmps =
      freshEmps && freshEmps.length > 0
        ? freshEmps.filter((e) => !deletedIds.has(e.id))
        : employees.filter((e) => !deletedIds.has(e.id));
    const currentEmps = mergePreservingPartTimeStatus(rawEmps, employees);
    if (currentEmps.length > 0) {
      setEmployees(currentEmps);
      try {
        localStorage.setItem(
          'tgi_employees_data',
          JSON.stringify(sanitizeEmployeesListForStorage(currentEmps))
        );
      } catch {
        // ignore
      }
    }

    const currentAtts =
      freshAtts && freshAtts.length > 0
        ? freshAtts.filter((a) => !deletedIds.has(a.employeeId))
        : attendances.filter((a) => !deletedIds.has(a.employeeId));
    if (freshAtts && freshAtts.length > 0) {
      setAttendances(currentAtts);
    }

    const attByKey = new Map<string, AttendanceRecord>();
    for (const att of currentAtts) {
      if (att?.employeeId && att?.date && !['Sakit', 'Izin', 'Cuti', 'Alpa'].includes(att.status)) {
        attByKey.set(`${att.employeeId}_${att.date}`, att);
      }
    }

    const mergedMap = new Map<string, PartTimeWorkLog>();
    const baseLogs =
      freshPtLogs && freshPtLogs.length > 0 ? freshPtLogs : partTimeLogs;
    for (const l of baseLogs) {
      if (!l || deletedIds.has(l.employeeId)) continue;
      const emp = currentEmps.find((e) => e.id === l.employeeId);
      // Strictly exclude PKWTT (Karyawan Tetap) and non-Part-Time employees from Part-Time logs
      if (!emp || !isEmployeePartTime(emp)) continue;
      const key = `${l.employeeId}_${l.date}`;
      const matchedAtt = attByKey.get(key);
      const empStdHours = getEmployeeStandardDailyHours(emp, STANDARD_WORK_HOURS_PER_DAY);
      const hrRate =
        Number(l.hourlyRate ?? l.hourlyRateSnapshot ?? l.hourly_rate) ||
        (emp
          ? Number(emp.hourlyRate ?? emp.hourly_rate) ||
            getEmployeeHourlyRate(emp, empStdHours, 25)
          : 0);
      const otRate =
        Number(l.overtimeRate ?? l.overtime_rate) ||
        (emp ? Number(emp.overtimeRate ?? emp.overtime_rate) : 0) ||
        Math.round(hrRate * 1.5);

      const clockIn =
        l.clockIn && l.clockIn !== '-'
          ? l.clockIn
          : matchedAtt?.checkIn && matchedAtt.checkIn !== '-'
          ? matchedAtt.checkIn
          : '';
      const clockOut =
        l.clockOut && l.clockOut !== '-'
          ? l.clockOut
          : matchedAtt?.checkOut && matchedAtt.checkOut !== '-'
          ? matchedAtt.checkOut
          : '';

      if (l.status !== 'Paid' && clockIn && clockOut && clockIn.trim() !== clockOut.trim()) {
        const approvedOt = getApprovedOvertimeHoursForEmployeeDate(
          emp.id,
          l.date,
          overtimeRequests
        );
        const computed = computeHoursFromClockInOut(
          clockIn,
          clockOut,
          empStdHours,
          approvedOt,
          l.date
        );
        const wage = Math.round(computed.normalHours * hrRate + computed.overtimeHours * otRate);
        const correctedLog: PartTimeWorkLog = {
          ...l,
          clockIn,
          clock_in: clockIn,
          clockOut,
          clock_out: clockOut,
          normalHours: computed.normalHours,
          normal_hours: computed.normalHours,
          overtimeHours: computed.overtimeHours,
          overtime_hours: computed.overtimeHours,
          hoursWorked: computed.totalHours,
          hours_worked: computed.totalHours,
          hourlyRateSnapshot: hrRate,
          hourlyRate: hrRate,
          hourly_rate: hrRate,
          overtimeRate: otRate,
          overtime_rate: otRate,
          dailyWage: wage,
          daily_wage: wage,
        };
        mergedMap.set(key, correctedLog);
        await upsertPartTimeLogToSupabase(correctedLog);
      } else {
        mergedMap.set(key, l);
      }
    }

    for (const att of currentAtts) {
      const emp = currentEmps.find((e) => e.id === att.employeeId);
      if (!emp) continue;
      if (!isEmployeePartTime(emp)) continue;
      if (['Sakit', 'Izin', 'Cuti', 'Alpa'].includes(att.status)) continue;

      const key = `${emp.id}_${att.date}`;
      const existing = mergedMap.get(key);
      if (existing?.status === 'Paid') continue;

      const clockIn =
        att.checkIn && att.checkIn !== '-' ? att.checkIn : existing?.clockIn || '';
      const clockOut =
        att.checkOut && att.checkOut !== '-' ? att.checkOut : existing?.clockOut || '';
      // Hitung durasi kerja REAL dari clock_out - clock_in sesuai target harian (5/6/9 jam) & kunci lembur wajib approval Admin
      const empShift = getEmployeeShift(emp, companyConfig.workShifts);
      const empStdHours = getEmployeeStandardDailyHours(emp, STANDARD_WORK_HOURS_PER_DAY, empShift);
      const approvedOt = getApprovedOvertimeHoursForEmployeeDate(
        emp.id,
        att.date,
        overtimeRequests
      );
      const computed =
        clockIn && clockOut && clockIn.trim() !== clockOut.trim()
          ? computeHoursFromClockInOut(clockIn, clockOut, empStdHours, approvedOt, att.date)
          : {
              totalHours: 0,
              normalHours: 0,
              overtimeHours: 0,
            };
      const hrRate =
        Number(emp.hourlyRate ?? emp.hourly_rate) ||
        getEmployeeHourlyRate(emp, empStdHours, 25);
      const otRate =
        Number(emp.overtimeRate ?? emp.overtime_rate) || Math.round(hrRate * 1.5);
      const wage = Math.round(computed.normalHours * hrRate + computed.overtimeHours * otRate);

      const syncedLog: PartTimeWorkLog = {
        id: existing?.id || generateSessionUuid(),
        employeeId: emp.id,
        employee_id: emp.id,
        employeeName: emp.fullName,
        employee_name: emp.fullName,
        date: att.date,
        clockIn,
        clock_in: clockIn,
        clockOut,
        clock_out: clockOut,
        normalHours: computed.normalHours,
        normal_hours: computed.normalHours,
        overtimeHours: computed.overtimeHours,
        overtime_hours: computed.overtimeHours,
        hoursWorked: computed.totalHours,
        hours_worked: computed.totalHours,
        hourlyRateSnapshot: hrRate,
        hourlyRate: hrRate,
        hourly_rate: hrRate,
        overtimeRate: otRate,
        overtime_rate: otRate,
        dailyWage: wage,
        daily_wage: wage,
        notes: existing?.notes || att.notes || 'Tarik Data Absensi Portal Part-Time',
        source: existing?.source || 'attendance_sync',
        status: 'Unpaid',
      };
      mergedMap.set(key, syncedLog);
      await upsertPartTimeLogToSupabase(syncedLog);
    }

    const finalLogs = Array.from(mergedMap.values()).sort((a, b) =>
      b.date.localeCompare(a.date)
    );
    setPartTimeLogs(finalLogs);
    savePartTimeLogsLocal(finalLogs);
  };

  const handleDeletePartTimeLog = (id: string) => {
    setPartTimeLogs((prev) => {
      const next = prev.filter((l) => l.id !== id);
      savePartTimeLogsLocal(next);
      return next;
    });
  };

  const handleMarkPartTimeLogsPaid = (logIds: string[], payout: PartTimeWeeklyPayout) => {
    const idSet = new Set(logIds);
    const paidAtIso = payout.paidAt || new Date().toISOString();
    const payoutPeriodStr = `${payout.weekStartDate} s/d ${payout.weekEndDate}`;
    setPartTimeLogs((prev) => {
      const next = prev.map((l) =>
        idSet.has(l.id)
          ? {
              ...l,
              status: 'Paid' as const,
              paidAt: paidAtIso,
              paid_at: paidAtIso,
              payoutPeriod: payoutPeriodStr,
              payout_period: payoutPeriodStr,
            }
          : l
      );
      savePartTimeLogsLocal(next);
      return next;
    });
    setPartTimePayouts((prev) => {
      const next = [payout, ...prev.filter((p) => p.id !== payout.id)];
      savePartTimePayoutsLocal(next);
      return next;
    });
  };

  const handleResetPartTimeLogsPaid = (
    logIds: string[],
    employeeId: string,
    weekStartDate: string,
    weekEndDate: string
  ) => {
    const idSet = new Set(logIds);
    setPartTimeLogs((prev) => {
      const next = prev.map((l) => {
        const inWeek =
          l.employeeId === employeeId && l.date >= weekStartDate && l.date <= weekEndDate;
        if (!idSet.has(l.id) && !inWeek) return l;
        const emp = employees.find((e) => e.id === l.employeeId);
        const empStd = getEmployeeStandardDailyHours(emp, STANDARD_WORK_HOURS_PER_DAY);
        const approvedOt = getApprovedOvertimeHoursForEmployeeDate(
          l.employeeId,
          l.date,
          overtimeRequests
        );
        const hasIn = Boolean(l.clockIn && l.clockIn.trim() !== '' && l.clockIn !== '-');
        const hasOut = Boolean(l.clockOut && l.clockOut.trim() !== '' && l.clockOut !== '-');
        const computed =
          hasIn && hasOut
            ? computeHoursFromClockInOut(l.clockIn, l.clockOut, empStd, approvedOt, l.date)
            : hasIn && !hasOut
            ? computeHoursFromClockInOut(l.clockIn, l.clockOut, empStd, approvedOt, l.date)
            : {
                totalHours: Math.min(empStd, Number(l.hoursWorked ?? l.hours_worked) || 0),
                normalHours: Math.min(empStd, Number(l.normalHours ?? l.normal_hours) || 0),
                overtimeHours:
                  approvedOt > 0
                    ? Math.min(Number(l.overtimeHours ?? l.overtime_hours) || 0, approvedOt)
                    : 0,
              };
        const hrRate = Number(l.hourlyRate ?? l.hourlyRateSnapshot ?? l.hourly_rate) || 0;
        const otRate = Number(l.overtimeRate ?? l.overtime_rate) || Math.round(hrRate * 1.5);
        const wage = Math.round(computed.normalHours * hrRate + computed.overtimeHours * otRate);
        return {
          ...l,
          normalHours: computed.normalHours,
          normal_hours: computed.normalHours,
          overtimeHours: computed.overtimeHours,
          overtime_hours: computed.overtimeHours,
          hoursWorked: computed.totalHours,
          hours_worked: computed.totalHours,
          dailyWage: wage,
          daily_wage: wage,
          status: 'Unpaid' as const,
          paidAt: undefined,
          paid_at: undefined,
          payoutPeriod: undefined,
          payout_period: undefined,
        };
      });
      savePartTimeLogsLocal(next);
      return next;
    });
    setPartTimePayouts((prev) => {
      const next = prev.filter(
        (p) =>
          !(
            (p.employeeId === employeeId || p.employee_id === employeeId) &&
            (p.weekStartDate === weekStartDate || p.week_start_date === weekStartDate) &&
            (p.weekEndDate === weekEndDate || p.week_end_date === weekEndDate)
          )
      );
      savePartTimePayoutsLocal(next);
      return next;
    });
  };

  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>(() => {
    const deletedIds = new Set(getDeletedEmployeeIds());
    try {
      const saved = localStorage.getItem('tgi_leave_requests_data');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (l: LeaveRequest) => l && !deletedIds.has(l.employeeId) && !isLegacyDummyRecord(l)
          );
        }
      }
    } catch (e) {
      console.error('Failed to parse saved leave requests', e);
    }
    return [];
  });

  useEffect(() => {
    safeSetLocalStorage('tgi_leave_requests_data', JSON.stringify(leaveRequests));
  }, [leaveRequests]);

  const [overtimeRequests, setOvertimeRequests] = useState<OvertimeRequest[]>(() => {
    const deletedIds = new Set(getDeletedEmployeeIds());
    try {
      const saved = localStorage.getItem('tgi_overtime_requests_data');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (o: OvertimeRequest) => o && !deletedIds.has(o.employeeId) && !isLegacyDummyRecord(o)
          );
        }
      }
    } catch (e) {
      console.error('Failed to parse saved overtime requests', e);
    }
    return [];
  });

  useEffect(() => {
    safeSetLocalStorage('tgi_overtime_requests_data', JSON.stringify(overtimeRequests));
  }, [overtimeRequests]);

  const [reimbursements, setReimbursements] = useState<ReimbursementClaim[]>(() => {
    const deletedIds = new Set(getDeletedEmployeeIds());
    try {
      const saved = localStorage.getItem('tgi_reimbursements_data');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (r: ReimbursementClaim) => r && !deletedIds.has(r.employeeId) && !isLegacyDummyRecord(r)
          );
        }
      }
    } catch (e) {
      console.error('Failed to parse saved reimbursements', e);
    }
    return initialReimbursements.filter((r) => !deletedIds.has(r.employeeId));
  });

  useEffect(() => {
    safeSetLocalStorage('tgi_reimbursements_data', JSON.stringify(reimbursements));
  }, [reimbursements]);

  // Assets & Inventory State
  const [assets, setAssets] = useState<CompanyAsset[]>(() => {
    try {
      const saved = localStorage.getItem('tgi_company_assets');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((a) => !isLegacyDummyRecord(a));
        }
      }
    } catch (e) {
      console.error('Failed to parse assets', e);
    }
    return initialCompanyAssets;
  });

  useEffect(() => {
    safeSetLocalStorage('tgi_company_assets', JSON.stringify(assets));
  }, [assets]);

  const [assetLogs, setAssetLogs] = useState<AssetHistoryLog[]>(() => {
    try {
      const saved = localStorage.getItem('tgi_asset_history_logs');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((l) => !isLegacyDummyRecord(l));
        }
      }
    } catch (e) {
      console.error('Failed to parse asset history logs', e);
    }
    return initialAssetHistoryLogs;
  });

  useEffect(() => {
    safeSetLocalStorage('tgi_asset_history_logs', JSON.stringify(assetLogs));
  }, [assetLogs]);

  // Performance Reviews State
  const [reviews, setReviews] = useState<PerformanceReview[]>(() => {
    try {
      const saved = localStorage.getItem('tgi_performance_reviews');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((r) => !isLegacyDummyRecord(r));
        }
      }
    } catch (e) {
      console.error('Failed to parse performance reviews', e);
    }
    return initialPerformanceReviews;
  });

  useEffect(() => {
    safeSetLocalStorage('tgi_performance_reviews', JSON.stringify(reviews));
  }, [reviews]);

  // Cash Advances (Kasbon & Cicilan Potongan Gaji) State
  const [cashAdvances, setCashAdvances] = useState<CashAdvance[]>(() => {
    try {
      const saved = localStorage.getItem('tgi_cash_advances_data');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((c) => !isLegacyDummyRecord(c));
        }
      }
    } catch (e) {
      console.error('Failed to parse cash advances', e);
    }
    return initialCashAdvances;
  });

  useEffect(() => {
    safeSetLocalStorage('tgi_cash_advances_data', JSON.stringify(cashAdvances));
  }, [cashAdvances]);

  // Listen to storage events across browser tabs so Portal Karyawan and Panel Admin HR sync immediately
  useEffect(() => {
    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === 'tgi_cash_advances_data' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setCashAdvances(parsed);
        } catch (err) {
          console.error(err);
        }
      }
      if (e.key === 'tgi_employees_data' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setEmployees(hydrateEmployeesListFromStorage(parsed));
        } catch (err) {
          console.error(err);
        }
      }
      if (e.key === 'tgi_company_config' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed && typeof parsed === 'object') setCompanyConfig(parsed);
        } catch (err) {
          console.error(err);
        }
      }
      if (e.key === 'tgi_attendances_data' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setAttendances(parsed);
        } catch (err) {
          console.error(err);
        }
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  // Payslip Modal State
  const [selectedPayslip, setSelectedPayslip] = useState<PayrollRecord | null>(null);

  // Pending counts for badges & alerts
  const pendingLeaves = leaveRequests.filter((l) => l.status === 'Menunggu Persetujuan');
  const pendingOvertimes = overtimeRequests.filter((o) => o.status === 'Menunggu Persetujuan');
  const pendingReimbursements = reimbursements.filter((r) => r.status === 'Menunggu Persetujuan');
  const pendingCashAdvances = cashAdvances.filter((c) => c.status === 'pending');

  // Web Gatekeeper PIN Unlock State (controls initial entry into the web app)
  const [isWebPinUnlocked, setIsWebPinUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('tgi_web_pin_unlocked') === 'true';
    } catch {
      return false;
    }
  });

  // Admin PIN / Security Unlock State (Strictly verified via cryptographic session signature & anti-privilege-escalation guard)
  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(() => {
    return isAdminSessionVerified();
  });

  const [isAdminAuthModalOpen, setIsAdminAuthModalOpen] = useState(false);

  // Mode Dashboard: 'admin' (Panel Admin) atau 'employee' (Portal Karyawan Self-Service)
  const [dashboardMode, setDashboardMode] = useState<'admin' | 'employee'>(() => {
    try {
      if (!isAdminSessionVerified()) return 'employee';
      const saved = localStorage.getItem('tgi_dashboard_mode');
      return saved === 'admin' ? 'admin' : 'employee';
    } catch {
      return 'employee';
    }
  });

  // Anti-Privilege Escalation Runtime Guard: strip any URL query overrides (?mode=admin, ?admin=true) and block storage tampering
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (
        url.searchParams.has('mode') ||
        url.searchParams.has('admin') ||
        url.searchParams.has('role')
      ) {
        url.searchParams.delete('mode');
        url.searchParams.delete('admin');
        url.searchParams.delete('role');
        window.history.replaceState({}, document.title, url.pathname + url.search);
      }
    } catch {
      // ignore URL parse errors
    }

    if (dashboardMode === 'admin' && (!isAdminUnlocked || !isAdminSessionVerified())) {
      setIsAdminUnlocked(false);
      setDashboardMode('employee');
    }
  }, [dashboardMode, isAdminUnlocked]);

  useEffect(() => {
    safeSetLocalStorage(
      'tgi_dashboard_mode',
      isAdminUnlocked && isAdminSessionVerified() ? dashboardMode : 'employee'
    );
  }, [dashboardMode, isAdminUnlocked]);

  const handleUnlockWeb = (options: {
    mode: 'admin' | 'employee';
    employeeId?: string;
    unlockAdmin?: boolean;
    adminEmail?: string;
    adminRole?: string;
  }) => {
    setIsWebPinUnlocked(true);
    try {
      sessionStorage.setItem('tgi_web_pin_unlocked', 'true');
    } catch (e) {
      console.error(e);
    }

    if (options.unlockAdmin) {
      const targetEmail = (
        options.adminEmail ||
        adminUser?.email ||
        companyConfig.adminGoogleEmail ||
        'jpexakun7@gmail.com'
      )
        .trim()
        .toLowerCase();
      markAdminSessionVerified(targetEmail);
      setIsAdminUnlocked(true);
      const matchedAdm = (companyConfig.allowedGoogleAdmins || []).find(
        (a) => a.email.trim().toLowerCase() === targetEmail
      );
      const matchedEmp = employees.find(
        (e) => (e.email || '').trim().toLowerCase() === targetEmail
      );
      const resolvedRole =
        matchedAdm?.role ||
        options.adminRole ||
        getMappedAdminRoleByEmail(targetEmail) ||
        'Super Admin';
      const nextAdminUser: GoogleAdminUser = {
        id: matchedAdm?.id || `gadmin-${Date.now()}`,
        email: matchedAdm?.email || targetEmail,
        name:
          matchedAdm?.name ||
          matchedEmp?.fullName ||
          targetEmail.split('@')[0].replace(/[._-]/g, ' '),
        picture:
          matchedAdm?.avatarUrl ||
          matchedEmp?.avatarUrl ||
          `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(targetEmail)}`,
        role: resolvedRole,
        lastLogin: new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        phone: matchedAdm?.phone || matchedEmp?.phone,
      };
      setAdminUser(nextAdminUser);
      try {
        localStorage.setItem('tgi_admin_google_user', JSON.stringify(nextAdminUser));
      } catch (e) {
        console.error(e);
      }
      setDashboardMode('admin');
    } else {
      // Strictly lock Admin mode & purge any Admin session memory when entering via Employee NIK & PIN
      setIsAdminUnlocked(false);
      setAdminUser(null);
      if (options.employeeId) {
        markEmployeeSessionLocked(options.employeeId);
        setActiveEmployeeId(options.employeeId);
      } else {
        clearAllAuthSessions();
        try {
          sessionStorage.setItem('tgi_web_pin_unlocked', 'true');
        } catch {
          // ignore
        }
      }
      setDashboardMode('employee');
    }
  };

  const handleAdminUnlockSuccess = (authenticatedAdmin?: GoogleAdminUser) => {
    const targetEmail = (
      authenticatedAdmin?.email ||
      adminUser?.email ||
      companyConfig.adminGoogleEmail ||
      'jpexakun7@gmail.com'
    )
      .trim()
      .toLowerCase();
    markAdminSessionVerified(targetEmail);
    setIsAdminUnlocked(true);

    const matchedAdm = (companyConfig.allowedGoogleAdmins || []).find(
      (a) => a.email.trim().toLowerCase() === targetEmail
    );
    const matchedEmp = employees.find(
      (e) => (e.email || '').trim().toLowerCase() === targetEmail
    );
    const resolvedRole =
      matchedAdm?.role ||
      authenticatedAdmin?.role ||
      getMappedAdminRoleByEmail(targetEmail) ||
      'Super Admin';

    const nextAdminUser: GoogleAdminUser = {
      id: matchedAdm?.id || authenticatedAdmin?.id || `gadmin-${Date.now()}`,
      email: matchedAdm?.email || targetEmail,
      name:
        matchedAdm?.name ||
        authenticatedAdmin?.name ||
        matchedEmp?.fullName ||
        targetEmail.split('@')[0].replace(/[._-]/g, ' '),
      picture:
        matchedAdm?.avatarUrl ||
        authenticatedAdmin?.picture ||
        matchedEmp?.avatarUrl ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(targetEmail)}`,
      role: resolvedRole,
      lastLogin: new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      phone: matchedAdm?.phone || authenticatedAdmin?.phone || matchedEmp?.phone,
    };

    setAdminUser(nextAdminUser);
    try {
      localStorage.setItem('tgi_admin_google_user', JSON.stringify(nextAdminUser));
    } catch (e) {
      console.error(e);
    }

    setDashboardMode('admin');
    setIsAdminAuthModalOpen(false);
    logActivity(
      'LOGIN_ACTIVITY',
      'Autentikasi',
      `Akses Panel Admin (${resolvedRole}) berhasil dibuka oleh ${targetEmail} melalui verifikasi Kata Sandi terenkripsi.`,
      { severity: 'info' }
    );
  };

  const handleLockAdmin = () => {
    clearAllAuthSessions();
    setIsAdminUnlocked(false);
    setIsWebPinUnlocked(false);
    setDashboardMode('employee');
    logActivity(
      'LOGIN_ACTIVITY',
      'Autentikasi',
      'Mengunci layar keamanan web dan mengakhiri sesi pengguna aktif.',
      { severity: 'info' }
    );
  };

  const handleToggleDashboardMode = () => {
    if (dashboardMode === 'employee') {
      // Sesi Login Ketat: Hanya pengguna dengan sesi Admin terverifikasi yang dapat beralih ke Dashboard Admin HR
      if (isAdminUnlocked && isAdminSessionVerified()) {
        setDashboardMode('admin');
      } else {
        setIsAdminAuthModalOpen(true);
      }
    } else {
      setDashboardMode('employee');
    }
  };

  // Selected Employee ID for Portal Karyawan (Strictly locked to sessionStorage when logged in as Employee)
  const [activeEmployeeId, setActiveEmployeeId] = useState<string>(() => {
    try {
      return (
        sessionStorage.getItem('tgi_locked_employee_id') ||
        localStorage.getItem('tgi_active_employee_id') ||
        ''
      );
    } catch {
      return '';
    }
  });

  // Determine current active employee in Portal Karyawan
  // Keamanan Sesi Ketat: Jika bukan Admin resmi yang terverifikasi, kunci ketat hanya pada ID karyawan yang login di sessionStorage
  const currentEmployee = useMemo(() => {
    const isVerifiedAdmin = Boolean(isAdminUnlocked && isAdminSessionVerified());
    if (!isVerifiedAdmin) {
      try {
        const lockedId = sessionStorage.getItem('tgi_locked_employee_id');
        if (lockedId) {
          const lockedEmp = employees.find((e) => e.id === lockedId);
          if (lockedEmp) return lockedEmp;
        }
      } catch {
        // ignore
      }
    }
    if (activeEmployeeId) {
      const found = employees.find((e) => e.id === activeEmployeeId);
      if (found) return found;
    }
    if (adminUser?.email) {
      const matched = employees.find(
        (e) =>
          e.googleEmail?.toLowerCase() === adminUser.email.toLowerCase() ||
          e.email?.toLowerCase() === adminUser.email.toLowerCase()
      );
      if (matched) return matched;
    }
    return employees[0] || initialEmployees[0];
  }, [activeEmployeeId, employees, adminUser, isAdminUnlocked]);

  useEffect(() => {
    if (currentEmployee?.id && currentEmployee.id !== activeEmployeeId) {
      setActiveEmployeeId(currentEmployee.id);
      try {
        localStorage.setItem('tgi_active_employee_id', currentEmployee.id);
      } catch (e) {
        console.error(e);
      }
    }
  }, [currentEmployee, activeEmployeeId]);

  // Auto-sync Payrolls so every active employee always has a calculated PayrollRecord (THP, PPh 21 TER 2026, BPJS, & Potongan Terlambat/Absen)
  const syncedPayrolls = useMemo(() => {
    const deletedIds = new Set(getDeletedEmployeeIds());
    const validEmployees = employees.filter(
      (e) => !deletedIds.has(e.id) && !isEmployeePartTime(e)
    );
    const activeEmps = validEmployees.filter((e) => e.isActive !== false);
    const currentPeriod =
      companyConfig.currentPayrollPeriod ||
      getActivePayrollPeriodByDate(new Date(), companyConfig.cutOffEndDay || 25);
    const cutOffStart = companyConfig.cutOffStartDay || 26;
    const cutOffEnd = companyConfig.cutOffEndDay || 25;
    const isPastCutoff = isPayrollPeriodPastCutoff(
      currentPeriod,
      new Date(),
      cutOffStart,
      cutOffEnd
    );
    const isPeriodLocked = Boolean(
      (companyConfig.lockedPayrollPeriods || []).includes(currentPeriod) || isPastCutoff
    );
    const waivedIdsForPeriod = companyConfig.waivedLateEmployeeIds?.[currentPeriod] || [];
    const targetPeriodYm = normalizePeriodToYearMonth(currentPeriod);

    return activeEmps.map((emp) => {
      // Hanya cari record payroll yang periodenya SAMA PERSIS dengan currentPeriod (jangan pernah mencampur periode lain)
      const existing = payrolls.find(
        (p) =>
          p.employeeId === emp.id &&
          (p.period === currentPeriod ||
            (Boolean(targetPeriodYm) && normalizePeriodToYearMonth(p.period) === targetPeriodYm))
      );

      // Jika periode sudah dikunci / melewati cut-off tanggal 25 dan sudah memiliki arsip snapshot, kembalikan snapshot permanen (Read-Only)
      if (
        (isPeriodLocked || existing?.isLocked) &&
        existing &&
        (existing.takeHomePay > 0 ||
          existing.baseSalary > 0 ||
          (Array.isArray(existing.dailyWorkBreakdown) && existing.dailyWorkBreakdown.length > 0))
      ) {
        return {
          ...existing,
          period: currentPeriod,
          isLocked: true,
          lockedAt: existing.lockedAt || 'Arsip Cut-Off Tgl 25',
        };
      }

      const penaltySummary = calculateEmployeeAttendancePenalty(
        emp,
        attendances,
        companyConfig.workShifts,
        companyConfig.attendancePenaltyPolicy,
        currentPeriod,
        cutOffStart,
        cutOffEnd
      );

      // Filter Pengajuan Lembur khusus dalam rentang Cut-Off periode ini (26 bln lalu s/d 25 bln ini)
      // Jika lembur hari Minggu berstatus 'day_off_replacement' (Tukar Hari Libur), otomatis dihitung 0 menit lembur
      const sundayRestDayOvertimeDates = new Set<string>(
        (penaltySummary.dailyWorkBreakdown || [])
          .filter((d) => d.isRestDayOvertime && !d.isDayOffReplacement)
          .map((d) => d.date)
      );
      const employeeOts = filterOvertimeRequestsForPeriod(
        overtimeRequests,
        emp.id,
        currentPeriod,
        cutOffStart,
        cutOffEnd,
        true
      );
      const approvedOtMinutes = employeeOts.reduce(
        (acc, curr) => acc + getEffectiveOvertimeMinutesForPayroll(curr, sundayRestDayOvertimeDates),
        0
      );
      const effectiveOtMinutes = approvedOtMinutes;

      const isLateFeeWaived = Boolean(
        existing?.isLateFeeWaived !== undefined
          ? existing.isLateFeeWaived
          : waivedIdsForPeriod.includes(emp.id)
      );

      const empAdjustment = getEmployeeAdjustmentForPeriod(
        employeeAdjustments,
        emp,
        currentPeriod,
        false
      );
      const empDeduction = getEmployeePayrollDeductionForPeriod(
        payrollDeductions,
        emp,
        currentPeriod,
        false
      );
      const empThr = getActiveEmployeeThrForPayslip(
        thrPayouts,
        emp,
        currentPeriod
      );

      const periodBonusTotal = getEmployeeBonusesForPeriod(
        employeeBonuses,
        emp,
        currentPeriod,
        false
      ).totalAmount;
      const kpiBaseBonus =
        existing?.kpiBonus !== undefined
          ? Math.max(0, Math.round(Number(existing.kpiBonus) || 0))
          : Math.max(0, Math.round((Number(existing?.bonus) || 0) - periodBonusTotal));

      const deterministicId =
        existing?.id || `pay-${targetPeriodYm || currentPeriod.replace(/\s+/g, '-')}-${emp.id}`;
      const lockedTimestamp = isPeriodLocked
        ? existing?.lockedAt ||
          `${getMonthlyCutoffDateRange(currentPeriod, cutOffStart, cutOffEnd).endDate}T23:59:59+07:00`
        : existing?.lockedAt;

      const computed = calculatePayroll(
        emp,
        currentPeriod,
        effectiveOtMinutes,
        kpiBaseBonus,
        penaltySummary.totalLateMinutes,
        existing?.cashAdvanceDeduction || 0,
        existing?.cashAdvanceNotes,
        {
          workDaysPerWeek: penaltySummary.workDaysPerWeek,
          standardWorkingDays: penaltySummary.monthlyWorkingDaysDivisor,
          hourlyRate: penaltySummary.hourlyRate,
          totalActualWorkHours: penaltySummary.totalActualWorkHours,
          standardWorkHoursPerDay: penaltySummary.standardWorkHoursPerDay,
          dailyWorkBreakdown: penaltySummary.dailyWorkBreakdown,
          presentDaysCount: penaltySummary.presentDaysCount,
          restDayOvertimeDaysCount: penaltySummary.restDayOvertimeDaysCount,
          restDayOvertimeMinutes: penaltySummary.restDayOvertimeMinutes,
          dayOffReplacementDaysCount: penaltySummary.dayOffReplacementDaysCount,
          rawAlphaDaysBeforeReplacement: penaltySummary.rawAlphaDaysBeforeReplacement,
          alphaDaysReplacedCount: penaltySummary.alphaDaysReplacedCount,
          unpaidLeaveDaysReplacedCount: penaltySummary.unpaidLeaveDaysReplacedCount,
          lateFrequency: penaltySummary.lateFrequency,
          totalLateMinutes: penaltySummary.totalLateMinutes,
          latePenaltyAmount: penaltySummary.latePenaltyAmount,
          alphaDaysCount: penaltySummary.alphaDaysCount,
          alphaPenaltyAmount: penaltySummary.alphaPenaltyAmount,
          attendanceDeductionNotes: penaltySummary.deductionNotes,
          isLateFeeWaived,
          originalLateDeduction: penaltySummary.totalDeductionAmount,
          waiverReason: existing?.waiverReason || 'Dispensasi Tugas Luar / HR',
          isLocked: isPeriodLocked,
          lockedAt: lockedTimestamp,
          penaltyPolicy: companyConfig.attendancePenaltyPolicy,
          employeeAdjustment: empAdjustment,
          payrollDeduction: empDeduction,
          thrPayout: empThr,
          leaveRequests,
          employeeBonuses,
          cashAdvances,
          overtimeMultiplier: companyConfig.defaultOvertimeMultiplier || 1.5,
        }
      );

      return {
        ...computed,
        id: deterministicId,
        referenceNumber: existing?.referenceNumber || computed.referenceNumber,
        paymentStatus: isPastCutoff
          ? existing?.paymentStatus || 'Lunas'
          : existing?.paymentStatus || computed.paymentStatus,
        paymentDate: isPastCutoff
          ? existing?.paymentDate ||
            getMonthlyCutoffDateRange(currentPeriod, cutOffStart, cutOffEnd).endDate
          : existing?.paymentDate || computed.paymentDate,
        isLocked: isPeriodLocked,
        lockedAt: lockedTimestamp,
      };
    });
  }, [
    employees,
    payrolls,
    overtimeRequests,
    attendances,
    leaveRequests,
    employeeBonuses,
    employeeAdjustments,
    payrollDeductions,
    thrPayouts,
    cashAdvances,
    companyConfig.currentPayrollPeriod,
    companyConfig.lockedPayrollPeriods,
    companyConfig.waivedLateEmployeeIds,
    companyConfig.workShifts,
    companyConfig.attendancePenaltyPolicy,
    companyConfig.defaultOvertimeMultiplier,
    companyConfig.cutOffStartDay,
    companyConfig.cutOffEndDay,
  ]);

  // Gabungan seluruh PayrollRecord lintas periode (periode aktif + seluruh arsip bulan-bulan sebelumnya)
  // untuk kebutuhan Riwayat Slip Gaji & Absensi di Portal Karyawan maupun Panel Admin
  const allPeriodsPayrolls = useMemo<PayrollRecord[]>(() => {
    const deletedIds = new Set(getDeletedEmployeeIds());
    const activeEmps = employees.filter(
      (e) => e.isActive !== false && !deletedIds.has(e.id) && !isEmployeePartTime(e)
    );
    const cutOffStart = companyConfig.cutOffStartDay || 26;
    const cutOffEnd = companyConfig.cutOffEndDay || 25;
    const map = new Map<string, PayrollRecord>();

    // 1. Masukkan semua arsip tersimpan dari state payrolls & localStorage archive
    for (const rec of [...getSavedPayrollArchivesLocal(), ...payrolls]) {
      if (rec?.employeeId && rec?.period && !deletedIds.has(rec.employeeId)) {
        map.set(getPayrollArchiveKey(rec.employeeId, rec.period), rec);
      }
    }

    // 2. Masukkan hasil sinkronisasi periode yang sedang dipilih saat ini
    for (const rec of syncedPayrolls) {
      if (rec?.employeeId && rec?.period) {
        map.set(getPayrollArchiveKey(rec.employeeId, rec.period), rec);
      }
    }

    // 3. Pastikan arsip 3 bulan sebelumnya (misal Oktober 2026, September 2026, Agustus 2026) selalu tersedia & terkunci
    const activeWibPeriod = getActivePayrollPeriodByDate(new Date(), cutOffEnd);
    const p1 = getPreviousPayrollPeriod(activeWibPeriod);
    const p2 = getPreviousPayrollPeriod(p1);
    const p3 = getPreviousPayrollPeriod(p2);
    const archivePeriods = [p1, p2, p3].filter((p) =>
      isPayrollPeriodPastCutoff(p, new Date(), cutOffStart, cutOffEnd)
    );

    for (const archPeriod of archivePeriods) {
      const archYm = normalizePeriodToYearMonth(archPeriod);
      const cutoffRange = getMonthlyCutoffDateRange(archPeriod, cutOffStart, cutOffEnd);
      for (const emp of activeEmps) {
        const key = getPayrollArchiveKey(emp.id, archPeriod);
        const existingArch = map.get(key);
        if (
          existingArch &&
          (existingArch.takeHomePay > 0 ||
            existingArch.baseSalary > 0 ||
            (Array.isArray(existingArch.dailyWorkBreakdown) &&
              existingArch.dailyWorkBreakdown.length > 0))
        ) {
          if (!existingArch.isLocked) {
            map.set(key, {
              ...existingArch,
              isLocked: true,
              lockedAt: existingArch.lockedAt || `${cutoffRange.endDate}T23:59:59+07:00`,
            });
          }
          continue;
        }

        const pen = calculateEmployeeAttendancePenalty(
          emp,
          attendances,
          companyConfig.workShifts,
          companyConfig.attendancePenaltyPolicy,
          archPeriod,
          cutOffStart,
          cutOffEnd
        );
        const archSundayOtDates = new Set<string>(
          (pen.dailyWorkBreakdown || [])
            .filter((d) => d.isRestDayOvertime && !d.isDayOffReplacement)
            .map((d) => d.date)
        );
        const empOts = filterOvertimeRequestsForPeriod(
          overtimeRequests,
          emp.id,
          archPeriod,
          cutOffStart,
          cutOffEnd,
          true
        );
        const otMins = empOts.reduce(
          (acc, c) => acc + getEffectiveOvertimeMinutesForPayroll(c, archSundayOtDates),
          0
        );

        const empAdj = getEmployeeAdjustmentForPeriod(employeeAdjustments, emp, archPeriod, false);
        const empDed = getEmployeePayrollDeductionForPeriod(
          payrollDeductions,
          emp,
          archPeriod,
          false
        );
        const empThr = getActiveEmployeeThrForPayslip(thrPayouts, emp, archPeriod);
        const lockedAtIso = `${cutoffRange.endDate}T23:59:59+07:00`;

        const computedArch = calculatePayroll(
          emp,
          archPeriod,
          otMins,
          0,
          pen.totalLateMinutes,
          0,
          undefined,
          {
            workDaysPerWeek: pen.workDaysPerWeek,
            standardWorkingDays: pen.monthlyWorkingDaysDivisor,
            hourlyRate: pen.hourlyRate,
            totalActualWorkHours: pen.totalActualWorkHours,
            standardWorkHoursPerDay: pen.standardWorkHoursPerDay,
            dailyWorkBreakdown: pen.dailyWorkBreakdown,
            presentDaysCount: pen.presentDaysCount,
            restDayOvertimeDaysCount: pen.restDayOvertimeDaysCount,
            restDayOvertimeMinutes: pen.restDayOvertimeMinutes,
            dayOffReplacementDaysCount: pen.dayOffReplacementDaysCount,
            rawAlphaDaysBeforeReplacement: pen.rawAlphaDaysBeforeReplacement,
            alphaDaysReplacedCount: pen.alphaDaysReplacedCount,
            unpaidLeaveDaysReplacedCount: pen.unpaidLeaveDaysReplacedCount,
            lateFrequency: pen.lateFrequency,
            totalLateMinutes: pen.totalLateMinutes,
            latePenaltyAmount: pen.latePenaltyAmount,
            alphaDaysCount: pen.alphaDaysCount,
            alphaPenaltyAmount: pen.alphaPenaltyAmount,
            attendanceDeductionNotes: pen.deductionNotes,
            isLocked: true,
            lockedAt: lockedAtIso,
            penaltyPolicy: companyConfig.attendancePenaltyPolicy,
            employeeAdjustment: empAdj,
            payrollDeduction: empDed,
            thrPayout: empThr,
            leaveRequests,
            employeeBonuses,
            cashAdvances,
            overtimeMultiplier: companyConfig.defaultOvertimeMultiplier || 1.5,
          }
        );

        map.set(key, {
          ...computedArch,
          id: `pay-${archYm || archPeriod.replace(/\s+/g, '-')}-${emp.id}`,
          paymentStatus: 'Lunas',
          paymentDate: cutoffRange.endDate,
          isLocked: true,
          lockedAt: lockedAtIso,
        });
      }
    }

    return Array.from(map.values());
  }, [
    employees,
    payrolls,
    syncedPayrolls,
    overtimeRequests,
    attendances,
    leaveRequests,
    employeeBonuses,
    employeeAdjustments,
    payrollDeductions,
    thrPayouts,
    cashAdvances,
    companyConfig.cutOffStartDay,
    companyConfig.cutOffEndDay,
    companyConfig.workShifts,
    companyConfig.attendancePenaltyPolicy,
    companyConfig.defaultOvertimeMultiplier,
  ]);

  // Sinkronisasi & Penguncian Otomatis saat melewati Tanggal Cut-Off 25 (Memasuki Tanggal 26 pukul 00:00 WIB)
  useEffect(() => {
    if (employees.length === 0) return;
    const checkAndEnforceAutoCutoffReset = () => {
      const cutOffStart = companyConfig.cutOffStartDay || 26;
      const cutOffEnd = companyConfig.cutOffEndDay || 25;
      const activeWibPeriod = getActivePayrollPeriodByDate(new Date(), cutOffEnd);
      const prevCyclePeriod = getPreviousPayrollPeriod(activeWibPeriod);

      // Simpan arsip periode sebelumnya yang telah melewati cut-off tanggal 25 ke localStorage & Supabase
      const pastCompletedRecords = allPeriodsPayrolls.filter(
        (r) =>
          r.period &&
          isPayrollPeriodPastCutoff(r.period, new Date(), cutOffStart, cutOffEnd) &&
          r.isLocked
      );
      if (pastCompletedRecords.length > 0) {
        savePayrollArchivesLocal(pastCompletedRecords);
      }

      // Jika periode saat ini di companyConfig baru saja melewati tanggal 25 (memasuki tanggal 26 WIB),
      // kunci otomatis periode sebelumnya ke Supabase dan pindahkan periode default ke siklus bulan berikutnya!
      const lastAutoAdvancedFrom = localStorage.getItem('tgi_last_auto_cutoff_advanced_period');
      if (
        isPayrollPeriodPastCutoff(prevCyclePeriod, new Date(), cutOffStart, cutOffEnd) &&
        lastAutoAdvancedFrom !== prevCyclePeriod
      ) {
        localStorage.setItem('tgi_last_auto_cutoff_advanced_period', prevCyclePeriod);
        const prevPeriodRecords = allPeriodsPayrolls.filter((r) => r.period === prevCyclePeriod);
        if (prevPeriodRecords.length > 0) {
          void upsertPayrollPeriodArchiveSnapshotToSupabase(prevCyclePeriod, prevPeriodRecords);
        }
        setCompanyConfig((prev) => {
          const lockedSet = new Set(prev.lockedPayrollPeriods || []);
          lockedSet.add(prevCyclePeriod);
          const shouldAdvanceActive =
            prev.currentPayrollPeriod === prevCyclePeriod || !prev.currentPayrollPeriod;
          const nextConfig: CompanyConfig = {
            ...prev,
            currentPayrollPeriod: shouldAdvanceActive ? activeWibPeriod : prev.currentPayrollPeriod,
            lockedPayrollPeriods: Array.from(lockedSet),
          };
          void upsertCompanyConfigToSupabase(nextConfig);
          return nextConfig;
        });
      }
    };

    checkAndEnforceAutoCutoffReset();
    const timer = setInterval(checkAndEnforceAutoCutoffReset, 60_000);
    return () => clearInterval(timer);
  }, [
    employees.length,
    allPeriodsPayrolls,
    companyConfig.cutOffStartDay,
    companyConfig.cutOffEndDay,
  ]);

  // -------------------------------------------------------------
  // Supabase Connection, Real-time Sync for 7 Tables (Deferred until Authenticated)
  // -------------------------------------------------------------
  const isSessionAuthenticated =
    !(companyConfig.securitySettings?.requirePinForWebAccess ?? true) ||
    isWebPinUnlocked ||
    Boolean(adminUser);

  const refreshSupabaseStatus = async () => {
    try {
      const status = await checkSupabaseStatus();
      setSupabaseStatus(status);

      // Security Audit Guard: Do NOT fetch sensitive employee/payroll tables before authentication
      if (!isSessionAuthenticated) {
        return;
      }

      if (status.isTablesCreated) {
        // Ensure any deleted_employee_ids are permanently deleted from Supabase before fetching
        const deletedList = getDeletedEmployeeIds();
        if (deletedList.length > 0 && isAdminUnlocked) {
          await Promise.allSettled(deletedList.map((delId) => deleteEmployeeFromSupabase(delId)));
        }
        const deletedIds = new Set(getDeletedEmployeeIds());
        const lockedEmpId = sessionStorage.getItem('tgi_locked_employee_id');

        // 1. Fetch employees real-time from Supabase (if employee-only session, fetch only their own record)
        let authoritativeEmployees: Employee[] = [];
        if (!isAdminUnlocked && dashboardMode === 'employee' && lockedEmpId) {
          const singleEmp = await fetchEmployeeByIdFromSupabase(lockedEmpId);
          if (singleEmp && !deletedIds.has(singleEmp.id)) {
            const preservedSingle = mergePreservingPartTimeStatus([singleEmp], employees);
            authoritativeEmployees = preservedSingle;
            setEmployees(preservedSingle);
          } else {
            const cloudEmps = await fetchEmployeesFromSupabase();
            if (cloudEmps !== null) {
              const filteredOwn = mergePreservingPartTimeStatus(
                cloudEmps.filter((e) => e.id === lockedEmpId && !deletedIds.has(e.id)),
                employees
              );
              authoritativeEmployees = filteredOwn;
              setEmployees(filteredOwn);
            }
          }
        } else {
          const cloudEmps = await fetchEmployeesFromSupabase();
          authoritativeEmployees = mergePreservingPartTimeStatus(
            employees.filter((e) => !deletedIds.has(e.id)),
            employees
          );
          if (cloudEmps !== null) {
            const cleanCloudEmps = mergePreservingPartTimeStatus(
              cloudEmps.filter((e) => !deletedIds.has(e.id)),
              employees
            );
            authoritativeEmployees = cleanCloudEmps;
            setEmployees(cleanCloudEmps);
            try {
              localStorage.setItem(
                'tgi_employees_data',
                JSON.stringify(sanitizeEmployeesListForStorage(cleanCloudEmps))
              );
            } catch {
              // ignore
            }
          }
        }
        const validEmpIds = new Set(authoritativeEmployees.map((e) => e.id));

        // 2. Fetch assets (and unassign any asset linked to a deleted employee)
        const cloudAssets = await fetchAssetsFromSupabase();
        if (cloudAssets !== null) {
          const cleanedAssets = cloudAssets.map((a) =>
            a.assignedToEmployeeId && deletedIds.has(a.assignedToEmployeeId)
              ? {
                  ...a,
                  assignedToEmployeeId: null,
                  assignedToEmployeeName: null,
                  assignedToEmployeeNik: null,
                  status: 'Tersedia' as const,
                }
              : a
          );
          setAssets(cleanedAssets);
        }

        // 3. Fetch attendances (Presensi) first so real-time daily salary (Hari Hadir Aktual × Gaji Per Hari) is accurate
        const cloudAtts = await fetchAttendancesFromSupabase();
        const authoritativeAttendances =
          cloudAtts !== null
            ? cloudAtts.filter((a) => !deletedIds.has(a.employeeId) && validEmpIds.has(a.employeeId))
            : attendances;
        if (cloudAtts !== null) {
          setAttendances(authoritativeAttendances);
        }

        // 4. Fetch payrolls & auto-generate missing payroll records only for active non-deleted regular employees
        const cloudPayrolls = await fetchPayrollsFromSupabase();
        const activeEmpsList = authoritativeEmployees.filter(
          (e) => e.isActive !== false && !deletedIds.has(e.id) && !isEmployeePartTime(e)
        );
        if (cloudPayrolls !== null) {
          const currentPeriod =
            companyConfig.currentPayrollPeriod ||
            getActivePayrollPeriodByDate(new Date(), companyConfig.cutOffEndDay || 25);
          const targetYm = normalizePeriodToYearMonth(currentPeriod);
          const isPeriodLocked = Boolean(
            (companyConfig.lockedPayrollPeriods || []).includes(currentPeriod) ||
              isPayrollPeriodPastCutoff(
                currentPeriod,
                new Date(),
                companyConfig.cutOffStartDay || 26,
                companyConfig.cutOffEndDay || 25
              )
          );
          const mergedCurrentPeriodPayrolls = activeEmpsList.map((emp) => {
            const found = cloudPayrolls.find(
              (p) =>
                p.employeeId === emp.id &&
                (p.period === currentPeriod ||
                  (Boolean(targetYm) && normalizePeriodToYearMonth(p.period) === targetYm))
            );
            if (found && (isPeriodLocked || found.isLocked)) {
              return {
                ...found,
                isLocked: true,
              };
            }
            const penaltySummary = calculateEmployeeAttendancePenalty(
              emp,
              authoritativeAttendances,
              companyConfig.workShifts,
              companyConfig.attendancePenaltyPolicy,
              currentPeriod,
              companyConfig.cutOffStartDay || 26,
              companyConfig.cutOffEndDay || 25
            );
            const generated = calculatePayroll(
              emp,
              currentPeriod,
              found?.overtimeMinutes || 0,
              found?.bonus || 0,
              penaltySummary.totalLateMinutes,
              found?.cashAdvanceDeduction || 0,
              found?.cashAdvanceNotes,
              {
                hourlyRate: penaltySummary.hourlyRate,
                totalActualWorkHours: penaltySummary.totalActualWorkHours,
                standardWorkHoursPerDay: penaltySummary.standardWorkHoursPerDay,
                dailyWorkBreakdown: penaltySummary.dailyWorkBreakdown,
                presentDaysCount: penaltySummary.presentDaysCount,
                lateFrequency: penaltySummary.lateFrequency,
                totalLateMinutes: penaltySummary.totalLateMinutes,
                latePenaltyAmount: penaltySummary.latePenaltyAmount,
                alphaDaysCount: penaltySummary.alphaDaysCount,
                alphaPenaltyAmount: penaltySummary.alphaPenaltyAmount,
                attendanceDeductionNotes: penaltySummary.deductionNotes,
                isLateFeeWaived: found?.isLateFeeWaived,
                waiverReason: found?.waiverReason,
                penaltyPolicy: companyConfig.attendancePenaltyPolicy,
              }
            );
            const finalRec: PayrollRecord = found
              ? {
                  ...generated,
                  id: found.id,
                  referenceNumber: found.referenceNumber || generated.referenceNumber,
                  paymentStatus: found.paymentStatus || generated.paymentStatus,
                  paymentDate: found.paymentDate || generated.paymentDate,
                }
              : {
                  ...generated,
                  id: `pay-${targetYm || currentPeriod.replace(/\s+/g, '-')}-${emp.id}`,
                };
            upsertPayrollToSupabase(finalRec);
            return finalRec;
          });
          // Pertahankan seluruh arsip periode lain dari cloudPayrolls + local archive tanpa menimpanya
          const combinedByPeriod = new Map<string, PayrollRecord>();
          for (const cp of cloudPayrolls) {
            if (cp?.employeeId && cp?.period && !deletedIds.has(cp.employeeId)) {
              combinedByPeriod.set(getPayrollArchiveKey(cp.employeeId, cp.period), cp);
            }
          }
          for (const mp of mergedCurrentPeriodPayrolls) {
            combinedByPeriod.set(getPayrollArchiveKey(mp.employeeId, mp.period), mp);
          }
          const finalAll = Array.from(combinedByPeriod.values());
          savePayrollArchivesLocal(finalAll);
          setPayrolls(finalAll);
        } else {
          setPayrolls((prev) =>
            prev.filter((p) => !deletedIds.has(p.employeeId) && validEmpIds.has(p.employeeId))
          );
        }

        // 5. Fetch leave requests (Cuti & Izin)
        const cloudLeaves = await fetchLeaveRequestsFromSupabase();
        if (cloudLeaves !== null) {
          setLeaveRequests(
            cloudLeaves.filter((l) => !deletedIds.has(l.employeeId) && validEmpIds.has(l.employeeId))
          );
        }

        // 6. Fetch overtime requests (Lembur)
        const cloudOvertimes = await fetchOvertimeRequestsFromSupabase();
        if (cloudOvertimes !== null) {
          setOvertimeRequests(
            cloudOvertimes.filter(
              (o) => !deletedIds.has(o.employeeId) && validEmpIds.has(o.employeeId)
            )
          );
        }

        // 7. Fetch reimbursements (Klaim Biaya)
        const cloudReimbursements = await fetchReimbursementsFromSupabase();
        if (cloudReimbursements !== null) {
          setReimbursements(
            cloudReimbursements.filter(
              (r) => !deletedIds.has(r.employeeId) && validEmpIds.has(r.employeeId)
            )
          );
        }

        // 7b. Fetch Part-Time Weekly Logs & Sunday Payouts
        const cloudPtLogs = await fetchPartTimeLogsFromSupabase();
        if (cloudPtLogs !== null) {
          setPartTimeLogs(cloudPtLogs.filter((l) => !deletedIds.has(l.employeeId)));
        }
        const cloudPtPayouts = await fetchPartTimeWeeklyPayoutsFromSupabase();
        if (cloudPtPayouts !== null) {
          setPartTimePayouts(cloudPtPayouts.filter((p) => !deletedIds.has(p.employeeId)));
        }

        // 7c. Cloud-First Fetch untuk Manajemen Bonus, Tunjangan & Kedisiplinan, Potongan Absensi & Kasbon, THR, Kasbon, dan Pengaturan Perusahaan
        const [
          cloudBonuses,
          cloudAdjustments,
          cloudDeductions,
          cloudThrPayouts,
          cloudCashAdvances,
          cloudCompanyConfig,
        ] = await Promise.all([
          fetchEmployeeBonuses(),
          fetchEmployeeAdjustments(),
          fetchPayrollDeductions(),
          fetchThrPayoutsFromSupabase(),
          fetchCashAdvancesFromSupabase(),
          fetchCompanyConfigFromSupabase(),
        ]);

        if (Array.isArray(cloudBonuses)) {
          setEmployeeBonuses(cloudBonuses.filter((b) => !deletedIds.has(b.employee_id)));
        }
        if (Array.isArray(cloudAdjustments)) {
          setEmployeeAdjustments(cloudAdjustments.filter((a) => !deletedIds.has(a.employee_id)));
        }
        if (Array.isArray(cloudDeductions)) {
          setPayrollDeductions(cloudDeductions.filter((d) => !deletedIds.has(d.employee_id)));
        }
        if (Array.isArray(cloudThrPayouts)) {
          setThrPayouts(cloudThrPayouts.filter((t) => !deletedIds.has(t.employee_id)));
        }
        if (cloudCashAdvances !== null) {
          if (cloudCashAdvances.length === 0 && cashAdvances.length > 0) {
            cashAdvances
              .filter((c) => !isLegacyDummyRecord(c) && !deletedIds.has(c.employeeId))
              .forEach((c) => {
                void upsertCashAdvanceToSupabase(c);
              });
          } else {
            setCashAdvances(
              cloudCashAdvances.filter(
                (c) => !isLegacyDummyRecord(c) && !deletedIds.has(c.employeeId)
              )
            );
          }
        }
        if (cloudCompanyConfig !== null && Object.keys(cloudCompanyConfig).length > 0) {
          const cutOffEnd = Number(cloudCompanyConfig.cutOffEndDay) || 25;
          const cutOffStart = Number(cloudCompanyConfig.cutOffStartDay) || 26;
          const realTimePeriod = getActivePayrollPeriodByDate(new Date(), cutOffEnd);
          const resolvedCloudPeriod =
            !cloudCompanyConfig.currentPayrollPeriod ||
            cloudCompanyConfig.currentPayrollPeriod === 'Oktober 2026' ||
            cloudCompanyConfig.currentPayrollPeriod === 'Maret 2026' ||
            isPayrollPeriodPastCutoff(
              cloudCompanyConfig.currentPayrollPeriod,
              new Date(),
              cutOffStart,
              cutOffEnd
            )
              ? realTimePeriod
              : cloudCompanyConfig.currentPayrollPeriod;
          setCompanyConfig((prev) => {
            const lockedSet = new Set([
              ...(prev.lockedPayrollPeriods || []),
              ...(cloudCompanyConfig.lockedPayrollPeriods || []),
            ]);
            const prevCycle = getPreviousPayrollPeriod(realTimePeriod);
            for (const hp of [prevCycle, 'Oktober 2026', 'September 2026', 'Agustus 2026']) {
              if (hp && isPayrollPeriodPastCutoff(hp, new Date(), cutOffStart, cutOffEnd)) {
                lockedSet.add(hp);
              }
            }
            return {
              ...prev,
              ...cloudCompanyConfig,
              currentPayrollPeriod: resolvedCloudPeriod,
              lockedPayrollPeriods: Array.from(lockedSet),
              workShifts:
                Array.isArray(cloudCompanyConfig.workShifts) &&
                cloudCompanyConfig.workShifts.length > 0
                  ? cloudCompanyConfig.workShifts
                  : prev.workShifts,
              officeBranches: ensureDefaultOfficeBranches(
                Array.isArray(cloudCompanyConfig.officeBranches) &&
                  cloudCompanyConfig.officeBranches.length > 0
                  ? cloudCompanyConfig.officeBranches
                  : prev.officeBranches
              ),
              attendancePenaltyPolicy: getAttendancePenaltyPolicy(
                cloudCompanyConfig.attendancePenaltyPolicy || prev.attendancePenaltyPolicy
              ),
            };
          });
          if (Array.isArray(cloudCompanyConfig.allowedGoogleAdmins)) {
            const activeEmails = cloudCompanyConfig.allowedGoogleAdmins
              .filter((a) => a?.email && a.status === 'active')
              .map((a) => a.email);
            registerAllowedAdminEmails(
              activeEmails,
              cloudCompanyConfig.allowedGoogleAdmins.map((a) => ({
                email: a.email,
                role: a.role,
                status: a.status,
              }))
            );
            setAdminUser((prevUser) => {
              if (!prevUser?.email) return prevUser;
              const matched = cloudCompanyConfig.allowedGoogleAdmins?.find(
                (a) => a.email.trim().toLowerCase() === prevUser.email.trim().toLowerCase()
              );
              if (matched && matched.role !== prevUser.role) {
                const syncedUser: GoogleAdminUser = {
                  ...prevUser,
                  role: matched.role,
                  name: matched.name || prevUser.name,
                };
                try {
                  localStorage.setItem('tgi_admin_google_user', JSON.stringify(syncedUser));
                } catch {
                  // ignore
                }
                return syncedUser;
              }
              return prevUser;
            });
          }
        }

        // 8. Clean up local states (reviews, cashAdvances, assetLogs, notifications) so they only reference valid real employees
        setReviews((prev) =>
          prev.filter((r) => !isLegacyDummyRecord(r) && validEmpIds.has(r.employeeId))
        );
        setCashAdvances((prev) =>
          prev.filter((c) => !isLegacyDummyRecord(c) && validEmpIds.has(c.employeeId))
        );
        setAssetLogs((prev) =>
          prev.filter(
            (l) =>
              !isLegacyDummyRecord(l) &&
              (!l.employeeId || validEmpIds.has(l.employeeId))
          )
        );
        setNotifications((prev) =>
          prev.filter(
            (n) =>
              !isLegacyDummyRecord(n) &&
              (!n.recipientEmployeeId || validEmpIds.has(n.recipientEmployeeId))
          )
        );
        setSystemAuditLogs((prev) =>
          ensureUniqueRecordIds(
            prev.filter((l) => !isLegacyDummyRecord(l)),
            'log'
          )
        );
      }
    } catch (err) {
      console.warn('Supabase status check failed:', err);
    }
  };

  const handleTriggerSeed = async () => {
    setIsSeedingSupabase(true);
    try {
      const deletedIds = new Set(getDeletedEmployeeIds());
      const activeEmps = employees.filter((e) => !deletedIds.has(e.id));

      // Push all active local modules to Supabase Cloud so other devices immediately see the exact same data
      await Promise.allSettled([
        ...activeEmps.map((e) => updateEmployeeInSupabase(e)),
        ...attendances
          .filter((a) => !deletedIds.has(a.employeeId))
          .map((a) => upsertAttendanceToSupabase(a)),
        ...employeeBonuses
          .filter((b) => !deletedIds.has(b.employee_id))
          .map((b) => addEmployeeBonus(b)),
        ...employeeAdjustments
          .filter((a) => !deletedIds.has(a.employee_id))
          .map((a) => upsertEmployeeAdjustment(a)),
        ...payrollDeductions
          .filter((d) => !deletedIds.has(d.employee_id))
          .map((d) => upsertPayrollDeduction(d)),
        ...thrPayouts
          .filter((t) => !deletedIds.has(t.employee_id))
          .map((t) => upsertThrPayoutToSupabase(t)),
        ...leaveRequests
          .filter((l) => !deletedIds.has(l.employeeId))
          .map((l) => upsertLeaveRequestToSupabase(l)),
        ...overtimeRequests
          .filter((o) => !deletedIds.has(o.employeeId))
          .map((o) => upsertOvertimeRequestToSupabase(o)),
        ...reimbursements
          .filter((r) => !deletedIds.has(r.employeeId))
          .map((r) => upsertReimbursementToSupabase(r)),
        ...cashAdvances
          .filter((c) => !deletedIds.has(c.employeeId))
          .map((c) => upsertCashAdvanceToSupabase(c)),
        ...payrolls
          .filter((p) => !deletedIds.has(p.employeeId))
          .map((p) => upsertPayrollToSupabase(p)),
        upsertCompanyConfigToSupabase(companyConfig),
      ]);

      await refreshSupabaseStatus();
      notifySupabaseSyncStatus({
        ok: true,
        module: 'Supabase Cloud',
        message: 'Seluruh data berhasil disinkronkan ke Supabase Cloud dan siap diakses dari semua perangkat.',
      });
    } catch (e) {
      console.error('Trigger seed error:', e);
    } finally {
      setIsSeedingSupabase(false);
    }
  };

  useEffect(() => {
    // Cloud-First: Selalu tarik data terbaru dari Supabase saat halaman dibuka/di-refresh (bahkan sebelum login agar daftar karyawan di layar login & PIN selalu sinkron antar-perangkat)
    refreshSupabaseStatus();

    const handleWindowFocus = () => {
      refreshSupabaseStatus();
    };
    window.addEventListener('focus', handleWindowFocus);
    return () => {
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, []);

  useEffect(() => {
    if (!isSessionAuthenticated) {
      return;
    }

    refreshSupabaseStatus();

    // Listen to real-time changes across all core tables
    const channel = supabase
      .channel('realtime-tgi-dashboard')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'employees' },
        (payload: any) => {
          const deletedIds = new Set(getDeletedEmployeeIds());
          if (payload.eventType === 'INSERT') {
            const newEmp = dbToEmployee(payload.new);
            if (deletedIds.has(newEmp.id)) return;
            setEmployees((prev) => {
              if (prev.some((e) => e.id === newEmp.id)) return prev;
              return [newEmp, ...prev];
            });
          } else if (payload.eventType === 'UPDATE') {
            const updatedEmp = dbToEmployee(payload.new);
            if (deletedIds.has(updatedEmp.id)) return;
            setEmployees((prev) =>
              mergePreservingPartTimeStatus(
                prev.map((e) => {
                  if (e.id !== updatedEmp.id) return e;
                  const mergedLogsMap = new Map<string, any>();
                  for (const s of [
                    ...(e.liveStreamSalesLogs || []),
                    ...(updatedEmp.liveStreamSalesLogs || []),
                  ]) {
                    if (s?.id) mergedLogsMap.set(s.id, s);
                  }
                  return {
                    ...e,
                    ...updatedEmp,
                    liveStreamSalesLogs: Array.from(mergedLogsMap.values()),
                  };
                }),
                prev
              )
            );
          } else if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as any)?.id;
            if (oldId) {
              addDeletedEmployeeId(oldId);
              setEmployees((prev) => prev.filter((e) => e.id !== oldId));
              setPayrolls((prev) => prev.filter((p) => p.employeeId !== oldId));
              setAttendances((prev) => prev.filter((a) => a.employeeId !== oldId));
              setLeaveRequests((prev) => prev.filter((l) => l.employeeId !== oldId));
              setOvertimeRequests((prev) => prev.filter((o) => o.employeeId !== oldId));
              setReimbursements((prev) => prev.filter((r) => r.employeeId !== oldId));
            }
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tgi_employees' },
        (payload: any) => {
          const row = payload.new as any;
          if (!row?.id) return;
          const isHost = Boolean(row.is_host === true);
          const isCoHost = Boolean(row.is_co_host === true);
          const hostPct = Number(row.host_commission_pct) || 0;
          const hostPcs = Number(row.host_commission_per_pcs) || 0;
          const coHostPct = Number(row.co_host_commission_pct) || 0;
          const coHostPcs = Number(row.co_host_commission_per_pcs) || 0;
          const rowEmpType = normalizeEmploymentType(row.employment_type || row.status);
          const rowHourly = Number(row.hourly_rate) || 0;
          const rowOvertime = Number(row.overtime_rate) || 0;
          setEmployees((prev) =>
            mergePreservingPartTimeStatus(
              prev.map((e) =>
                e.id === row.id
                  ? {
                      ...e,
                      employmentStatus:
                        rowEmpType === 'Part-Time' ? 'Part-Time' : e.employmentStatus,
                      status: rowEmpType === 'Part-Time' ? 'Part-Time' : e.status,
                      employmentType: rowEmpType || e.employmentType,
                      employment_type: rowEmpType || e.employment_type,
                      hourlyRate: rowHourly > 0 ? rowHourly : e.hourlyRate,
                      hourly_rate: rowHourly > 0 ? rowHourly : e.hourly_rate,
                      overtimeRate: rowOvertime > 0 ? rowOvertime : e.overtimeRate,
                      overtime_rate: rowOvertime > 0 ? rowOvertime : e.overtime_rate,
                      isLiveStreamHost: isHost,
                      is_host: isHost,
                      salesCommissionPercentage: hostPct,
                      host_commission_pct: hostPct,
                      salesCommissionPerPcs: hostPcs,
                      host_commission_per_pcs: hostPcs,
                      isCoHostLiveStream: isCoHost,
                      is_co_host: isCoHost,
                      coHostCommissionPercentage: coHostPct,
                      co_host_commission_pct: coHostPct,
                      coHostCommissionPerPcs: coHostPcs,
                      co_host_commission_per_pcs: coHostPcs,
                    }
                  : e
              ),
              prev
            )
          );
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tgi_livestream_sessions' },
        (payload: any) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            const session = dbToLivestreamSession(payload.new);
            if (!session.employeeId) return;
            setEmployees((prev) =>
              prev.map((e) => {
                if (e.id !== session.employeeId) return e;
                const existing = (e.liveStreamSalesLogs || []).filter(
                  (s) => s.id !== session.id
                );
                return {
                  ...e,
                  liveStreamSalesLogs: [session, ...existing],
                };
              })
            );
          } else if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as any)?.id;
            if (!oldId) return;
            setEmployees((prev) =>
              prev.map((e) => ({
                ...e,
                liveStreamSalesLogs: (e.liveStreamSalesLogs || []).filter(
                  (s) => s.id !== oldId
                ),
              }))
            );
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'company_assets' },
        (payload: any) => {
          if (payload.eventType === 'INSERT') {
            const newAsset = dbToAsset(payload.new);
            setAssets((prev) => {
              if (prev.some((a) => a.id === newAsset.id)) return prev;
              return [newAsset, ...prev];
            });
          } else if (payload.eventType === 'UPDATE') {
            const updatedAsset = dbToAsset(payload.new);
            setAssets((prev) => prev.map((a) => (a.id === updatedAsset.id ? updatedAsset : a)));
          } else if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as any)?.id;
            if (oldId) {
              setAssets((prev) => prev.filter((a) => a.id !== oldId));
            }
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'payrolls' },
        (payload: any) => {
          const deletedIds = new Set(getDeletedEmployeeIds());
          if (payload.eventType === 'INSERT') {
            const newPay = dbToPayroll(payload.new);
            if (deletedIds.has(newPay.employeeId)) return;
            setPayrolls((prev) => {
              if (prev.some((p) => p.id === newPay.id)) return prev;
              return [newPay, ...prev];
            });
          } else if (payload.eventType === 'UPDATE') {
            const updatedPay = dbToPayroll(payload.new);
            if (deletedIds.has(updatedPay.employeeId)) return;
            setPayrolls((prev) => prev.map((p) => (p.id === updatedPay.id ? updatedPay : p)));
          } else if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as any)?.id;
            if (oldId) {
              setPayrolls((prev) => prev.filter((p) => p.id !== oldId));
            }
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'attendances' },
        (payload: any) => {
          const deletedIds = new Set(getDeletedEmployeeIds());
          if (payload.eventType === 'INSERT') {
            const newAtt = dbToAttendance(payload.new);
            if (deletedIds.has(newAtt.employeeId)) return;
            setAttendances((prev) => {
              if (prev.some((a) => a.id === newAtt.id)) return prev;
              return [newAtt, ...prev];
            });
          } else if (payload.eventType === 'UPDATE') {
            const updatedAtt = dbToAttendance(payload.new);
            if (deletedIds.has(updatedAtt.employeeId)) return;
            setAttendances((prev) => prev.map((a) => (a.id === updatedAtt.id ? updatedAtt : a)));
          } else if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as any)?.id;
            if (oldId) {
              setAttendances((prev) => prev.filter((a) => a.id !== oldId));
            }
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'leave_requests' },
        (payload: any) => {
          const deletedIds = new Set(getDeletedEmployeeIds());
          if (payload.eventType === 'INSERT') {
            const newLeave = dbToLeave(payload.new);
            if (deletedIds.has(newLeave.employeeId)) return;
            setLeaveRequests((prev) => {
              if (prev.some((l) => l.id === newLeave.id)) return prev;
              return [newLeave, ...prev];
            });
          } else if (payload.eventType === 'UPDATE') {
            const updatedLeave = dbToLeave(payload.new);
            if (deletedIds.has(updatedLeave.employeeId)) return;
            setLeaveRequests((prev) => prev.map((l) => (l.id === updatedLeave.id ? updatedLeave : l)));
          } else if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as any)?.id;
            if (oldId) {
              setLeaveRequests((prev) => prev.filter((l) => l.id !== oldId));
            }
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'overtime_requests' },
        (payload: any) => {
          const deletedIds = new Set(getDeletedEmployeeIds());
          if (payload.eventType === 'INSERT') {
            const newOt = dbToOvertime(payload.new);
            if (deletedIds.has(newOt.employeeId)) return;
            setOvertimeRequests((prev) => {
              if (prev.some((o) => o.id === newOt.id)) return prev;
              return [newOt, ...prev];
            });
          } else if (payload.eventType === 'UPDATE') {
            const updatedOt = dbToOvertime(payload.new);
            if (deletedIds.has(updatedOt.employeeId)) return;
            setOvertimeRequests((prev) => prev.map((o) => (o.id === updatedOt.id ? updatedOt : o)));
          } else if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as any)?.id;
            if (oldId) {
              setOvertimeRequests((prev) => prev.filter((o) => o.id !== oldId));
            }
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reimbursements' },
        (payload: any) => {
          const deletedIds = new Set(getDeletedEmployeeIds());
          if (payload.eventType === 'INSERT') {
            const newClaim = dbToReimbursement(payload.new);
            if (deletedIds.has(newClaim.employeeId)) return;
            setReimbursements((prev) => {
              if (prev.some((c) => c.id === newClaim.id)) return prev;
              return [newClaim, ...prev];
            });
          } else if (payload.eventType === 'UPDATE') {
            const updatedClaim = dbToReimbursement(payload.new);
            if (deletedIds.has(updatedClaim.employeeId)) return;
            setReimbursements((prev) => prev.map((c) => (c.id === updatedClaim.id ? updatedClaim : c)));
          } else if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as any)?.id;
            if (oldId) {
              setReimbursements((prev) => prev.filter((c) => c.id !== oldId));
            }
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tgi_employee_bonuses' },
        () => {
          fetchEmployeeBonuses().then((list) => setEmployeeBonuses(list));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'employee_bonuses' },
        () => {
          fetchEmployeeBonuses().then((list) => setEmployeeBonuses(list));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'employee_adjustments' },
        () => {
          fetchEmployeeAdjustments().then((list) => setEmployeeAdjustments(list));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'payroll_deductions' },
        () => {
          fetchPayrollDeductions().then((list) => setPayrollDeductions(list));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tgi_thr_payouts' },
        () => {
          fetchThrPayoutsFromSupabase().then((list) => setThrPayouts(list));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tgi_parttime_logs' },
        () => {
          fetchPartTimeLogsFromSupabase().then((list) => setPartTimeLogs(list));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'cash_advances' },
        () => {
          fetchCashAdvancesFromSupabase().then((list) => {
            if (list) setCashAdvances(list);
          });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'company_settings' },
        () => {
          fetchCompanyConfigFromSupabase().then((cfg) => {
            if (cfg && Object.keys(cfg).length > 0) {
              setCompanyConfig((prev) => ({
                ...prev,
                ...cfg,
                officeBranches: ensureDefaultOfficeBranches(
                  Array.isArray(cfg.officeBranches) && cfg.officeBranches.length > 0
                    ? cfg.officeBranches
                    : prev.officeBranches
                ),
              }));
            }
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isSessionAuthenticated, isAdminUnlocked, dashboardMode]);

  // Handlers for Employees
  const handleAddEmployee = (newEmp: Employee) => {
    removeDeletedEmployeeId(newEmp.id);
    markEmployeesModified();
    saveEmployeeEmploymentMetaLocal(newEmp);
    setEmployees((prev) => {
      const next = [newEmp, ...prev.filter((e) => e.id !== newEmp.id)];
      safeSetLocalStorage(
        'tgi_employees_data',
        JSON.stringify(sanitizeEmployeesListForStorage(next))
      );
      return next;
    });

    // Persist to Supabase asynchronously with fallback
    insertEmployeeToSupabase(newEmp);

    if (!isEmployeePartTime(newEmp)) {
      // Generate initial payroll record for new regular employee based on actual attendance days × daily salary
      const initialPenaltySummary = calculateEmployeeAttendancePenalty(
        newEmp,
        attendances,
        companyConfig.workShifts,
        companyConfig.attendancePenaltyPolicy,
        companyConfig.currentPayrollPeriod,
        companyConfig.cutOffStartDay || 26,
        companyConfig.cutOffEndDay || 25
      );
      const newPayroll = calculatePayroll(
        newEmp,
        companyConfig.currentPayrollPeriod,
        0,
        0,
        initialPenaltySummary.totalLateMinutes,
        0,
        undefined,
        {
          hourlyRate: initialPenaltySummary.hourlyRate,
          totalActualWorkHours: initialPenaltySummary.totalActualWorkHours,
          standardWorkHoursPerDay: initialPenaltySummary.standardWorkHoursPerDay,
          dailyWorkBreakdown: initialPenaltySummary.dailyWorkBreakdown,
          presentDaysCount: initialPenaltySummary.presentDaysCount,
          lateFrequency: initialPenaltySummary.lateFrequency,
          totalLateMinutes: initialPenaltySummary.totalLateMinutes,
          latePenaltyAmount: initialPenaltySummary.latePenaltyAmount,
          alphaDaysCount: initialPenaltySummary.alphaDaysCount,
          alphaPenaltyAmount: initialPenaltySummary.alphaPenaltyAmount,
          attendanceDeductionNotes: initialPenaltySummary.deductionNotes,
          penaltyPolicy: companyConfig.attendancePenaltyPolicy,
        }
      );
      setPayrolls((prev) => [newPayroll, ...prev]);
      upsertPayrollToSupabase(newPayroll);
    }

    logActivity(
      'EMPLOYEE_CREATE',
      'Data Karyawan',
      `Menambahkan karyawan baru: ${newEmp.fullName} (${newEmp.role}) di departemen ${newEmp.department}.`,
      {
        targetId: newEmp.id,
        targetName: `${newEmp.fullName} (NIK: ${newEmp.nik})`,
        newValue: `Tarif Per Jam: Rp ${(newEmp.hourlyRate || Math.round((newEmp.dailySalary || Math.round(newEmp.baseSalary / 25)) / getEmployeeStandardDailyHours(newEmp))).toLocaleString('id-ID')}/jam, Gaji Harian (${getEmployeeStandardDailyHours(newEmp)} Jam): Rp ${(newEmp.dailySalary || Math.round(newEmp.baseSalary / 25)).toLocaleString('id-ID')}, Status: ${newEmp.employmentStatus}`,
        severity: 'success',
      }
    );
  };

  const handleUpdateEmployee = (updatedEmp: Employee) => {
    markEmployeesModified();
    saveEmployeeEmploymentMetaLocal(updatedEmp);
    const oldEmp = employees.find((e) => e.id === updatedEmp.id);
    setEmployees((prev) => {
      const next = prev.map((e) => (e.id === updatedEmp.id ? updatedEmp : e));
      safeSetLocalStorage(
        'tgi_employees_data',
        JSON.stringify(sanitizeEmployeesListForStorage(next))
      );
      return next;
    });

    // Persist to Supabase asynchronously so Portal Admin & Portal Karyawan stay synced
    updateEmployeeInSupabase(updatedEmp);

    if (isEmployeePartTime(updatedEmp)) {
      // Part-Time employees are managed in Weekly Part-Time Payroll, remove from monthly payroll list
      setPayrolls((prev) => prev.filter((p) => p.employeeId !== updatedEmp.id));
    } else {
      // Update matching payroll calculation (real-time Hari Hadir Aktual × Gaji Per Hari)
      const penaltySummary = calculateEmployeeAttendancePenalty(
        updatedEmp,
        attendances,
        companyConfig.workShifts,
        companyConfig.attendancePenaltyPolicy,
        companyConfig.currentPayrollPeriod,
        companyConfig.cutOffStartDay || 26,
        companyConfig.cutOffEndDay || 25
      );
    setPayrolls((prev) =>
      prev.map((p) => {
        if (p.employeeId === updatedEmp.id) {
          const otMins =
            p.overtimeMinutes !== undefined
              ? p.overtimeMinutes
              : Math.round(p.overtimePay / Math.max(100, getOvertimeRatePerMinute(updatedEmp, 1.5)));
          const periodBonusTotal = getEmployeeBonusesForPeriod(
            employeeBonuses,
            updatedEmp,
            companyConfig.currentPayrollPeriod
          ).totalAmount;
          const kpiBaseBonus =
            p.kpiBonus !== undefined
              ? Math.max(0, Math.round(Number(p.kpiBonus) || 0))
              : Math.max(0, Math.round((Number(p.bonus) || 0) - periodBonusTotal));
          const empAdj = getEmployeeAdjustmentForPeriod(
            employeeAdjustments,
            updatedEmp,
            companyConfig.currentPayrollPeriod
          );
          const empDed = getEmployeePayrollDeductionForPeriod(
            payrollDeductions,
            updatedEmp,
            companyConfig.currentPayrollPeriod
          );
          const empThr = getActiveEmployeeThrForPayslip(
            thrPayouts,
            updatedEmp,
            companyConfig.currentPayrollPeriod
          );
          const recalculated = calculatePayroll(
            updatedEmp,
            companyConfig.currentPayrollPeriod,
            otMins,
            kpiBaseBonus,
            penaltySummary.totalLateMinutes,
            p.cashAdvanceDeduction,
            p.cashAdvanceNotes,
            {
              hourlyRate: penaltySummary.hourlyRate,
              totalActualWorkHours: penaltySummary.totalActualWorkHours,
              standardWorkHoursPerDay: penaltySummary.standardWorkHoursPerDay,
              dailyWorkBreakdown: penaltySummary.dailyWorkBreakdown,
              presentDaysCount: penaltySummary.presentDaysCount,
              lateFrequency: penaltySummary.lateFrequency,
              totalLateMinutes: penaltySummary.totalLateMinutes,
              latePenaltyAmount: penaltySummary.latePenaltyAmount,
              alphaDaysCount: penaltySummary.alphaDaysCount,
              alphaPenaltyAmount: penaltySummary.alphaPenaltyAmount,
              attendanceDeductionNotes: penaltySummary.deductionNotes,
              isLateFeeWaived: p.isLateFeeWaived,
              waiverReason: p.waiverReason,
              penaltyPolicy: companyConfig.attendancePenaltyPolicy,
              employeeAdjustment: empAdj,
              payrollDeduction: empDed,
              thrPayout: empThr,
              leaveRequests,
              employeeBonuses,
              cashAdvances,
              overtimeMultiplier: companyConfig.defaultOvertimeMultiplier || 1.5,
            }
          );
          upsertPayrollToSupabase(recalculated);
          return recalculated;
        }
        return p;
      })
    );
    }

    if (
      oldEmp &&
      (oldEmp.baseSalary !== updatedEmp.baseSalary ||
        (oldEmp.allowances?.position || 0) !== (updatedEmp.allowances?.position || 0) ||
        (oldEmp.allowances?.meal || 0) !== (updatedEmp.allowances?.meal || 0))
    ) {
      logActivity(
        'SALARY_UPDATE',
        'Gaji & Payroll',
        `Mengubah komponen gaji karyawan ${updatedEmp.fullName} (NIK: ${updatedEmp.nik}): Gaji Pokok Rp ${oldEmp.baseSalary.toLocaleString('id-ID')} → Rp ${updatedEmp.baseSalary.toLocaleString('id-ID')}.`,
        {
          targetId: updatedEmp.id,
          targetName: `${updatedEmp.fullName} (NIK: ${updatedEmp.nik})`,
          oldValue: `Gaji Pokok: Rp ${oldEmp.baseSalary.toLocaleString('id-ID')}, Tunj. Jabatan: Rp ${(oldEmp.allowances?.position || 0).toLocaleString('id-ID')}`,
          newValue: `Gaji Pokok: Rp ${updatedEmp.baseSalary.toLocaleString('id-ID')}, Tunj. Jabatan: Rp ${(updatedEmp.allowances?.position || 0).toLocaleString('id-ID')}`,
          severity: 'danger',
          notes: 'Perubahan komponen gaji dan tunjangan karyawan.',
        }
      );
    } else if (oldEmp && oldEmp.avatarUrl !== updatedEmp.avatarUrl) {
      logActivity(
        'EMPLOYEE_UPDATE',
        'Data Karyawan',
        `Memperbarui Foto Profil karyawan ${updatedEmp.fullName} (NIK: ${updatedEmp.nik}) dan menyinkronkan ke Portal Admin HR.`,
        {
          targetId: updatedEmp.id,
          targetName: updatedEmp.fullName,
          newValue: 'Foto Profil Diperbarui',
          severity: 'success',
        }
      );
    } else if (oldEmp && oldEmp.ktpPhotoUrl !== updatedEmp.ktpPhotoUrl) {
      logActivity(
        'EMPLOYEE_UPDATE',
        'Data Karyawan',
        `Mengunggah / memperbarui dokumen Foto KTP karyawan ${updatedEmp.fullName} (NIK: ${updatedEmp.nik}).`,
        {
          targetId: updatedEmp.id,
          targetName: updatedEmp.fullName,
          newValue: updatedEmp.ktpPhotoUrl ? 'Dokumen KTP Terunggah' : 'Dokumen KTP Dihapus',
          severity: 'success',
        }
      );
    } else {
      logActivity(
        'EMPLOYEE_UPDATE',
        'Data Karyawan',
        `Memperbarui profil data karyawan ${updatedEmp.fullName} (NIK: ${updatedEmp.nik}).`,
        {
          targetId: updatedEmp.id,
          targetName: updatedEmp.fullName,
          severity: 'info',
        }
      );
    }
  };

  const handleDeleteEmployee = (id: string) => {
    const empToDelete = employees.find((e) => e.id === id);

    // 1. Track deleted employee ID in localStorage (deleted_employee_ids) & mark employee data modified so it is never re-seeded or restored
    addDeletedEmployeeId(id);
    markEmployeesModified();

    // 2. Permanently delete from Supabase (DELETE FROM employees WHERE id = ...) and dependent tables
    deleteEmployeeFromSupabase(id);

    // 3. Remove from employees state & localStorage immediately
    setEmployees((prev) => {
      const remaining = prev.filter((e) => e.id !== id);
      safeSetLocalStorage(
        'tgi_employees_data',
        JSON.stringify(sanitizeEmployeesListForStorage(remaining))
      );
      return remaining;
    });

    // 4. Clean up all related records in state & localStorage so Dashboard, Payroll, Presensi, and Portal Karyawan stay 100% consistent
    setPayrolls((prev) => {
      const next = prev.filter((p) => p.employeeId !== id);
      safeSetLocalStorage('tgi_payrolls_data', JSON.stringify(next));
      return next;
    });
    setAttendances((prev) => {
      const next = prev.filter((a) => a.employeeId !== id);
      safeSetLocalStorage(
        'tgi_attendances_data',
        JSON.stringify(sanitizeAttendancesForStorage(next))
      );
      return next;
    });
    setLeaveRequests((prev) => {
      const next = prev.filter((l) => l.employeeId !== id);
      try {
        localStorage.setItem('tgi_leave_requests_data', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    setOvertimeRequests((prev) => {
      const next = prev.filter((o) => o.employeeId !== id);
      try {
        localStorage.setItem('tgi_overtime_requests_data', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    setReimbursements((prev) => {
      const next = prev.filter((r) => r.employeeId !== id);
      try {
        localStorage.setItem('tgi_reimbursements_data', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    setCashAdvances((prev) => {
      const next = prev.filter((c) => c.employeeId !== id);
      try {
        localStorage.setItem('tgi_cash_advances_data', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    setReviews((prev) => {
      const next = prev.filter((r) => r.employeeId !== id);
      try {
        localStorage.setItem('tgi_performance_reviews', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    setAssets((prev) => {
      const next = prev.map((a) =>
        a.assignedToEmployeeId === id
          ? {
              ...a,
              assignedToEmployeeId: null,
              assignedToEmployeeName: null,
              assignedToEmployeeNik: null,
              status: 'Tersedia' as const,
            }
          : a
      );
      try {
        localStorage.setItem('tgi_company_assets', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });

    if (activeEmployeeId === id) {
      const remaining = employees.filter((e) => e.id !== id);
      const nextId = remaining[0]?.id || '';
      setActiveEmployeeId(nextId);
      try {
        localStorage.setItem('tgi_active_employee_id', nextId);
      } catch (e) {
        console.error(e);
      }
    }

    logActivity(
      'EMPLOYEE_DELETE',
      'Data Karyawan',
      `Menghapus permanen data karyawan ${empToDelete?.fullName || id} (NIK: ${empToDelete?.nik || id}) - Jabatan: ${empToDelete?.role || '-'} dari database aktif (Supabase & LocalStorage).`,
      {
        targetId: id,
        targetName: empToDelete?.fullName || id,
        oldValue: empToDelete
          ? `Gaji Pokok: Rp ${empToDelete.baseSalary.toLocaleString('id-ID')}, Dept: ${empToDelete.department}, Status: ${empToDelete.employmentStatus}`
          : undefined,
        newValue: 'Data karyawan dan record payroll dihapus permanen (Supabase & LocalStorage)',
        severity: 'danger',
        notes: 'Penghapusan arsip karyawan oleh admin berwenang.',
      }
    );
  };

  // Handlers for Payroll
  const handleRecalculatePayroll = () => {
    const currentPeriod = companyConfig.currentPayrollPeriod;
    const isPeriodLocked = Boolean(
      (companyConfig.lockedPayrollPeriods || []).includes(currentPeriod)
    );
    if (isPeriodLocked) {
      return;
    }

    const waivedIdsForPeriod = companyConfig.waivedLateEmployeeIds?.[currentPeriod] || [];

    const currentPeriodYm = normalizePeriodToYearMonth(currentPeriod);
    const regularEmployees = employees.filter((e) => !isEmployeePartTime(e));
    const updated = regularEmployees.map((emp) => {
      // Deduplicated & Shift-evaluated Attendance Penalty Summary
      const penaltySummary = calculateEmployeeAttendancePenalty(
        emp,
        attendances,
        companyConfig.workShifts,
        companyConfig.attendancePenaltyPolicy,
        currentPeriod,
        companyConfig.cutOffStartDay || 26,
        companyConfig.cutOffEndDay || 25
      );

      const sundayRestDayOvertimeDates = new Set<string>(
        (penaltySummary.dailyWorkBreakdown || [])
          .filter((d) => d.isRestDayOvertime && !d.isDayOffReplacement)
          .map((d) => d.date)
      );
      // Find approved overtimes for this employee strictly within currentPeriod cut-off range (in minutes)
      const employeeOts = filterOvertimeRequestsForPeriod(
        overtimeRequests,
        emp.id,
        currentPeriod,
        companyConfig.cutOffStartDay || 26,
        companyConfig.cutOffEndDay || 25,
        true
      );
      const totalOtMinutes = employeeOts.reduce(
        (acc, curr) => acc + getEffectiveOvertimeMinutesForPayroll(curr, sundayRestDayOvertimeDates),
        0
      );

      // Find existing bonus & cash advance deduction for this exact period if any
      const existingRecord = payrolls.find(
        (p) =>
          p.employeeId === emp.id &&
          normalizePeriodToYearMonth(p.period) === currentPeriodYm
      );
      const periodBonusTotal = getEmployeeBonusesForPeriod(
        employeeBonuses,
        emp,
        currentPeriod
      ).totalAmount;
      const kpiBaseBonus = existingRecord
        ? existingRecord.kpiBonus !== undefined
          ? Math.max(0, Math.round(Number(existingRecord.kpiBonus) || 0))
          : Math.max(0, Math.round((Number(existingRecord.bonus) || 0) - periodBonusTotal))
        : 0;
      const caDeduct = existingRecord ? existingRecord.cashAdvanceDeduction : 0;
      const caNotes = existingRecord ? existingRecord.cashAdvanceNotes : undefined;
      const isLateFeeWaived = Boolean(
        existingRecord?.isLateFeeWaived !== undefined
          ? existingRecord.isLateFeeWaived
          : waivedIdsForPeriod.includes(emp.id)
      );

      const empAdjustment = getEmployeeAdjustmentForPeriod(
        employeeAdjustments,
        emp,
        currentPeriod
      );
      const empDeduction = getEmployeePayrollDeductionForPeriod(
        payrollDeductions,
        emp,
        currentPeriod
      );
      const empThr = getActiveEmployeeThrForPayslip(
        thrPayouts,
        emp,
        currentPeriod
      );

      const computed = calculatePayroll(
        emp,
        currentPeriod,
        totalOtMinutes,
        kpiBaseBonus,
        penaltySummary.totalLateMinutes,
        caDeduct,
        caNotes,
        {
          workDaysPerWeek: penaltySummary.workDaysPerWeek,
          standardWorkingDays: penaltySummary.monthlyWorkingDaysDivisor,
          hourlyRate: penaltySummary.hourlyRate,
          totalActualWorkHours: penaltySummary.totalActualWorkHours,
          standardWorkHoursPerDay: penaltySummary.standardWorkHoursPerDay,
          dailyWorkBreakdown: penaltySummary.dailyWorkBreakdown,
          presentDaysCount: penaltySummary.presentDaysCount,
          restDayOvertimeDaysCount: penaltySummary.restDayOvertimeDaysCount,
          restDayOvertimeMinutes: penaltySummary.restDayOvertimeMinutes,
          dayOffReplacementDaysCount: penaltySummary.dayOffReplacementDaysCount,
          rawAlphaDaysBeforeReplacement: penaltySummary.rawAlphaDaysBeforeReplacement,
          alphaDaysReplacedCount: penaltySummary.alphaDaysReplacedCount,
          unpaidLeaveDaysReplacedCount: penaltySummary.unpaidLeaveDaysReplacedCount,
          lateFrequency: penaltySummary.lateFrequency,
          totalLateMinutes: penaltySummary.totalLateMinutes,
          latePenaltyAmount: penaltySummary.latePenaltyAmount,
          alphaDaysCount: penaltySummary.alphaDaysCount,
          alphaPenaltyAmount: penaltySummary.alphaPenaltyAmount,
          attendanceDeductionNotes: penaltySummary.deductionNotes,
          isLateFeeWaived,
          originalLateDeduction: penaltySummary.totalDeductionAmount,
          waiverReason: existingRecord?.waiverReason || 'Dispensasi Tugas Luar / HR',
          penaltyPolicy: companyConfig.attendancePenaltyPolicy,
          employeeAdjustment: empAdjustment,
          payrollDeduction: empDeduction,
          thrPayout: empThr,
          leaveRequests,
          employeeBonuses,
          cashAdvances,
          overtimeMultiplier: companyConfig.defaultOvertimeMultiplier || 1.5,
        }
      );

      const finalRecord = existingRecord
        ? {
            ...computed,
            id: existingRecord.id,
            referenceNumber: existingRecord.referenceNumber || computed.referenceNumber,
          }
        : computed;

      upsertPayrollToSupabase(finalRecord);
      return finalRecord;
    });

    setPayrolls((prev) => {
      const map = new Map<string, PayrollRecord>();
      for (const p of prev) {
        if (p?.employeeId && p?.period) {
          map.set(getPayrollArchiveKey(p.employeeId, p.period), p);
        }
      }
      for (const u of updated) {
        if (u?.employeeId && u?.period) {
          map.set(getPayrollArchiveKey(u.employeeId, u.period), u);
        }
      }
      const next = Array.from(map.values());
      savePayrollArchivesLocal(next);
      return next;
    });

    logActivity(
      'PAYROLL_RUN',
      'Gaji & Payroll',
      `Menjalankan batch kalkulasi payroll periode "${currentPeriod}" (lembur per menit + potongan otomatis terlambat/absen) untuk seluruh ${employees.length} karyawan aktif.`,
      {
        targetId: `payroll-${currentPeriod}`,
        targetName: `Batch Payroll ${currentPeriod}`,
        severity: 'warning',
        notes: 'Sinkronisasi durasi menit lembur terverifikasi dan potongan denda keterlambatan/alpha.',
      }
    );
  };

  const handleChangePayrollPeriod = (newPeriod: string) => {
    if (!newPeriod || newPeriod === companyConfig.currentPayrollPeriod) return;
    const prevPeriod = companyConfig.currentPayrollPeriod;
    setCompanyConfig((prev) => {
      const next = {
        ...prev,
        currentPayrollPeriod: newPeriod,
      };
      void upsertCompanyConfigToSupabase(next);
      return next;
    });

    logActivity(
      'COMPANY_SETTINGS_UPDATE',
      'Gaji & Payroll',
      `Mengganti periode aktif penggajian (Payroll) dari "${prevPeriod}" menjadi "${newPeriod}".`,
      {
        targetId: `period-${newPeriod}`,
        targetName: `Periode Payroll: ${newPeriod}`,
        oldValue: prevPeriod,
        newValue: newPeriod,
        severity: 'info',
      }
    );
  };

  const handleToggleLockPayrollPeriod = (periodToToggle?: string) => {
    const targetPeriod = periodToToggle || companyConfig.currentPayrollPeriod;
    const currentLocked = companyConfig.lockedPayrollPeriods || [];
    const isCurrentlyLocked = currentLocked.includes(targetPeriod);
    const nextLocked = isCurrentlyLocked
      ? currentLocked.filter((p) => p !== targetPeriod)
      : [...currentLocked, targetPeriod];
    const nowIso = new Date().toISOString();

    setCompanyConfig((prev) => {
      const next = {
        ...prev,
        lockedPayrollPeriods: nextLocked,
      };
      void upsertCompanyConfigToSupabase(next);
      return next;
    });

    // Snapshot & freeze current syncedPayrolls into payrolls state & Supabase so THP will not change when locked
    const frozenRecords = syncedPayrolls.map((rec) => {
      const updatedRec: PayrollRecord = {
        ...rec,
        period: targetPeriod,
        isLocked: !isCurrentlyLocked,
        lockedAt: !isCurrentlyLocked ? nowIso : undefined,
        paymentStatus: !isCurrentlyLocked ? 'Lunas' : rec.paymentStatus,
      };
      upsertPayrollToSupabase(updatedRec);
      return updatedRec;
    });

    if (!isCurrentlyLocked) {
      void upsertPayrollPeriodArchiveSnapshotToSupabase(targetPeriod, frozenRecords);
    }

    setPayrolls((prev) => {
      const map = new Map<string, PayrollRecord>();
      for (const p of prev) {
        if (p?.employeeId && p?.period) {
          map.set(getPayrollArchiveKey(p.employeeId, p.period), p);
        }
      }
      for (const f of frozenRecords) {
        if (f?.employeeId && f?.period) {
          map.set(getPayrollArchiveKey(f.employeeId, f.period), f);
        }
      }
      const next = Array.from(map.values());
      savePayrollArchivesLocal(next);
      return next;
    });

    logActivity(
      'PAYROLL_RUN',
      'Gaji & Payroll',
      !isCurrentlyLocked
        ? `Mengunci / memfinalisasi perhitungan Payroll periode "${targetPeriod}". Nilai Take Home Pay (THP) seluruh karyawan telah dibekukan.`
        : `Membuka kembali kunci (Unlock) periode Payroll "${targetPeriod}" untuk penyesuaian data.`,
      {
        targetId: `lock-payroll-${targetPeriod}`,
        targetName: `Finalisasi Payroll ${targetPeriod}`,
        oldValue: isCurrentlyLocked ? 'Terkunci (Locked)' : 'Terbuka (Draft/Active)',
        newValue: !isCurrentlyLocked ? 'Terkunci (Finalized THP)' : 'Terbuka (Unlocked)',
        severity: !isCurrentlyLocked ? 'success' : 'warning',
      }
    );
  };

  const handleToggleWaiveLatePenalty = (employeeId: string, reason?: string) => {
    const currentPeriod = companyConfig.currentPayrollPeriod;
    const isPeriodLocked = Boolean(
      (companyConfig.lockedPayrollPeriods || []).includes(currentPeriod)
    );
    if (isPeriodLocked) return;

    const currentWaivedMap = companyConfig.waivedLateEmployeeIds || {};
    const currentList = currentWaivedMap[currentPeriod] || [];
    const emp = employees.find((e) => e.id === employeeId);
    const existingRec = syncedPayrolls.find((p) => p.employeeId === employeeId);
    const currentlyWaived = Boolean(
      existingRec?.isLateFeeWaived !== undefined
        ? existingRec.isLateFeeWaived
        : currentList.includes(employeeId)
    );
    const nextWaivedState = !currentlyWaived;

    const nextList = nextWaivedState
      ? Array.from(new Set([...currentList, employeeId]))
      : currentList.filter((id) => id !== employeeId);

    setCompanyConfig((prev) => ({
      ...prev,
      waivedLateEmployeeIds: {
        ...(prev.waivedLateEmployeeIds || {}),
        [currentPeriod]: nextList,
      },
    }));

    if (emp) {
      const penaltySummary = calculateEmployeeAttendancePenalty(
        emp,
        attendances,
        companyConfig.workShifts,
        companyConfig.attendancePenaltyPolicy,
        currentPeriod,
        companyConfig.cutOffStartDay || 26,
        companyConfig.cutOffEndDay || 25
      );
      const effectiveOtMins = existingRec?.overtimeMinutes || 0;
      const periodBonusTotal = getEmployeeBonusesForPeriod(
        employeeBonuses,
        emp,
        currentPeriod
      ).totalAmount;
      const kpiBaseBonus = existingRec
        ? existingRec.kpiBonus !== undefined
          ? Math.max(0, Math.round(Number(existingRec.kpiBonus) || 0))
          : Math.max(0, Math.round((Number(existingRec.bonus) || 0) - periodBonusTotal))
        : 0;
      const empAdj = getEmployeeAdjustmentForPeriod(employeeAdjustments, emp, currentPeriod);
      const empDed = getEmployeePayrollDeductionForPeriod(payrollDeductions, emp, currentPeriod);
      const empThr = getActiveEmployeeThrForPayslip(thrPayouts, emp, currentPeriod);
      const updatedRecord = calculatePayroll(
        emp,
        currentPeriod,
        effectiveOtMins,
        kpiBaseBonus,
        penaltySummary.totalLateMinutes,
        existingRec?.cashAdvanceDeduction || 0,
        existingRec?.cashAdvanceNotes,
        {
          workDaysPerWeek: penaltySummary.workDaysPerWeek,
          standardWorkingDays: penaltySummary.monthlyWorkingDaysDivisor,
          hourlyRate: penaltySummary.hourlyRate,
          totalActualWorkHours: penaltySummary.totalActualWorkHours,
          standardWorkHoursPerDay: penaltySummary.standardWorkHoursPerDay,
          dailyWorkBreakdown: penaltySummary.dailyWorkBreakdown,
          presentDaysCount: penaltySummary.presentDaysCount,
          restDayOvertimeDaysCount: penaltySummary.restDayOvertimeDaysCount,
          restDayOvertimeMinutes: penaltySummary.restDayOvertimeMinutes,
          dayOffReplacementDaysCount: penaltySummary.dayOffReplacementDaysCount,
          rawAlphaDaysBeforeReplacement: penaltySummary.rawAlphaDaysBeforeReplacement,
          alphaDaysReplacedCount: penaltySummary.alphaDaysReplacedCount,
          unpaidLeaveDaysReplacedCount: penaltySummary.unpaidLeaveDaysReplacedCount,
          lateFrequency: penaltySummary.lateFrequency,
          totalLateMinutes: penaltySummary.totalLateMinutes,
          latePenaltyAmount: penaltySummary.latePenaltyAmount,
          alphaDaysCount: penaltySummary.alphaDaysCount,
          alphaPenaltyAmount: penaltySummary.alphaPenaltyAmount,
          attendanceDeductionNotes: penaltySummary.deductionNotes,
          isLateFeeWaived: nextWaivedState,
          originalLateDeduction: penaltySummary.totalDeductionAmount,
          waiverReason: reason || 'Dispensasi Tugas Luar / Kebijakan HR',
          penaltyPolicy: companyConfig.attendancePenaltyPolicy,
          employeeAdjustment: empAdj,
          payrollDeduction: empDed,
          thrPayout: empThr,
          leaveRequests,
          employeeBonuses,
          cashAdvances,
          overtimeMultiplier: companyConfig.defaultOvertimeMultiplier || 1.5,
        }
      );

      const finalRec: PayrollRecord = existingRec
        ? {
            ...updatedRecord,
            id: existingRec.id,
            referenceNumber: existingRec.referenceNumber || updatedRecord.referenceNumber,
          }
        : updatedRecord;

      setPayrolls((prev) => {
        const exists = prev.some((p) => p.employeeId === employeeId);
        if (exists) {
          return prev.map((p) => (p.employeeId === employeeId ? finalRec : p));
        }
        return [...prev, finalRec];
      });
      upsertPayrollToSupabase(finalRec);

      logActivity(
        'SALARY_UPDATE',
        'Gaji & Payroll',
        nextWaivedState
          ? `Memberikan Dispensasi / Bebas Denda Keterlambatan untuk ${emp.fullName} (Periode ${currentPeriod}). Potongan denda Rp ${penaltySummary.totalDeductionAmount.toLocaleString('id-ID')} di-nol-kan tanpa menghapus log presensi.`
          : `Membatalkan Dispensasi Denda Keterlambatan untuk ${emp.fullName} (Periode ${currentPeriod}). Potongan denda kembali ke Rp ${penaltySummary.totalDeductionAmount.toLocaleString('id-ID')}.`,
        {
          targetId: emp.id,
          targetName: emp.fullName,
          oldValue: nextWaivedState
            ? `Denda: Rp ${penaltySummary.totalDeductionAmount.toLocaleString('id-ID')}`
            : 'Dispensasi Denda: Rp 0',
          newValue: nextWaivedState
            ? `Dispensasi Denda: Rp 0 (THP: Rp ${finalRec.takeHomePay.toLocaleString('id-ID')})`
            : `Denda Aktif: Rp ${penaltySummary.totalDeductionAmount.toLocaleString('id-ID')} (THP: Rp ${finalRec.takeHomePay.toLocaleString('id-ID')})`,
          severity: nextWaivedState ? 'info' : 'warning',
        }
      );
    }
  };

  const handleUpdatePenaltyPolicy = (newPolicy: AttendancePenaltyPolicy) => {
    setCompanyConfig((prev) => ({
      ...prev,
      attendancePenaltyPolicy: newPolicy,
    }));

    logActivity(
      'COMPANY_SETTINGS_UPDATE',
      'Pengaturan Sistem',
      `Memperbarui aturan denda keterlambatan & potongan absen: Toleransi ${newPolicy.gracePeriodMinutes} mnt, Skema Terlambat "${newPolicy.latePenaltyScheme}", Skema Alpha "${newPolicy.alphaPenaltyScheme}".`,
      {
        targetId: 'attendance-penalty-policy',
        targetName: 'Aturan Denda Keterlambatan & Absen',
        newValue: `Aktif: ${newPolicy.enabled ? 'Ya' : 'Tidak'}, Toleransi: ${newPolicy.gracePeriodMinutes} mnt, Flat: Rp ${newPolicy.flatLatePenaltyAmount.toLocaleString('id-ID')}, Per Menit: Rp ${newPolicy.perMinutePenaltyAmount.toLocaleString('id-ID')}`,
        severity: 'warning',
      }
    );
  };

  const handleUpdatePayrollRecord = (record: PayrollRecord) => {
    setPayrolls((prev) => {
      const exists = prev.some((p) => p.id === record.id || p.employeeId === record.employeeId);
      if (exists) {
        return prev.map((p) =>
          p.id === record.id || p.employeeId === record.employeeId ? record : p
        );
      }
      return [...prev, record];
    });
    upsertPayrollToSupabase(record);
    const emp = employees.find((e) => e.id === record.employeeId);
    const empName = emp?.fullName || record.employeeId;

    logActivity(
      'SALARY_UPDATE',
      'Gaji & Payroll',
      `Mengubah rincian slip gaji untuk ${empName} periode ${record.period}: Total THP Rp ${record.takeHomePay.toLocaleString('id-ID')}.`,
      {
        targetId: record.id,
        targetName: empName,
        newValue: `Take Home Pay: Rp ${record.takeHomePay.toLocaleString('id-ID')}, Bonus: Rp ${record.bonus.toLocaleString('id-ID')}, Lembur: Rp ${record.overtimePay.toLocaleString('id-ID')}`,
        severity: 'danger',
        notes: 'Penyesuaian manual rincian gaji / bonus karyawan.',
      }
    );
  };

  // Handlers for Attendance & Work Shifts (Enforcing Anti-Duplicate 1x Check-In & 1x Check-Out per Shift/Day + Automatic Late Minutes Calculation)
  const handleAddAttendance = (att: AttendanceRecord) => {
    const emp = employees.find((e) => e.id === att.employeeId);
    const empStdHours = getEmployeeStandardDailyHours(emp, STANDARD_WORK_HOURS_PER_DAY);
    const empShift = getEmployeeShift(emp, companyConfig.workShifts);
    const policy = getAttendancePenaltyPolicy(companyConfig.attendancePenaltyPolicy);
    const effectiveGrace = policy.useShiftGracePeriod
      ? empShift.gracePeriodMinutes
      : policy.gracePeriodMinutes;

    const isNonPresent =
      att.status === 'Sakit' ||
      att.status === 'Izin' ||
      att.status === 'Cuti' ||
      att.status === 'Alpa';

    const evaluatedInput =
      !isNonPresent && att.checkIn && att.checkIn !== '-' && att.checkIn.includes(':')
        ? evaluateAttendanceAgainstShift(
            att.checkIn,
            att.checkOut,
            empShift,
            effectiveGrace,
            empStdHours
          )
        : null;

    const normalizedAtt: AttendanceRecord = evaluatedInput
      ? {
          ...att,
          status: evaluatedInput.status,
          lateMinutes: evaluatedInput.lateMinutes,
          earlyLeaveMinutes: evaluatedInput.earlyLeaveMinutes,
          workHours: evaluatedInput.workHours,
          shiftId: att.shiftId || empShift.id,
          shiftName: att.shiftName || empShift.name,
          scheduledCheckIn: att.scheduledCheckIn || empShift.checkInTime,
          scheduledCheckOut: att.scheduledCheckOut || empShift.checkOutTime,
        }
      : {
          ...att,
          lateMinutes: 0,
        };

    // Resolve merged same-day attendance record synchronously so Supabase and Part-Time logs get full checkIn + checkOut
    const existingSameDay = attendances.find(
      (a) =>
        a.id === normalizedAtt.id ||
        (a.employeeId === normalizedAtt.employeeId && a.date === normalizedAtt.date)
    );

    let recordToPersist: AttendanceRecord = normalizedAtt;
    if (existingSameDay) {
      const alreadyHasCheckIn = Boolean(
        existingSameDay.checkIn &&
          existingSameDay.checkIn.trim() !== '' &&
          existingSameDay.checkIn !== '-'
      );
      const alreadyHasCheckOut = Boolean(
        existingSameDay.checkOut &&
          existingSameDay.checkOut.trim() !== '' &&
          existingSameDay.checkOut !== '-'
      );

      if (alreadyHasCheckIn && alreadyHasCheckOut) {
        recordToPersist = existingSameDay;
      } else {
        const finalCheckIn = alreadyHasCheckIn ? existingSameDay.checkIn : normalizedAtt.checkIn;
        const finalCheckOut = alreadyHasCheckOut
          ? existingSameDay.checkOut
          : normalizedAtt.checkOut;

        const mergedEval =
          !isNonPresent && finalCheckIn && finalCheckIn !== '-' && finalCheckIn.includes(':')
            ? evaluateAttendanceAgainstShift(
                finalCheckIn,
                finalCheckOut,
                empShift,
                effectiveGrace,
                empStdHours
              )
            : null;

        const mergedPhotoIn =
          existingSameDay.facePhotoSnapshot ||
          existingSameDay.photoIn ||
          normalizedAtt.facePhotoSnapshot ||
          normalizedAtt.photoIn;
        const mergedPhotoOut = alreadyHasCheckOut
          ? existingSameDay.checkOutPhotoSnapshot ||
            existingSameDay.facePhotoOut ||
            existingSameDay.photoOut
          : normalizedAtt.checkOutPhotoSnapshot ||
            normalizedAtt.facePhotoOut ||
            normalizedAtt.photoOut;

        recordToPersist = {
          ...existingSameDay,
          ...normalizedAtt,
          id: existingSameDay.id,
          checkIn: finalCheckIn,
          checkInFullTimestamp:
            existingSameDay.checkInFullTimestamp || normalizedAtt.checkInFullTimestamp,
          facePhotoSnapshot: mergedPhotoIn,
          photoIn: mergedPhotoIn,
          locationCoords: existingSameDay.locationCoords || normalizedAtt.locationCoords,
          locationAddress: existingSameDay.locationAddress || normalizedAtt.locationAddress,
          checkOut: finalCheckOut,
          checkOutFullTimestamp: alreadyHasCheckOut
            ? existingSameDay.checkOutFullTimestamp
            : normalizedAtt.checkOutFullTimestamp,
          checkOutPhotoSnapshot: mergedPhotoOut,
          photoOut: mergedPhotoOut,
          facePhotoOut: mergedPhotoOut,
          checkOutLocationCoords:
            normalizedAtt.checkOutLocationCoords || existingSameDay.checkOutLocationCoords,
          checkOutLocationAddress:
            normalizedAtt.checkOutLocationAddress || existingSameDay.checkOutLocationAddress,
          checkOutDistanceMeters:
            normalizedAtt.checkOutDistanceMeters ?? existingSameDay.checkOutDistanceMeters,
          isInOfficeRadius:
            normalizedAtt.isInOfficeRadius !== undefined
              ? normalizedAtt.isInOfficeRadius
              : existingSameDay.isInOfficeRadius,
          status: mergedEval ? mergedEval.status : normalizedAtt.status,
          lateMinutes: mergedEval ? mergedEval.lateMinutes : 0,
          earlyLeaveMinutes: mergedEval
            ? mergedEval.earlyLeaveMinutes
            : normalizedAtt.earlyLeaveMinutes,
          workHours: mergedEval ? mergedEval.workHours : normalizedAtt.workHours,
        };
      }
    }

    setAttendances((prev) => {
      const existsInPrev = prev.some(
        (a) =>
          a.id === recordToPersist.id ||
          (a.employeeId === recordToPersist.employeeId && a.date === recordToPersist.date)
      );
      if (existsInPrev) {
        return prev.map((a) =>
          a.id === recordToPersist.id ||
          (a.employeeId === recordToPersist.employeeId && a.date === recordToPersist.date)
            ? recordToPersist
            : a
        );
      }
      return [recordToPersist, ...prev];
    });

    upsertAttendanceToSupabase(recordToPersist);
    syncAttendanceToPartTimeLogs(recordToPersist);
  };

  const handleUpdateAttendance = (updatedAtt: AttendanceRecord) => {
    const emp = employees.find((e) => e.id === updatedAtt.employeeId);
    const empStdHours = getEmployeeStandardDailyHours(emp, STANDARD_WORK_HOURS_PER_DAY);
    const empShift = getEmployeeShift(emp, companyConfig.workShifts);
    const policy = getAttendancePenaltyPolicy(companyConfig.attendancePenaltyPolicy);
    const effectiveGrace = policy.useShiftGracePeriod
      ? empShift.gracePeriodMinutes
      : policy.gracePeriodMinutes;

    const isNonPresent =
      updatedAtt.status === 'Sakit' ||
      updatedAtt.status === 'Izin' ||
      updatedAtt.status === 'Cuti' ||
      updatedAtt.status === 'Alpa';

    const hasValidCheckIn =
      !isNonPresent &&
      Boolean(updatedAtt.checkIn && updatedAtt.checkIn !== '-' && updatedAtt.checkIn.includes(':'));

    const evalRes = hasValidCheckIn
      ? evaluateAttendanceAgainstShift(
          updatedAtt.checkIn,
          updatedAtt.checkOut,
          empShift,
          effectiveGrace,
          empStdHours
        )
      : null;

    const finalStatus = isNonPresent
      ? updatedAtt.status
      : updatedAtt.isManualStatus
      ? updatedAtt.status
      : evalRes
      ? evalRes.status
      : updatedAtt.status;

    const finalLateMinutes = isNonPresent
      ? 0
      : updatedAtt.isManualStatus
      ? updatedAtt.status === 'Hadir Tepat Waktu'
        ? 0
        : updatedAtt.lateMinutes > 0
        ? updatedAtt.lateMinutes
        : Math.max(1, evalRes?.rawLateMinutes || evalRes?.lateMinutes || 0)
      : evalRes
      ? evalRes.lateMinutes
      : 0;

    const normalizedAtt: AttendanceRecord = {
      ...updatedAtt,
      checkIn: isNonPresent ? '-' : updatedAtt.checkIn || '-',
      checkOut: isNonPresent ? '-' : updatedAtt.checkOut || '-',
      status: finalStatus,
      lateMinutes: finalLateMinutes,
      earlyLeaveMinutes: isNonPresent ? 0 : evalRes ? evalRes.earlyLeaveMinutes : 0,
      workHours: isNonPresent ? 0 : evalRes ? evalRes.workHours : updatedAtt.workHours || 0,
      shiftId: updatedAtt.shiftId || empShift.id,
      shiftName: updatedAtt.shiftName || empShift.name,
      scheduledCheckIn: empShift.checkInTime || updatedAtt.scheduledCheckIn || '09:00',
      scheduledCheckOut: empShift.checkOutTime || updatedAtt.scheduledCheckOut || '17:30',
    };

    const duplicateIdsToDelete: string[] = [];

    setAttendances((prev) => {
      const next: AttendanceRecord[] = [];
      let replaced = false;

      for (const a of prev) {
        const isSameRecord = a.id === normalizedAtt.id;
        const isSameDayAndEmployee =
          a.employeeId === normalizedAtt.employeeId && a.date === normalizedAtt.date;

        if (isSameRecord || isSameDayAndEmployee) {
          if (!replaced) {
            next.push(normalizedAtt);
            replaced = true;
          } else if (a.id !== normalizedAtt.id) {
            duplicateIdsToDelete.push(a.id);
          }
        } else {
          next.push(a);
        }
      }

      if (!replaced) {
        next.unshift(normalizedAtt);
      }

      safeSetLocalStorage(
        'tgi_attendances_data',
        JSON.stringify(sanitizeAttendancesForStorage(next))
      );
      return next;
    });

    upsertAttendanceToSupabase(normalizedAtt);
    syncAttendanceToPartTimeLogs(normalizedAtt);
    duplicateIdsToDelete.forEach((dupId) => deleteAttendanceFromSupabase(dupId));

    // Jika kehadiran pada Hari Minggu diubah status sunday_work_type ('overtime' | 'day_off_replacement'),
    // sinkronkan juga ke overtimeRequests pada tanggal & karyawan yang sama agar Payroll & Klaim Lembur selalu selaras
    if (isSundayDateString(normalizedAtt.date)) {
      const resolvedSundayMode = resolveSundayWorkType(
        normalizedAtt.sunday_work_type ?? normalizedAtt.sundayWorkType
      );
      saveSundayWorkTypeLocal(
        normalizedAtt.employeeId,
        normalizedAtt.date,
        resolvedSundayMode,
        normalizedAtt.id
      );
      setOvertimeRequests((prev) => {
        let changed = false;
        const next = prev.map((ot) => {
          if (ot.employeeId === normalizedAtt.employeeId && ot.date === normalizedAtt.date) {
            const currentMode = resolveSundayWorkType(ot.sunday_work_type ?? ot.sundayWorkType);
            if (currentMode !== resolvedSundayMode) {
              changed = true;
              const otMins = getOvertimeMinutes(ot);
              const nextPay =
                resolvedSundayMode === 'day_off_replacement'
                  ? 0
                  : emp
                  ? calculateOvertimeBreakdown(
                      emp,
                      otMins,
                      undefined,
                      companyConfig.defaultOvertimeMultiplier || 1.5
                    ).totalOvertimePay
                  : ot.calculatedPay;
              const syncedOt: OvertimeRequest = {
                ...ot,
                sunday_work_type: resolvedSundayMode,
                sundayWorkType: resolvedSundayMode,
                calculatedPay: nextPay,
              };
              upsertOvertimeRequestToSupabase(syncedOt);
              return syncedOt;
            }
          }
          return ot;
        });
        return changed ? next : prev;
      });
    }

    logActivity(
      'COMPANY_SETTINGS_UPDATE',
      'Data Karyawan',
      `Admin memperbarui log presensi harian ${emp?.fullName || updatedAtt.employeeId} (${updatedAtt.date}): Jam Masuk ${normalizedAtt.checkIn}, Jam Pulang ${normalizedAtt.checkOut}, Status "${normalizedAtt.status}".`,
      {
        targetId: normalizedAtt.id,
        targetName: `${emp?.fullName || updatedAtt.employeeId} (${updatedAtt.date})`,
        newValue: `Masuk: ${normalizedAtt.checkIn}, Pulang: ${normalizedAtt.checkOut}, Status: ${normalizedAtt.status}${normalizedAtt.lateMinutes > 0 ? ` (Terlambat ${normalizedAtt.lateMinutes} mnt)` : ''}`,
        severity: 'info',
      }
    );
  };

  const handleDeleteAttendance = (attId: string, employeeId?: string, date?: string) => {
    const targetAtt = attendances.find((a) => a.id === attId);
    const targetEmpId = employeeId || targetAtt?.employeeId;
    const targetDate = date || targetAtt?.date;
    const emp = employees.find((e) => e.id === targetEmpId);

    const idsToDelete = new Set<string>([attId]);
    attendances.forEach((a) => {
      if (
        a.id === attId ||
        (targetEmpId && targetDate && a.employeeId === targetEmpId && a.date === targetDate)
      ) {
        idsToDelete.add(a.id);
      }
    });

    setAttendances((prev) => {
      const next = prev.filter((a) => !idsToDelete.has(a.id));
      safeSetLocalStorage(
        'tgi_attendances_data',
        JSON.stringify(sanitizeAttendancesForStorage(next))
      );
      return next;
    });

    idsToDelete.forEach((delId) => deleteAttendanceFromSupabase(delId));

    logActivity(
      'COMPANY_SETTINGS_UPDATE',
      'Data Karyawan',
      `Admin menghapus log presensi harian ${emp?.fullName || targetEmpId || attId} pada tanggal ${targetDate || '-'}.`,
      {
        targetId: attId,
        targetName: `${emp?.fullName || targetEmpId || 'Karyawan'} (${targetDate || '-'})`,
        oldValue: targetAtt
          ? `Masuk: ${targetAtt.checkIn}, Pulang: ${targetAtt.checkOut}, Status: ${targetAtt.status}`
          : undefined,
        newValue: 'Log presensi dihapus permanen',
        severity: 'warning',
      }
    );
  };

  const handleUpdateShifts = (newShifts: WorkShift[]) => {
    const validShifts = newShifts.length > 0 ? newShifts : DEFAULT_WORK_SHIFTS;
    const defaultShift = validShifts.find((s) => s.isDefault) || validShifts[0];
    const validShiftIdsAndCodes = new Set<string>();
    validShifts.forEach((s) => {
      validShiftIdsAndCodes.add(s.id);
      if (s.code) validShiftIdsAndCodes.add(s.code);
    });

    setCompanyConfig((prev) => {
      const updatedConfig = {
        ...prev,
        workShifts: validShifts,
      };
      safeSetLocalStorage('tgi_company_config', JSON.stringify(updatedConfig));
      void upsertCompanyConfigToSupabase(updatedConfig);
      return updatedConfig;
    });

    // Ensure employees whose previous shift was deleted are automatically reassigned to the default shift & synced to Supabase
    setEmployees((prev) => {
      let hasReassigned = false;
      const next = prev.map((e) => {
        if (e.shiftId && !validShiftIdsAndCodes.has(e.shiftId)) {
          hasReassigned = true;
          const updatedEmp = { ...e, shiftId: defaultShift.id };
          updateEmployeeInSupabase(updatedEmp);
          return updatedEmp;
        }
        return e;
      });
      if (hasReassigned) {
        try {
          localStorage.setItem(
            'tgi_employees_data',
            JSON.stringify(sanitizeEmployeesListForStorage(next))
          );
        } catch {
          // ignore
        }
      }
      return hasReassigned ? next : prev;
    });

    logActivity(
      'SHIFT_SCHEDULE_UPDATE',
      'Pengaturan Sistem',
      `Memperbarui konfigurasi jadwal shift jam masuk, jam pulang, lokasi, & hari kerja (${validShifts.length} shift aktif).`,
      {
        targetId: 'work-shifts',
        targetName: 'Jadwal Shift Jam Kerja',
        newValue: validShifts
          .map(
            (s) =>
              `${s.code} (${s.name}): ${s.checkInTime}-${s.checkOutTime}, ${s.workDays?.length || 5} Hari/Mgg`
          )
          .join(' | '),
        severity: 'info',
      }
    );
  };

  const handleAssignEmployeeShift = (employeeId: string, shiftId: string) => {
    const emp = employees.find((e) => e.id === employeeId);
    const shift = (companyConfig.workShifts || DEFAULT_WORK_SHIFTS).find((s) => s.id === shiftId);

    setEmployees((prev) =>
      prev.map((e) => {
        if (e.id === employeeId) {
          const updatedEmp = { ...e, shiftId };
          updateEmployeeInSupabase(updatedEmp);
          return updatedEmp;
        }
        return e;
      })
    );

    if (emp && shift) {
      logActivity(
        'EMPLOYEE_SHIFT_ASSIGN',
        'Data Karyawan',
        `Mengubah jadwal shift kerja ${emp.fullName} (${emp.nik}) ke ${shift.name} (${shift.checkInTime} - ${shift.checkOutTime} WIB).`,
        {
          targetId: emp.id,
          targetName: emp.fullName,
          newValue: `${shift.code} (${shift.checkInTime} - ${shift.checkOutTime} WIB)`,
          severity: 'info',
        }
      );
    }
  };

  const handleBulkAssignDepartmentShift = (department: string, shiftId: string) => {
    const shift = (companyConfig.workShifts || DEFAULT_WORK_SHIFTS).find((s) => s.id === shiftId);

    setEmployees((prev) =>
      prev.map((e) => {
        if (department === 'ALL' || e.department === department) {
          const updatedEmp = { ...e, shiftId };
          updateEmployeeInSupabase(updatedEmp);
          return updatedEmp;
        }
        return e;
      })
    );

    if (shift) {
      logActivity(
        'EMPLOYEE_SHIFT_ASSIGN',
        'Data Karyawan',
        `Penugasan shift massal "${shift.name}" (${shift.checkInTime} - ${shift.checkOutTime} WIB) ke ${
          department === 'ALL' ? 'Seluruh Departemen' : `Departemen ${department}`
        }.`,
        {
          targetName: department === 'ALL' ? 'Semua Karyawan' : `Departemen ${department}`,
          newValue: `${shift.code} (${shift.checkInTime} - ${shift.checkOutTime} WIB)`,
          severity: 'info',
        }
      );
    }
  };

  // Handlers for Leave
  const handleApproveLeave = (id: string) => {
    const leave = leaveRequests.find((l) => l.id === id);
    const emp = leave ? employees.find((e) => e.id === leave.employeeId) : null;

    setLeaveRequests((prev) =>
      prev.map((l) => {
        if (l.id === id) {
          // Decrement employee remaining leave if annual leave and sync to Supabase
          if (l.type === 'Cuti Tahunan') {
            setEmployees((emps) =>
              emps.map((e) => {
                if (e.id === l.employeeId) {
                  const nextLeaveDays = Math.max(
                    0,
                    (Number(e.remainingLeaveDays) || 0) - (Number(l.totalDays) || 0)
                  );
                  const updatedEmp: Employee = {
                    ...e,
                    remainingLeaveDays: nextLeaveDays,
                    remaining_leave: nextLeaveDays,
                    leave_quota: nextLeaveDays,
                    leaveQuota: nextLeaveDays,
                  };
                  saveEmployeeEmploymentMetaLocal(updatedEmp);
                  void updateEmployeeInSupabase(updatedEmp);
                  void syncEmployeeLiveColumnsToSupabase(updatedEmp);
                  return updatedEmp;
                }
                return e;
              })
            );
          }
          const updated: LeaveRequest = {
            ...l,
            status: 'Disetujui',
            approvedBy: adminUser?.name || 'HRD Admin',
          };
          upsertLeaveRequestToSupabase(updated);
          return updated;
        }
        return l;
      })
    );

    logActivity(
      'LEAVE_STATUS_UPDATE',
      'Persetujuan & Klaim',
      `Menyetujui permohonan ${leave?.type || 'Cuti'} (${leave?.totalDays || 1} hari) untuk ${emp?.fullName || leave?.employeeId || 'Karyawan'}.`,
      {
        targetId: id,
        targetName: emp?.fullName || leave?.employeeId,
        oldValue: 'Status: Menunggu Persetujuan',
        newValue: 'Status: Disetujui',
        severity: 'info',
      }
    );
  };

  const handleRejectLeave = (id: string) => {
    const leave = leaveRequests.find((l) => l.id === id);
    const emp = leave ? employees.find((e) => e.id === leave.employeeId) : null;

    setLeaveRequests((prev) =>
      prev.map((l) => {
        if (l.id === id) {
          const updated: LeaveRequest = {
            ...l,
            status: 'Ditolak',
            approvedBy: adminUser?.name || 'HRD Admin',
          };
          upsertLeaveRequestToSupabase(updated);
          return updated;
        }
        return l;
      })
    );

    logActivity(
      'LEAVE_STATUS_UPDATE',
      'Persetujuan & Klaim',
      `Menolak permohonan ${leave?.type || 'Cuti'} (${leave?.totalDays || 1} hari) untuk ${emp?.fullName || leave?.employeeId || 'Karyawan'}.`,
      {
        targetId: id,
        targetName: emp?.fullName || leave?.employeeId,
        oldValue: 'Status: Menunggu Persetujuan',
        newValue: 'Status: Ditolak',
        severity: 'warning',
      }
    );
  };

  const handleAddLeave = (req: LeaveRequest) => {
    setLeaveRequests((prev) => [req, ...prev]);
    upsertLeaveRequestToSupabase(req);
    const emp = employees.find((e) => e.id === req.employeeId);

    // Jika input cuti manual oleh Admin langsung berstatus Disetujui & berjenis Cuti Tahunan, kurangi sisa cuti & sinkronkan ke Supabase
    if (req.status === 'Disetujui' && req.type === 'Cuti Tahunan') {
      setEmployees((emps) =>
        emps.map((e) => {
          if (e.id === req.employeeId) {
            const nextLeaveDays = Math.max(
              0,
              (Number(e.remainingLeaveDays) || 0) - (Number(req.totalDays) || 0)
            );
            const updatedEmp: Employee = {
              ...e,
              remainingLeaveDays: nextLeaveDays,
              remaining_leave: nextLeaveDays,
              leave_quota: nextLeaveDays,
              leaveQuota: nextLeaveDays,
            };
            saveEmployeeEmploymentMetaLocal(updatedEmp);
            void updateEmployeeInSupabase(updatedEmp);
            void syncEmployeeLiveColumnsToSupabase(updatedEmp);
            return updatedEmp;
          }
          return e;
        })
      );
    }

    logActivity(
      'LEAVE_STATUS_UPDATE',
      'Persetujuan & Klaim',
      `${req.status === 'Disetujui' ? 'Input manual & persetujuan langsung' : 'Pengajuan'} ${req.type} (${req.totalDays} hari) untuk ${emp?.fullName || req.employeeId}.`,
      {
        targetId: req.id,
        targetName: emp?.fullName || req.employeeId,
        newValue: `Periode: ${req.startDate} s/d ${req.endDate}, Status: ${req.status}`,
        severity: 'info',
        notes: req.reason,
      }
    );
  };

  // Handlers for Overtime (Hitungan Per Menit)
  const handleApproveOvertime = (id: string) => {
    const otItem = overtimeRequests.find((o) => o.id === id);
    const emp = otItem ? employees.find((e) => e.id === otItem.employeeId) : null;
    const otMins = otItem ? getOvertimeMinutes(otItem) : 0;

    setOvertimeRequests((prev) =>
      prev.map((ot) => {
        if (ot.id === id) {
          const itemMins = getOvertimeMinutes(ot);
          // Add overtime pay & minutes to employee payroll
          setPayrolls((pays) =>
            pays.map((p) => {
              if (p.employeeId === ot.employeeId) {
                const newOtPay = p.overtimePay + ot.calculatedPay;
                const newOtMins = (p.overtimeMinutes || 0) + itemMins;
                const newGross = p.totalGrossSalary + ot.calculatedPay;
                const newTHP = Math.max(0, newGross - p.totalDeductions);
                const updatedPayroll: PayrollRecord = {
                  ...p,
                  overtimePay: newOtPay,
                  overtimeMinutes: newOtMins,
                  totalGrossSalary: newGross,
                  takeHomePay: newTHP,
                };
                upsertPayrollToSupabase(updatedPayroll);
                return updatedPayroll;
              }
              return p;
            })
          );
          const updatedOt: OvertimeRequest = { ...ot, status: 'Disetujui' };
          upsertOvertimeRequestToSupabase(updatedOt);
          return updatedOt;
        }
        return ot;
      })
    );

    logActivity(
      'OVERTIME_STATUS_UPDATE',
      'Persetujuan & Klaim',
      `Menyetujui klaim lembur ${otMins} menit (Rp ${otItem?.calculatedPay.toLocaleString('id-ID')}) untuk ${emp?.fullName || otItem?.employeeId}.`,
      {
        targetId: id,
        targetName: emp?.fullName || otItem?.employeeId,
        oldValue: 'Status: Menunggu Persetujuan',
        newValue: `Status: Disetujui (${otMins} menit = + Rp ${otItem?.calculatedPay.toLocaleString('id-ID')})`,
        severity: 'info',
      }
    );
  };

  const handleRejectOvertime = (id: string) => {
    const otItem = overtimeRequests.find((o) => o.id === id);
    const emp = otItem ? employees.find((e) => e.id === otItem.employeeId) : null;
    const otMins = otItem ? getOvertimeMinutes(otItem) : 0;

    setOvertimeRequests((prev) =>
      prev.map((ot) => {
        if (ot.id === id) {
          const updatedOt: OvertimeRequest = { ...ot, status: 'Ditolak' };
          upsertOvertimeRequestToSupabase(updatedOt);
          return updatedOt;
        }
        return ot;
      })
    );

    logActivity(
      'OVERTIME_STATUS_UPDATE',
      'Persetujuan & Klaim',
      `Menolak permohonan lembur ${otMins} menit untuk ${emp?.fullName || otItem?.employeeId}.`,
      {
        targetId: id,
        targetName: emp?.fullName || otItem?.employeeId,
        oldValue: 'Status: Menunggu Persetujuan',
        newValue: 'Status: Ditolak',
        severity: 'warning',
      }
    );
  };

  const handleAddOvertime = (req: OvertimeRequest) => {
    if (isSundayDateString(req.date)) {
      const resolvedMode = resolveSundayWorkType(req.sunday_work_type ?? req.sundayWorkType);
      saveSundayWorkTypeLocal(req.employeeId, req.date, resolvedMode, req.id);
    }
    setOvertimeRequests((prev) => [req, ...prev]);
    upsertOvertimeRequestToSupabase(req);
    const emp = employees.find((e) => e.id === req.employeeId);
    const otMins = getOvertimeMinutes(req);
    logActivity(
      'OVERTIME_STATUS_UPDATE',
      'Persetujuan & Klaim',
      `Pengajuan lembur ${otMins} menit oleh ${emp?.fullName || req.employeeId}: "${req.taskDescription}".`,
      {
        targetId: req.id,
        targetName: emp?.fullName || req.employeeId,
        newValue: `Tanggal: ${req.date}, Durasi: ${otMins} Menit, Estimasi: Rp ${req.calculatedPay.toLocaleString('id-ID')}`,
        severity: 'info',
      }
    );
  };

  const handleUpdateOvertimeWorkType = (id: string, sundayWorkType: SundayWorkType) => {
    const otItem = overtimeRequests.find((o) => o.id === id);
    if (!otItem) return;
    const emp = employees.find((e) => e.id === otItem.employeeId);
    const otMins = getOvertimeMinutes(otItem);
    const recalcPay =
      sundayWorkType === 'day_off_replacement'
        ? 0
        : emp
        ? calculateOvertimeBreakdown(
            emp,
            otMins,
            undefined,
            companyConfig.defaultOvertimeMultiplier || 1.5
          ).totalOvertimePay
        : otItem.calculatedPay;

    saveSundayWorkTypeLocal(otItem.employeeId, otItem.date, sundayWorkType, otItem.id);

    const updatedOt: OvertimeRequest = {
      ...otItem,
      sunday_work_type: sundayWorkType,
      sundayWorkType,
      calculatedPay: recalcPay,
    };

    setOvertimeRequests((prev) => prev.map((ot) => (ot.id === id ? updatedOt : ot)));
    upsertOvertimeRequestToSupabase(updatedOt);

    // Sinkronkan juga ke record presensi (attendances) di hari Minggu yang sama jika ada
    setAttendances((prev) => {
      let attChanged = false;
      const next = prev.map((a) => {
        if (a.employeeId === otItem.employeeId && a.date === otItem.date) {
          attChanged = true;
          const syncedAtt: AttendanceRecord = {
            ...a,
            sunday_work_type: sundayWorkType,
            sundayWorkType,
          };
          saveSundayWorkTypeLocal(a.employeeId, a.date, sundayWorkType, a.id);
          upsertAttendanceToSupabase(syncedAtt);
          return syncedAtt;
        }
        return a;
      });
      if (attChanged) {
        safeSetLocalStorage(
          'tgi_attendances_data',
          JSON.stringify(sanitizeAttendancesForStorage(next))
        );
      }
      return attChanged ? next : prev;
    });

    logActivity(
      'OVERTIME_STATUS_UPDATE',
      'Persetujuan & Klaim',
      `Mengubah status kehadiran Hari Minggu (${otItem.date}) untuk ${emp?.fullName || otItem.employeeId} menjadi "${
        sundayWorkType === 'day_off_replacement'
          ? 'Tukar Hari Libur (Day-Off Replacement)'
          : 'Lembur Murni (Overtime)'
      }".`,
      {
        targetId: id,
        targetName: `${emp?.fullName || otItem.employeeId} (${otItem.date})`,
        newValue:
          sundayWorkType === 'day_off_replacement'
            ? 'Tukar Hari Libur (Pulihkan 1 Hari Alpha/Izin & Amankan Tunjangan Kerajinan)'
            : `Lembur Murni (Upah Lembur: Rp ${recalcPay.toLocaleString('id-ID')})`,
        severity: 'info',
      }
    );
  };

  // Handlers for Reimbursement
  const handleAddReimbursement = (claim: ReimbursementClaim) => {
    setReimbursements((prev) => [claim, ...prev]);
    upsertReimbursementToSupabase(claim);

    logActivity(
      'REIMBURSEMENT_STATUS_UPDATE',
      'Persetujuan & Klaim',
      `Mendaftarkan pengajuan reimbursement ${claim.claimNumber} (${claim.category}) senilai Rp ${claim.amount.toLocaleString('id-ID')}.`,
      {
        targetId: claim.id,
        targetName: claim.claimNumber,
        newValue: `Nominal: Rp ${claim.amount.toLocaleString('id-ID')}, Status: ${claim.status}`,
        severity: 'info',
      }
    );
  };

  const handleUpdateReimbursement = (claim: ReimbursementClaim) => {
    const oldClaim = reimbursements.find((c) => c.id === claim.id);
    setReimbursements((prev) => prev.map((c) => (c.id === claim.id ? claim : c)));
    upsertReimbursementToSupabase(claim);

    logActivity(
      'REIMBURSEMENT_STATUS_UPDATE',
      'Persetujuan & Klaim',
      `Memperbarui status klaim reimbursement ${claim.claimNumber}: ${oldClaim?.status || '-'} → ${claim.status}.`,
      {
        targetId: claim.id,
        targetName: claim.claimNumber,
        oldValue: `Status: ${oldClaim?.status || '-'}`,
        newValue: `Status: ${claim.status} (${claim.paymentMethod || 'Metode Pembayaran'})`,
        severity: claim.status === 'Disetujui' || claim.status === 'Dibayarkan' ? 'success' : 'warning',
      }
    );
  };

  const handleDeleteReimbursement = (id: string) => {
    const claim = reimbursements.find((c) => c.id === id);
    setReimbursements((prev) => prev.filter((c) => c.id !== id));
    deleteReimbursementFromSupabase(id);

    logActivity(
      'REIMBURSEMENT_STATUS_UPDATE',
      'Persetujuan & Klaim',
      `Menghapus klaim reimbursement ${claim?.claimNumber || id} dari daftar aktif.`,
      {
        targetId: id,
        targetName: claim?.claimNumber || id,
        severity: 'danger',
      }
    );
  };

  // ============================================================================
  // HANDLERS FOR KASBON & CICILAN POTONGAN GAJI (CONNECTED ADMIN <-> EMPLOYEE)
  // ============================================================================
  const generateInstallmentSchedule = (
    amount: number,
    tenorMonths: number,
    startPeriod: string
  ): CashAdvanceInstallment[] => {
    const months = [
      'Januari',
      'Februari',
      'Maret',
      'April',
      'Mei',
      'Juni',
      'Juli',
      'Agustus',
      'September',
      'Oktober',
      'November',
      'Desember',
    ];
    const parts = startPeriod.split(' ');
    let monthIdx = months.indexOf(parts[0]);
    if (monthIdx === -1) monthIdx = 9; // Oktober default
    let year = parseInt(parts[1], 10) || 2026;

    const baseInst = Math.floor(amount / tenorMonths);
    const remainder = amount - baseInst * tenorMonths;

    const list: CashAdvanceInstallment[] = [];
    for (let i = 0; i < tenorMonths; i++) {
      const m = (monthIdx + i) % 12;
      const y = year + Math.floor((monthIdx + i) / 12);
      list.push({
        installmentNumber: i + 1,
        totalInstallments: tenorMonths,
        period: `${months[m]} ${y}`,
        amount: i === tenorMonths - 1 ? baseInst + remainder : baseInst,
        status: 'scheduled',
      });
    }
    return list;
  };

  const handleCreateCashAdvance = (
    advanceData: Omit<
      CashAdvance,
      'id' | 'createdAt' | 'status' | 'totalPaid' | 'remainingBalance' | 'installments'
    >
  ) => {
    const newId = makeCollisionProofId('ca');
    const installments = generateInstallmentSchedule(
      advanceData.amount,
      advanceData.tenorMonths,
      companyConfig.currentPayrollPeriod
    );

    const newAdvance: CashAdvance = {
      ...advanceData,
      id: newId,
      createdAt: new Date().toISOString(),
      status: 'pending',
      totalPaid: 0,
      remainingBalance: advanceData.amount,
      installments,
    };

    setCashAdvances((prev) => [newAdvance, ...prev]);
    void upsertCashAdvanceToSupabase(newAdvance);

    sendNotification({
      recipientType: 'admin',
      recipientName: 'HRD & Finance Tas Grosir Import',
      title: `Pengajuan Kasbon Baru: ${advanceData.employeeName}`,
      message: `${advanceData.employeeName} (${advanceData.employeeNik}) mengajukan pinjaman kasbon sebesar Rp ${advanceData.amount.toLocaleString('id-ID')} (Tenor ${advanceData.tenorMonths} bulan). Alasan: "${advanceData.reason}".`,
      category: 'CASH_ADVANCE',
      priority: 'high',
      actionUrl: 'cash_advance',
      actionLabel: 'Review Kasbon',
      metadata: {
        cashAdvanceId: newId,
        cashAdvanceAmount: advanceData.amount,
      },
    });

    logActivity(
      'CASH_ADVANCE_CREATE',
      'Kasbon & Keuangan',
      `Pengajuan kasbon baru #${newId.toUpperCase()} atas nama ${advanceData.employeeName} (${advanceData.employeeNik}) sebesar Rp ${advanceData.amount.toLocaleString('id-ID')} (${advanceData.tenorMonths}x cicilan).`,
      {
        targetId: newId,
        targetName: `${advanceData.employeeName} (${advanceData.employeeNik})`,
        newValue: `Nominal: Rp ${advanceData.amount.toLocaleString('id-ID')}, Tenor: ${advanceData.tenorMonths} Bulan`,
        severity: 'info',
        notes: advanceData.reason,
      }
    );
  };

  const handleApproveCashAdvance = (id: string) => {
    const target = cashAdvances.find((c) => c.id === id);
    if (!target) return;

    const approverName = adminUser?.name || 'Administrator Utama (TGI)';
    const updatedCa: CashAdvance = {
      ...target,
      status: 'approved',
      approvedAt: new Date().toISOString(),
      approvedBy: approverName,
    };
    setCashAdvances((prev) => prev.map((c) => (c.id === id ? updatedCa : c)));
    void upsertCashAdvanceToSupabase(updatedCa);

    sendNotification({
      recipientType: 'employee',
      recipientEmployeeId: target.employeeId,
      recipientName: target.employeeName,
      title: 'Pengajuan Kasbon Anda Telah Disetujui HRD',
      message: `Permohonan kasbon #${id.toUpperCase()} sebesar Rp ${target.amount.toLocaleString('id-ID')} telah disetujui oleh ${approverName} dan diteruskan ke bagian Finance untuk pencairan dana.`,
      category: 'CASH_ADVANCE',
      priority: 'high',
      actionUrl: 'cash_advance',
      actionLabel: 'Cek Status Kasbon',
    });

    logActivity(
      'CASH_ADVANCE_APPROVE',
      'Kasbon & Keuangan',
      `Menyetujui pengajuan kasbon #${id.toUpperCase()} milik ${target.employeeName} sebesar Rp ${target.amount.toLocaleString('id-ID')}.`,
      {
        targetId: id,
        targetName: target.employeeName,
        oldValue: 'Status: pending',
        newValue: `Status: approved (Oleh ${approverName})`,
        severity: 'info',
      }
    );
  };

  const handleRejectCashAdvance = (id: string, reason: string) => {
    const target = cashAdvances.find((c) => c.id === id);
    if (!target) return;

    const rejecterName = adminUser?.name || 'Administrator Utama (TGI)';
    const updatedCa: CashAdvance = {
      ...target,
      status: 'rejected',
      rejectedAt: new Date().toISOString(),
      rejectedBy: rejecterName,
      rejectionReason: reason,
    };
    setCashAdvances((prev) => prev.map((c) => (c.id === id ? updatedCa : c)));
    void upsertCashAdvanceToSupabase(updatedCa);

    sendNotification({
      recipientType: 'employee',
      recipientEmployeeId: target.employeeId,
      recipientName: target.employeeName,
      title: 'Pengajuan Kasbon Tidak Disetujui',
      message: `Mohon maaf, pengajuan kasbon #${id.toUpperCase()} sebesar Rp ${target.amount.toLocaleString('id-ID')} belum dapat disetujui. Alasan: "${reason}".`,
      category: 'CASH_ADVANCE',
      priority: 'normal',
      actionUrl: 'cash_advance',
      actionLabel: 'Lihat Detail',
    });

    logActivity(
      'CASH_ADVANCE_REJECT',
      'Kasbon & Keuangan',
      `Menolak pengajuan kasbon #${id.toUpperCase()} milik ${target.employeeName}: "${reason}".`,
      {
        targetId: id,
        targetName: target.employeeName,
        oldValue: `Status: ${target.status}`,
        newValue: `Status: rejected (${reason})`,
        severity: 'warning',
      }
    );
  };

  const handleDisburseCashAdvance = (
    id: string,
    details: {
      method: 'Bank Transfer' | 'Tunai / Petty Cash';
      reference: string;
      notes?: string;
    }
  ) => {
    const target = cashAdvances.find((c) => c.id === id);
    if (!target) return;

    const disburserName = adminUser?.name || 'Finance & Payroll TGI';
    const updatedCa: CashAdvance = {
      ...target,
      status: 'disbursed',
      disbursedAt: new Date().toISOString(),
      disbursedBy: disburserName,
      disbursementMethod: details.method,
      disbursementReference: details.reference,
    };
    setCashAdvances((prev) => prev.map((c) => (c.id === id ? updatedCa : c)));
    void upsertCashAdvanceToSupabase(updatedCa);

    sendNotification({
      recipientType: 'employee',
      recipientEmployeeId: target.employeeId,
      recipientName: target.employeeName,
      title: 'Dana Kasbon Telah Dicairkan!',
      message: `Dana kasbon #${id.toUpperCase()} sebesar Rp ${target.amount.toLocaleString('id-ID')} telah dicairkan melalui ${details.method} (Ref: ${details.reference}). Jadwal cicilan potong gaji kini aktif.`,
      category: 'CASH_ADVANCE',
      priority: 'high',
      actionUrl: 'cash_advance',
      actionLabel: 'Cek Jadwal Cicilan',
    });

    logActivity(
      'CASH_ADVANCE_DISBURSE',
      'Kasbon & Keuangan',
      `Mencairkan dana kasbon #${id.toUpperCase()} kepada ${target.employeeName} sebesar Rp ${target.amount.toLocaleString('id-ID')} via ${details.method} (Ref: ${details.reference}).`,
      {
        targetId: id,
        targetName: target.employeeName,
        oldValue: 'Status: approved',
        newValue: `Status: disbursed (${details.method} - ${details.reference})`,
        severity: 'warning',
      }
    );
  };

  const handleApplyCashAdvanceDeductionToPayroll = (
    advanceId: string,
    installmentNumber: number
  ) => {
    const target = cashAdvances.find((c) => c.id === advanceId);
    if (!target) return;
    const targetInst = target.installments.find(
      (i) => i.installmentNumber === installmentNumber
    );
    if (!targetInst || targetInst.status === 'deducted') return;

    const newTotalPaid = target.totalPaid + targetInst.amount;
    const newRemaining = Math.max(0, target.amount - newTotalPaid);
    const isNowFullyPaid = newRemaining === 0;

    const updatedCa: CashAdvance = {
      ...target,
      totalPaid: newTotalPaid,
      remainingBalance: newRemaining,
      status: isNowFullyPaid ? 'paid' : 'disbursed',
      installments: target.installments.map((inst) =>
        inst.installmentNumber === installmentNumber
          ? {
              ...inst,
              status: 'deducted',
              deductedAt: new Date().toISOString(),
            }
          : inst
      ),
    };

    setCashAdvances((prev) => prev.map((c) => (c.id === advanceId ? updatedCa : c)));
    void upsertCashAdvanceToSupabase(updatedCa);

    // Sync deduction directly into the employee's PayrollRecord
    setPayrolls((prev) =>
      prev.map((p) => {
        if (p.employeeId === target.employeeId) {
          const nextCaDeduct = (p.cashAdvanceDeduction || 0) + targetInst.amount;
          const nextTotalDeduct = p.totalDeductions + targetInst.amount;
          const nextThp = Math.max(0, p.totalGrossSalary - nextTotalDeduct);
          const updatedPayroll: PayrollRecord = {
            ...p,
            cashAdvanceDeduction: nextCaDeduct,
            cashAdvanceNotes: `Cicilan ke-${installmentNumber}/${target.tenorMonths} (Sisa Rp ${newRemaining.toLocaleString('id-ID')})`,
            totalDeductions: nextTotalDeduct,
            takeHomePay: nextThp,
          };
          upsertPayrollToSupabase(updatedPayroll);
          return updatedPayroll;
        }
        return p;
      })
    );

    sendNotification({
      recipientType: 'employee',
      recipientEmployeeId: target.employeeId,
      recipientName: target.employeeName,
      title: `Cicilan Kasbon Ke-${installmentNumber} Terpotong di Slip Gaji`,
      message: `Angsuran kasbon ke-${installmentNumber} dari ${target.tenorMonths} sebesar Rp ${targetInst.amount.toLocaleString('id-ID')} telah dipotong pada slip gaji periode ${targetInst.period}. Sisa pokok kasbon Anda: Rp ${newRemaining.toLocaleString('id-ID')}.`,
      category: 'CASH_ADVANCE',
      priority: 'normal',
      actionUrl: 'payroll',
      actionLabel: 'Lihat Slip Gaji',
    });

    logActivity(
      'CASH_ADVANCE_DEDUCT',
      'Kasbon & Keuangan',
      `Memotong cicilan kasbon ke-${installmentNumber}/${target.tenorMonths} sebesar Rp ${targetInst.amount.toLocaleString('id-ID')} dari slip gaji ${target.employeeName}. Sisa kasbon: Rp ${newRemaining.toLocaleString('id-ID')}.`,
      {
        targetId: advanceId,
        targetName: target.employeeName,
        newValue: `Terpotong: Rp ${targetInst.amount.toLocaleString('id-ID')}, Sisa: Rp ${newRemaining.toLocaleString('id-ID')}`,
        severity: 'info',
      }
    );
  };

  const handleImportReimbursements = (claims: ReimbursementClaim[]) => {
    setReimbursements((prev) => [...claims, ...prev]);
    claims.forEach((claim) => upsertReimbursementToSupabase(claim));
  };

  // Handlers for Asset Management
  const handleAddAsset = (asset: CompanyAsset) => {
    setAssets((prev) => [asset, ...prev]);

    const newLog: AssetHistoryLog = {
      id: makeCollisionProofId('ast-log'),
      assetId: asset.id,
      assetCode: asset.assetCode,
      assetName: asset.name,
      action: 'Pengadaan Baru',
      date: asset.purchaseDate,
      condition: asset.condition,
      notes: `Pengadaan inventaris baru senilai Rp ${asset.purchaseCost.toLocaleString('id-ID')}. Lokasi: ${asset.location || 'Kantor Pusat'}.`,
      adminName: adminUser?.name || 'Administrator Utama (TGI)',
    };
    setAssetLogs((prev) => ensureUniqueRecordIds([newLog, ...prev], 'ast-log'));

    logActivity(
      'ASSET_CREATE',
      'Inventaris & Aset',
      `Menambahkan inventaris baru: ${asset.name} (${asset.assetCode}) senilai Rp ${asset.purchaseCost.toLocaleString('id-ID')}.`,
      {
        targetId: asset.id,
        targetName: `${asset.name} (${asset.assetCode})`,
        newValue: `Kategori: ${asset.category}, Kondisi: ${asset.condition}, Status: ${asset.status}`,
        severity: 'info',
        notes: `Pengadaan barang inventaris operasional kantor dan gudang.`,
      }
    );
  };

  const handleUpdateAsset = (asset: CompanyAsset) => {
    const oldAsset = assets.find((a) => a.id === asset.id);
    setAssets((prev) => prev.map((a) => (a.id === asset.id ? asset : a)));

    logActivity(
      'ASSET_UPDATE',
      'Inventaris & Aset',
      `Memperbarui data inventaris aset ${asset.name} (${asset.assetCode}).`,
      {
        targetId: asset.id,
        targetName: `${asset.name} (${asset.assetCode})`,
        oldValue: oldAsset ? `Kondisi: ${oldAsset.condition}, Status: ${oldAsset.status}` : undefined,
        newValue: `Kondisi: ${asset.condition}, Status: ${asset.status}, Lokasi: ${asset.location || '-'}`,
        severity: 'info',
      }
    );
  };

  const handleDeleteAsset = (assetId: string) => {
    const asset = assets.find((a) => a.id === assetId);
    setAssets((prev) => prev.filter((a) => a.id !== assetId));

    if (asset) {
      const newLog: AssetHistoryLog = {
        id: makeCollisionProofId('ast-log'),
        assetId: asset.id,
        assetCode: asset.assetCode,
        assetName: asset.name,
        action: 'Penghapusan Aset',
        date: getJakartaDateString(),
        condition: asset.condition,
        notes: `Aset dihapuskan dari inventaris aktif oleh admin.`,
        adminName: adminUser?.name || 'Administrator Utama (TGI)',
      };
      setAssetLogs((prev) => ensureUniqueRecordIds([newLog, ...prev], 'ast-log'));
    }

    logActivity(
      'ASSET_DELETE',
      'Inventaris & Aset',
      `Menghapus data inventaris aset: ${asset?.name || assetId} (${asset?.assetCode || assetId}).`,
      {
        targetId: assetId,
        targetName: asset ? `${asset.name} (${asset.assetCode})` : assetId,
        oldValue: asset ? `Nilai: Rp ${asset.purchaseCost.toLocaleString('id-ID')}, Status: ${asset.status}` : undefined,
        newValue: 'Dihapuskan dari basis data inventaris',
        severity: 'danger',
        notes: 'Pencatatan audit keamanan dan aset perusahaan.',
      }
    );
  };

  const handleAssignAsset = (
    assetId: string,
    employee: Employee,
    date: string,
    notes: string,
    condition: AssetCondition
  ) => {
    const targetAsset = assets.find((a) => a.id === assetId);
    if (!targetAsset) return;

    const updatedAsset: CompanyAsset = {
      ...targetAsset,
      status: 'Dipinjamkan',
      condition,
      assignedToEmployeeId: employee.id,
      assignedToEmployeeName: employee.fullName,
      assignedToEmployeeNik: employee.nik,
      assignedDate: date,
      handoverConditionNotes: notes,
    };

    setAssets((prev) => prev.map((a) => (a.id === assetId ? updatedAsset : a)));

    const newLog: AssetHistoryLog = {
      id: makeCollisionProofId('ast-log'),
      assetId,
      assetCode: targetAsset.assetCode,
      assetName: targetAsset.name,
      action: 'Penyerahan / Pinjam',
      employeeId: employee.id,
      employeeNik: employee.nik,
      employeeName: employee.fullName,
      employeeDepartment: employee.department,
      date,
      condition,
      notes,
      adminName: adminUser?.name || 'Administrator Utama (TGI)',
    };
    setAssetLogs((prev) => ensureUniqueRecordIds([newLog, ...prev], 'ast-log'));

    logActivity(
      'ASSET_ASSIGN',
      'Inventaris & Aset',
      `Menyerahkan inventaris ${targetAsset.name} (${targetAsset.assetCode}) kepada staf ${employee.fullName} (${employee.nik}).`,
      {
        targetId: assetId,
        targetName: `${targetAsset.name} → ${employee.fullName}`,
        oldValue: `Status: ${targetAsset.status}, Pemegang: ${targetAsset.assignedToEmployeeName || 'Belum ada'}`,
        newValue: `Status: Dipinjamkan, Pemegang: ${employee.fullName} (${employee.nik}), Tgl: ${date}`,
        severity: 'info',
        notes: `Catatan kondisi serah terima: "${notes}"`,
      }
    );
  };

  const handleReturnAsset = (
    assetId: string,
    date: string,
    condition: AssetCondition,
    notes: string
  ) => {
    const targetAsset = assets.find((a) => a.id === assetId);
    if (!targetAsset) return;

    const prevHolder = targetAsset.assignedToEmployeeName;
    const prevNik = targetAsset.assignedToEmployeeNik;
    const prevEmpId = targetAsset.assignedToEmployeeId;

    const nextStatus =
      condition === 'Rusak' || condition === 'Perlu Perbaikan'
        ? 'Dalam Perbaikan'
        : 'Tersedia';

    const updatedAsset: CompanyAsset = {
      ...targetAsset,
      status: nextStatus,
      condition,
      assignedToEmployeeId: null,
      assignedToEmployeeName: null,
      assignedToEmployeeNik: null,
      assignedDate: null,
      handoverConditionNotes: null,
    };

    setAssets((prev) => prev.map((a) => (a.id === assetId ? updatedAsset : a)));

    const newLog: AssetHistoryLog = {
      id: makeCollisionProofId('ast-log'),
      assetId,
      assetCode: targetAsset.assetCode,
      assetName: targetAsset.name,
      action: condition === 'Rusak' ? 'Penggantian / Rusak' : 'Pengembalian',
      employeeId: prevEmpId || undefined,
      employeeNik: prevNik || undefined,
      employeeName: prevHolder || undefined,
      date,
      condition,
      notes,
      adminName: adminUser?.name || 'Administrator Utama (TGI)',
    };
    setAssetLogs((prev) => [newLog, ...prev]);

    logActivity(
      'ASSET_RETURN',
      'Inventaris & Aset',
      `Pengembalian inventaris ${targetAsset.name} (${targetAsset.assetCode}) dari ${prevHolder || 'karyawan'}. Kondisi: ${condition}.`,
      {
        targetId: assetId,
        targetName: targetAsset.name,
        oldValue: `Dipinjamkan ke ${prevHolder || 'Karyawan'} (${prevNik || '-'})`,
        newValue: `Status: ${nextStatus}, Kondisi: ${condition}`,
        severity: condition === 'Rusak' ? 'warning' : 'info',
        notes: `Catatan pengembalian: "${notes}"`,
      }
    );
  };

  // Handlers for Performance Review & Appraisal
  const handleAddReview = (review: PerformanceReview, applyToPayrollImmediately?: boolean) => {
    let finalReview = { ...review };
    if (applyToPayrollImmediately && review.recommendedBonus > 0) {
      handleApplyBonusToPayroll(review);
      finalReview.isBonusAppliedToPayroll = true;
      finalReview.payrollPeriodApplied = review.period || companyConfig.currentPayrollPeriod;
    }
    setReviews((prev) => [finalReview, ...prev]);

    logActivity(
      'PERFORMANCE_REVIEW_CREATE',
      'Penilaian & KPI',
      `Menambahkan lembar penilaian kinerja (${review.period}) staf ${review.employeeName} dengan skor akhir ${review.finalScore} (Grade ${review.grade}). Rekomendasi bonus: Rp ${review.recommendedBonus.toLocaleString('id-ID')}.`,
      {
        targetId: review.id,
        targetName: `${review.employeeName} (Skor: ${review.finalScore})`,
        newValue: `KPI: ${review.kpiScore}, Disiplin: ${review.disciplineScore}, Tim: ${review.teamworkScore}, Inisiatif: ${review.initiativeScore}. Rekomendasi Bonus: Rp ${review.recommendedBonus.toLocaleString('id-ID')}`,
        severity: 'info',
        notes: review.generalFeedback,
      }
    );

    // Kirim notifikasi otomatis ke portal mandiri karyawan
    sendNotification({
      recipientType: 'employee',
      recipientEmployeeId: review.employeeId,
      recipientName: review.employeeName,
      title: `Rapor Kinerja & KPI Periode ${review.period} Diterbitkan`,
      message: `Lembar evaluasi kinerja Anda periode ${review.period} telah diterbitkan dengan Skor Akhir ${review.finalScore} (Grade ${review.grade}). Anda berhak atas rekomendasi bonus ${
        review.recommendedBonus > 0 ? `Rp ${review.recommendedBonus.toLocaleString('id-ID')}` : 'insentif'
      }.`,
      category: 'PERFORMANCE_REVIEW',
      priority: 'normal',
      actionUrl: 'rapor_kinerja',
      actionLabel: 'Buka Rapor Kinerja',
      relatedReviewId: review.id,
      metadata: {
        period: review.period,
        grade: review.grade,
        finalScore: review.finalScore,
        bonusAmount: review.recommendedBonus,
      },
    });
  };

  const handleUpdateReview = (review: PerformanceReview, applyToPayrollImmediately?: boolean) => {
    let finalReview = { ...review };
    if (applyToPayrollImmediately && review.recommendedBonus > 0) {
      handleApplyBonusToPayroll(review);
      finalReview.isBonusAppliedToPayroll = true;
      finalReview.payrollPeriodApplied = review.period || companyConfig.currentPayrollPeriod;
    }
    setReviews((prev) => prev.map((r) => (r.id === review.id ? finalReview : r)));

    logActivity(
      'PERFORMANCE_REVIEW_UPDATE',
      'Penilaian & KPI',
      `Memperbarui penilaian kinerja (${review.period}) staf ${review.employeeName}. Skor akhir baru: ${review.finalScore} (Grade ${review.grade}).`,
      {
        targetId: review.id,
        targetName: `${review.employeeName} (${review.period})`,
        newValue: `Skor: ${review.finalScore}, Grade: ${review.grade}, Rekomendasi Bonus: Rp ${review.recommendedBonus.toLocaleString('id-ID')}`,
        severity: 'info',
        notes: review.generalFeedback,
      }
    );
  };

  const handleDeleteReview = (reviewId: string) => {
    const rev = reviews.find((r) => r.id === reviewId);
    setReviews((prev) => prev.filter((r) => r.id !== reviewId));

    if (rev) {
      logActivity(
        'PERFORMANCE_REVIEW_DELETE',
        'Penilaian & KPI',
        `Menghapus rekaman evaluasi kinerja (${rev.period}) untuk staf ${rev.employeeName}.`,
        {
          targetId: reviewId,
          targetName: `${rev.employeeName} (${rev.period})`,
          severity: 'warning',
        }
      );
    }
  };

  const handleApplyBonusToPayroll = (review: PerformanceReview) => {
    const bonusAmount = review.recommendedBonus || 0;
    setPayrolls((prev) =>
      prev.map((rec) => {
        if (
          rec.employeeId === review.employeeId &&
          (rec.period === review.period || rec.period === companyConfig.currentPayrollPeriod)
        ) {
          const newGross =
            rec.baseSalary +
            rec.allowancePosition +
            rec.allowanceTransport +
            rec.allowanceMeal +
            rec.allowanceCommunication +
            rec.overtimePay +
            bonusAmount;
          const newTHP = Math.max(0, newGross - rec.totalDeductions);
          return {
            ...rec,
            bonus: bonusAmount,
            totalGrossSalary: newGross,
            takeHomePay: newTHP,
          };
        }
        return rec;
      })
    );

    setReviews((prev) =>
      prev.map((r) =>
        r.id === review.id
          ? {
              ...r,
              isBonusAppliedToPayroll: true,
              payrollPeriodApplied: review.period || companyConfig.currentPayrollPeriod,
            }
          : r
      )
    );

    logActivity(
      'PERFORMANCE_BONUS_APPLY',
      'Penilaian & KPI',
      `Menerapkan bonus kinerja Rp ${bonusAmount.toLocaleString('id-ID')} ke slip gaji ${review.employeeName} periode ${review.period || companyConfig.currentPayrollPeriod}.`,
      {
        targetId: review.id,
        targetName: review.employeeName,
        newValue: `Bonus Masuk Payroll: Rp ${bonusAmount.toLocaleString('id-ID')}`,
        severity: 'success',
      }
    );

    // Kirim notifikasi otomatis ke portal mandiri karyawan
    sendNotification({
      recipientType: 'employee',
      recipientEmployeeId: review.employeeId,
      recipientName: review.employeeName,
      title: 'Bonus Kinerja Berhasil Masuk ke Slip Gaji',
      message: `Bonus kinerja hasil penilaian KPI periode ${review.period || companyConfig.currentPayrollPeriod} sebesar Rp ${bonusAmount.toLocaleString('id-ID')} telah berhasil disinkronkan ke rincian slip gaji & menambah Take Home Pay (THP) Anda.`,
      category: 'PAYROLL_BONUS',
      priority: 'high',
      actionUrl: 'payroll',
      actionLabel: 'Cek Rincian Slip Gaji',
      metadata: {
        period: review.period || companyConfig.currentPayrollPeriod,
        bonusAmount,
      },
    });
  };

  const handleBatchApplyBonusesToPayroll = (reviewsToApply: PerformanceReview[]) => {
    let appliedCount = 0;
    let totalBonus = 0;

    setPayrolls((prev) => {
      return prev.map((rec) => {
        const matchingReview = reviewsToApply.find(
          (r) =>
            r.employeeId === rec.employeeId &&
            (r.period === rec.period || r.period === companyConfig.currentPayrollPeriod)
        );

        if (matchingReview && matchingReview.recommendedBonus > 0) {
          appliedCount++;
          totalBonus += matchingReview.recommendedBonus;
          const newGross =
            rec.baseSalary +
            rec.allowancePosition +
            rec.allowanceTransport +
            rec.allowanceMeal +
            rec.allowanceCommunication +
            rec.overtimePay +
            matchingReview.recommendedBonus;
          const newTHP = Math.max(0, newGross - rec.totalDeductions);
          return {
            ...rec,
            bonus: matchingReview.recommendedBonus,
            totalGrossSalary: newGross,
            takeHomePay: newTHP,
          };
        }
        return rec;
      });
    });

    const appliedIds = new Set(reviewsToApply.map((r) => r.id));
    setReviews((prev) =>
      prev.map((r) =>
        appliedIds.has(r.id)
          ? {
              ...r,
              isBonusAppliedToPayroll: true,
              payrollPeriodApplied: r.period || companyConfig.currentPayrollPeriod,
            }
          : r
      )
    );

    logActivity(
      'PERFORMANCE_BONUS_APPLY',
      'Penilaian & KPI',
      `Sinkronisasi massal ${appliedCount} bonus kinerja (Total: Rp ${totalBonus.toLocaleString('id-ID')}) ke payroll periode ${companyConfig.currentPayrollPeriod}.`,
      {
        targetName: `${appliedCount} Karyawan`,
        newValue: `Total Bonus: Rp ${totalBonus.toLocaleString('id-ID')}`,
        severity: 'success',
      }
    );

    // Kirim notifikasi otomatis ke setiap karyawan yang mendapatkan bonus
    reviewsToApply.forEach((r) => {
      if (r.recommendedBonus > 0) {
        sendNotification({
          recipientType: 'employee',
          recipientEmployeeId: r.employeeId,
          recipientName: r.employeeName,
          title: 'Bonus Kinerja Berhasil Masuk ke Slip Gaji',
          message: `Bonus kinerja hasil penilaian KPI periode ${r.period || companyConfig.currentPayrollPeriod} sebesar Rp ${r.recommendedBonus.toLocaleString('id-ID')} telah berhasil disinkronkan ke slip gaji Anda.`,
          category: 'PAYROLL_BONUS',
          priority: 'high',
          actionUrl: 'payroll',
          actionLabel: 'Cek Rincian Slip Gaji',
          metadata: {
            period: r.period || companyConfig.currentPayrollPeriod,
            bonusAmount: r.recommendedBonus,
          },
        });
      }
    });
  };

  // Helper to open payslip modal
  const handleOpenPayslip = (payroll: PayrollRecord) => {
    setSelectedPayslip(payroll);
  };

  const liveComputedPayslip = selectedPayslip
    ? (() => {
        if (selectedPayslip.isLocked) {
          return (
            allPeriodsPayrolls.find(
              (p) =>
                p.employeeId === selectedPayslip.employeeId &&
                normalizePeriodToYearMonth(p.period) ===
                  normalizePeriodToYearMonth(selectedPayslip.period)
            ) || selectedPayslip
          );
        }
        const matchedInAll = allPeriodsPayrolls.find(
          (p) =>
            p.employeeId === selectedPayslip.employeeId &&
            normalizePeriodToYearMonth(p.period) ===
              normalizePeriodToYearMonth(selectedPayslip.period)
        );
        if (matchedInAll) return matchedInAll;
        const matchedInCurrent = syncedPayrolls.find(
          (p) =>
            p.employeeId === selectedPayslip.employeeId &&
            normalizePeriodToYearMonth(p.period) ===
              normalizePeriodToYearMonth(selectedPayslip.period)
        );
        return matchedInCurrent || selectedPayslip;
      })()
    : null;

  const selectedEmployeeForPayslip = selectedPayslip
    ? employees.find((e) => e.id === selectedPayslip.employeeId) || null
    : null;

  // Helper to switch admin role for live simulation/testing
  const handleSwitchAdminUserRole = (roleName: string) => {
    if (!adminUser) return;
    const updatedUser: GoogleAdminUser = {
      ...adminUser,
      role: roleName as any,
    };
    setAdminUser(updatedUser);
    try {
      localStorage.setItem('tgi_admin_google_user', JSON.stringify(updatedUser));
    } catch (e) {
      console.error('Storage error', e);
    }
    logActivity(
      'LOGIN_ACTIVITY',
      'Autentikasi',
      `Beralih simulasi peran pengguna ke "${roleName}". Sistem memperbarui visibilitas menu sidebar sesuai izin peran.`,
      {
        targetId: adminUser.id,
        targetName: adminUser.name,
        newValue: `Peran Baru: ${roleName}`,
        severity: 'info',
      }
    );
  };

  // Compute current user role and allowed modules from companyConfig.rolePermissions
  const currentRole = (adminUser?.role === 'admin' ? 'Super Admin' : (adminUser?.role || 'Super Admin')) as GoogleAdminRole;

  // Keep allowed admin email registry & current adminUser role synced with companyConfig.allowedGoogleAdmins
  useEffect(() => {
    const admins = companyConfig.allowedGoogleAdmins || [];
    if (admins.length > 0) {
      const activeEmails = admins
        .filter((a) => a?.email && a.status === 'active')
        .map((a) => a.email);
      registerAllowedAdminEmails(
        activeEmails,
        admins.map((a) => ({
          email: a.email,
          role: a.role,
          status: a.status,
        }))
      );
    }
  }, [companyConfig.allowedGoogleAdmins]);

  const getRolePermissionConfig = (role: string): RolePermissionConfig | undefined => {
    if (!companyConfig.rolePermissions) return undefined;
    // 1. Direct exact key match
    if (companyConfig.rolePermissions[role]) {
      return companyConfig.rolePermissions[role];
    }
    const rLower = role.trim().toLowerCase();
    // 2. Case-insensitive exact key match (critical for custom roles like "Lead HR", "Staff Payroll", "Admin Absensi")
    for (const [key, perm] of Object.entries(companyConfig.rolePermissions)) {
      if (key.trim().toLowerCase() === rLower) {
        return perm;
      }
    }
    // 3. Check granularRoles if custom role was defined there
    if (Array.isArray(companyConfig.granularRoles)) {
      const matchedGranular = companyConfig.granularRoles.find(
        (gr) => gr.roleName.trim().toLowerCase() === rLower
      );
      if (matchedGranular) {
        const mp = matchedGranular.modulePermissions;
        const granAllowed: DashboardModule[] = ['overview'];
        if (mp?.employees?.view) granAllowed.push('employees', 'assets');
        if (mp?.payroll?.view) {
          granAllowed.push(
            'payroll',
            'part_time_payroll',
            'thr_management',
            'payroll_adjustments',
            'payroll_deductions',
            'bonus_management',
            'tax_bpjs'
          );
        }
        if (mp?.leave_overtime?.view) {
          granAllowed.push('attendance', 'work_shifts', 'leave', 'overtime');
        }
        if (mp?.cash_advance?.view) {
          granAllowed.push('reimbursement', 'cash_advance');
        }
        if (mp?.kpi_performance?.view) {
          granAllowed.push('performance_review', 'kpi_performance', 'reports');
        }
        if (mp?.audit_trail?.view) {
          granAllowed.push('audit_logs');
        }
        if (mp?.system_settings?.view) {
          granAllowed.push('roles_management', 'settings');
        }
        return {
          role: matchedGranular.roleName,
          isCustom: true,
          isAllowedToLogin: true,
          description: matchedGranular.description,
          allowedModules: Array.from(new Set(granAllowed)),
          canApproveLeave: Boolean(mp?.leave_overtime?.approve),
          canApproveOvertime: Boolean(mp?.leave_overtime?.approve),
          canApproveReimbursement: Boolean(mp?.cash_advance?.approve),
          canEditEmployees: Boolean(mp?.employees?.edit),
          canRunPayroll: Boolean(mp?.payroll?.edit),
          canEditCompanySettings: Boolean(mp?.system_settings?.edit),
        };
      }
    }
    // 4. Legacy alias fallback only when role is not a registered key
    for (const [key, perm] of Object.entries(companyConfig.rolePermissions)) {
      const kLower = key.toLowerCase();
      if (rLower === 'hr manager' && kLower.includes('hr')) return perm;
      if (rLower === 'finance / payroll admin' && kLower.includes('finan')) return perm;
      if (rLower === 'division lead / supervisor' && kLower.includes('operat')) return perm;
      if ((rLower.includes('view') || rLower.includes('audit')) && (kLower.includes('view') || kLower.includes('audit'))) {
        return perm;
      }
    }
    return undefined;
  };

  const rolePerm = getRolePermissionConfig(currentRole);
  const userAllowedModules: DashboardModule[] | undefined =
    currentRole === 'Super Admin'
      ? undefined
      : [...(rolePerm?.allowedModules || ['overview'])];

  // Redirect if current tab is restricted ("Tutup") for this role
  useEffect(() => {
    if (adminUser && currentRole !== 'Super Admin' && userAllowedModules) {
      if (!userAllowedModules.includes(activeTab as DashboardModule)) {
        const fallbackTab = (userAllowedModules[0] || 'overview') as ActiveTab;
        if (activeTab !== fallbackTab) {
          setActiveTab(fallbackTab);
        }
      }
    }
  }, [adminUser, currentRole, userAllowedModules, activeTab]);

  // Full-Screen Web Access PIN Gatekeeper (Before entering the web app)
  if ((companyConfig.securitySettings?.requirePinForWebAccess ?? true) && !isWebPinUnlocked) {
    return (
      <WebPinGatekeeper
        companyConfig={companyConfig}
        employees={employees}
        onUnlockWeb={handleUnlockWeb}
      />
    );
  }

  // Gatekeeper: If not logged in as Admin and not in employee mode, show Google Login Gateway
  if (!adminUser && dashboardMode !== 'employee') {
    return (
      <GoogleLoginView
        adminEmail={companyConfig.adminGoogleEmail || 'jpexakun7@gmail.com'}
        allowedAdmins={companyConfig.allowedGoogleAdmins}
        employees={employees}
        companyConfig={companyConfig}
        onLoginSuccess={handleLoginSuccess}
        onRegisterNewAdmin={handleRegisterNewAdmin}
        onLoginAsEmployee={(empId) => {
          if (empId) {
            try {
              sessionStorage.setItem('tgi_locked_employee_id', empId);
              localStorage.setItem('tgi_active_employee_id', empId);
            } catch {
              // ignore storage error
            }
            setActiveEmployeeId(empId);
          }
          setDashboardMode('employee');
        }}
      />
    );
  }

  // View: Mode Portal Layanan Mandiri Karyawan (Self-Service)
  const verifiedAdminEmail = adminUser?.email || getVerifiedAdminEmail();
  const isGenuineOfficialAdmin = Boolean(
    isAdminUnlocked && isAdminSessionVerified() && isOfficialAdminEmail(verifiedAdminEmail)
  );
  if (dashboardMode === 'employee' || !isGenuineOfficialAdmin) {
    const canSwitchToAdmin = isGenuineOfficialAdmin;
    const safePayrolls = canSwitchToAdmin
      ? allPeriodsPayrolls
      : allPeriodsPayrolls.filter((p) => p.employeeId === currentEmployee?.id);
    const activePeriodPayRecord =
      syncedPayrolls.find((p) => p.employeeId === currentEmployee?.id) ||
      safePayrolls.find((p) => p.employeeId === currentEmployee?.id) ||
      null;

    return (
      <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-slate-100 flex flex-col antialiased font-sans text-slate-800">
        <Header
          onOpenSidebar={() => {}}
          companyConfig={companyConfig}
          onOpenAddEmployee={() => setIsAddEmployeeModalOpen(true)}
          onOpenRunPayroll={() => {}}
          searchQuery=""
          setSearchQuery={() => {}}
          employees={canSwitchToAdmin ? employees : currentEmployee ? [currentEmployee] : []}
          payrolls={safePayrolls}
          cashAdvances={cashAdvances}
          onOpenPayslip={handleOpenPayslip}
          pendingLeaves={pendingLeaves}
          pendingOvertimes={pendingOvertimes}
          onNavigateTab={setActiveTab}
          adminUser={canSwitchToAdmin ? adminUser : null}
          onLogout={handleLogout}
          onSwitchAdminUser={canSwitchToAdmin ? handleSwitchAdminUser : undefined}
          dashboardMode="employee"
          onToggleDashboardMode={canSwitchToAdmin ? handleToggleDashboardMode : undefined}
          currentEmployeeName={currentEmployee?.fullName}
          currentEmployee={currentEmployee}
          notifications={notifications}
          onMarkNotificationAsRead={handleMarkNotificationAsRead}
          onMarkAllNotificationsAsRead={handleMarkAllNotificationsAsRead}
          onDeleteNotification={handleDeleteNotification}
          onClearAllNotifications={handleClearAllNotifications}
          onNavigateNotificationAction={handleNavigateNotificationAction}
          supabaseStatus={supabaseStatus}
          onOpenSupabaseModal={() => setIsSupabaseModalOpen(true)}
          isAdminUnlocked={canSwitchToAdmin}
          onRequestAdminLogin={() => setIsAdminAuthModalOpen(true)}
          onLockAdmin={handleLockAdmin}
        />

        <main className="flex-1 min-w-0 p-3 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto overflow-x-hidden">
          <Suspense
            fallback={
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-lg mx-auto my-12 shadow-xs">
                <p className="text-sm font-semibold text-slate-600">Memuat Portal Karyawan...</p>
              </div>
            }
          >
            {!currentEmployee ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-lg mx-auto my-12 shadow-xs">
                <h2 className="text-lg font-bold text-slate-900">Belum ada data karyawan</h2>
                <p className="text-xs text-slate-500 mt-1.5">
                  Database Supabase saat ini masih kosong. Silakan tambahkan data karyawan baru terlebih dahulu melalui Panel Admin HR.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (canSwitchToAdmin) {
                      setDashboardMode('admin');
                      setActiveTab('employees');
                      setIsAddEmployeeModalOpen(true);
                    } else {
                      setIsAdminAuthModalOpen(true);
                    }
                  }}
                  className="mt-4 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-neutral-950 font-semibold rounded-xl text-xs font-bold shadow-md shadow-amber-600/20 cursor-pointer"
                >
                  + Tambah Karyawan Baru
                </button>
              </div>
            ) : (
              <EmployeePortalView
                currentEmployee={currentEmployee}
                allEmployees={canSwitchToAdmin ? employees : [currentEmployee]}
                payrollRecord={activePeriodPayRecord}
                allPayrolls={safePayrolls}
                attendances={attendances}
                onAddAttendance={handleAddAttendance}
                partTimeLogs={partTimeLogs}
                onSavePartTimeLog={handleSavePartTimeLog}
                employeeBonuses={employeeBonuses}
                employeeAdjustments={employeeAdjustments}
                payrollDeductions={payrollDeductions}
                thrPayouts={thrPayouts}
                onMarkBonusAsRead={handleMarkBonusAsRead}
                leaveRequests={leaveRequests}
                overtimeRequests={overtimeRequests}
                reimbursements={reimbursements}
                assets={assets}
                reviews={reviews}
                companyConfig={companyConfig}
                notifications={notifications}
                activePortalTabOverride={portalTabOverride}
                onApplyLeave={handleAddLeave}
                onApplyOvertime={handleAddOvertime}
                onApplyReimbursement={handleAddReimbursement}
                cashAdvances={cashAdvances}
                onApplyCashAdvance={handleCreateCashAdvance}
                onUpdateProfile={handleUpdateEmployee}
                onOpenPayslip={handleOpenPayslip}
                onSwitchToAdminMode={canSwitchToAdmin ? handleToggleDashboardMode : undefined}
                onSelectEmployee={
                  canSwitchToAdmin
                    ? (empId) => {
                        setActiveEmployeeId(empId);
                      }
                    : undefined
                }
                isAdminUnlocked={canSwitchToAdmin}
                onRequestAdminAccess={
                  canSwitchToAdmin
                    ? () => {
                        setDashboardMode('admin');
                      }
                    : undefined
                }
                onLockAdmin={handleLockAdmin}
                onReportAssetIssue={(assetId, notes) => {
                  const targetAsset = assets.find((a) => a.id === assetId);
                  logActivity(
                    'ASSET_UPDATE',
                    'Inventaris & Aset',
                    `Laporan kendala inventaris dari karyawan ${currentEmployee?.fullName}: "${notes}".`,
                    {
                      targetId: assetId,
                      targetName: targetAsset ? `${targetAsset.name} (${targetAsset.assetCode})` : assetId,
                      severity: 'warning',
                      notes,
                    }
                  );
                }}
              />
            )}
          </Suspense>
        </main>

        {/* Slip Gaji Modal (Printable/Downloadable) */}
        <PayslipModal
          payroll={liveComputedPayslip}
          employee={selectedEmployeeForPayslip}
          companyConfig={companyConfig}
          cashAdvances={cashAdvances}
          leaveRequests={leaveRequests}
          overtimeRequests={overtimeRequests}
          employeeBonuses={employeeBonuses}
          employeeAdjustments={employeeAdjustments}
          payrollDeductions={payrollDeductions}
          thrPayouts={thrPayouts}
          onClose={() => setSelectedPayslip(null)}
        />

        {/* Admin PIN & Supabase Auth Modal */}
        <AdminPinAuthModal
          isOpen={isAdminAuthModalOpen}
          onClose={() => setIsAdminAuthModalOpen(false)}
          onSuccess={handleAdminUnlockSuccess}
          companyConfig={companyConfig}
        />

        {/* Supabase Cloud Database & SQL Schema Modal */}
        <SupabaseSyncModal
          isOpen={isSupabaseModalOpen}
          onClose={() => setIsSupabaseModalOpen(false)}
          syncStatus={supabaseStatus}
          onRefreshStatus={refreshSupabaseStatus}
          onTriggerSeed={handleTriggerSeed}
          isSeeding={isSeedingSupabase}
          employeeCount={employees.length}
          assetCount={assets.length}
        />
      </div>
    );
  }

  // View: Admin HR Panel Tas Grosir Import (Accessible by Google Admin)
  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-slate-100 flex flex-col antialiased font-sans text-slate-800">
      <div className="flex flex-1 min-h-screen w-full max-w-full overflow-x-hidden">
        {/* Sidebar Navigation */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          pendingLeavesCount={pendingLeaves.length}
          pendingOvertimeCount={pendingOvertimes.length}
          pendingReimbursementsCount={pendingReimbursements.length}
          pendingCashAdvancesCount={pendingCashAdvances.length}
          isOpen={isSidebarOpen}
          setIsOpen={setIsSidebarOpen}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
          adminUser={adminUser}
          onLogout={handleLogout}
          allowedModules={userAllowedModules}
          onOpenEmployeePortal={() => setDashboardMode('employee')}
          companyConfig={companyConfig}
        />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 max-w-full overflow-x-hidden">
          <Header
            activeTab={activeTab}
            onOpenSidebar={() => setIsSidebarOpen(true)}
            isSidebarCollapsed={isSidebarCollapsed}
            onToggleSidebarCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
            companyConfig={companyConfig}
            onOpenAddEmployee={() => {
              setActiveTab('employees');
              setIsAddEmployeeModalOpen(true);
            }}
            onOpenRunPayroll={() => {
              setActiveTab('payroll');
              handleRecalculatePayroll();
            }}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            employees={employees}
            payrolls={syncedPayrolls}
            cashAdvances={cashAdvances}
            onOpenPayslip={handleOpenPayslip}
            pendingLeaves={pendingLeaves}
            pendingOvertimes={pendingOvertimes}
            onNavigateTab={setActiveTab}
            adminUser={adminUser}
            onLogout={handleLogout}
            onSwitchAdminUser={handleSwitchAdminUser}
            onSwitchAdminUserRole={handleSwitchAdminUserRole}
            dashboardMode={dashboardMode}
            onToggleDashboardMode={() => setDashboardMode('employee')}
            currentEmployeeName={currentEmployee?.fullName}
            currentEmployee={currentEmployee}
            notifications={notifications}
            onMarkNotificationAsRead={handleMarkNotificationAsRead}
            onMarkAllNotificationsAsRead={handleMarkAllNotificationsAsRead}
            onDeleteNotification={handleDeleteNotification}
            onClearAllNotifications={handleClearAllNotifications}
            onNavigateNotificationAction={handleNavigateNotificationAction}
            supabaseStatus={supabaseStatus}
            onOpenSupabaseModal={() => setIsSupabaseModalOpen(true)}
            isAdminUnlocked={isAdminUnlocked}
            onRequestAdminLogin={() => setIsAdminAuthModalOpen(true)}
            onLockAdmin={handleLockAdmin}
            onQuickBroadcastReminder={() =>
              handleSendDeadlineReminder({
                period: companyConfig.currentPayrollPeriod,
                deadlineDate: formatEndOfPeriodPrintDate(
                  companyConfig.currentPayrollPeriod
                ),
                pendingCount: Math.max(1, employees.length - reviews.length),
              })
            }
          />

          <main className="flex-1 min-w-0 p-3 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto overflow-x-hidden">
            <Suspense
              fallback={
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center my-8 shadow-xs">
                  <p className="text-sm font-semibold text-slate-600">Memuat modul Tas Grosir Import...</p>
                </div>
              }
            >
            {currentRole !== 'Super Admin' &&
            userAllowedModules &&
            !userAllowedModules.includes(activeTab as DashboardModule) ? (
              <div className="bg-white rounded-2xl border border-rose-200 p-8 sm:p-10 text-center max-w-xl mx-auto my-10 shadow-sm space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto font-black text-xl">
                  !
                </div>
                <div className="space-y-1.5">
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                    RBAC Access Enforcement
                  </span>
                  <h2 className="text-lg font-bold text-slate-900">
                    Akses Modul Dibatasi untuk Role "{currentRole}"
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Akun Anda (<strong className="font-mono">{adminUser?.email}</strong>) terdaftar dengan role{' '}
                    <strong>{currentRole}</strong>. Modul ini berstatus <strong>Tutup</strong> pada matriks Hak Akses &amp; Role (RBAC). Hubungi Super Admin apabila Anda memerlukan otorisasi ke halaman ini.
                  </p>
                </div>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveTab(((userAllowedModules[0] as ActiveTab) || 'overview'))
                    }
                    className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-neutral-950 font-bold rounded-xl text-xs shadow-sm cursor-pointer"
                  >
                    Kembali ke Modul yang Diizinkan
                  </button>
                </div>
              </div>
            ) : (
            <>
            {activeTab === 'overview' && (
              <DashboardOverview
                employees={employees}
                payrolls={syncedPayrolls}
                attendances={attendances}
                leaveRequests={leaveRequests}
                overtimeRequests={overtimeRequests}
                reimbursements={reimbursements}
                companyConfig={companyConfig}
                onNavigateTab={setActiveTab}
                onOpenPayslip={handleOpenPayslip}
                onApproveLeave={handleApproveLeave}
                onRejectLeave={handleRejectLeave}
                onApproveOvertime={handleApproveOvertime}
                onRejectOvertime={handleRejectOvertime}
                onUpdateAttendance={handleUpdateAttendance}
                onDeleteAttendance={handleDeleteAttendance}
                onUpdateEmployee={handleUpdateEmployee}
              />
            )}

            {activeTab === 'employees' && (
              <EmployeeManagement
                employees={employees}
                assets={assets}
                reviews={reviews}
                onAddEmployee={handleAddEmployee}
                onUpdateEmployee={handleUpdateEmployee}
                onDeleteEmployee={handleDeleteEmployee}
                isAddModalOpen={isAddEmployeeModalOpen}
                setIsAddModalOpen={setIsAddEmployeeModalOpen}
              />
            )}

            {activeTab === 'payroll' && (
              <PayrollManagement
                employees={employees}
                payrolls={syncedPayrolls}
                attendances={attendances}
                reviews={reviews}
                companyConfig={companyConfig}
                onUpdateCompanyConfig={(newConfig) => setCompanyConfig(newConfig)}
                onOpenPayslip={handleOpenPayslip}
                onRecalculatePayroll={handleRecalculatePayroll}
                onUpdatePayrollRecord={handleUpdatePayrollRecord}
                onUpdateEmployee={handleUpdateEmployee}
                onUpdatePenaltyPolicy={handleUpdatePenaltyPolicy}
                onChangePayrollPeriod={handleChangePayrollPeriod}
                onToggleLockPayrollPeriod={handleToggleLockPayrollPeriod}
                onToggleWaiveLatePenalty={handleToggleWaiveLatePenalty}
                onApplyImportedPayroll={(importedPayrolls) => {
                  setPayrolls(importedPayrolls);
                }}
                onNavigateToPerformanceReview={() => setActiveTab('performance_review')}
                onApplyBonusToPayroll={handleApplyBonusToPayroll}
                onBatchApplyBonusesToPayroll={handleBatchApplyBonusesToPayroll}
                onOpenPartTimePayroll={() => setActiveTab('part_time_payroll')}
              />
            )}

            {activeTab === 'part_time_payroll' && (
              <PartTimePayrollSummary
                employees={employees}
                logs={partTimeLogs}
                payouts={partTimePayouts}
                attendances={attendances}
                companyConfig={companyConfig}
                onUpdateCompanyConfig={(newConfig) => setCompanyConfig(newConfig)}
                onSaveLog={handleSavePartTimeLog}
                onDeleteLog={handleDeletePartTimeLog}
                onMarkLogsPaid={handleMarkPartTimeLogsPaid}
                onResetLogsPaid={handleResetPartTimeLogsPaid}
                onUpdateEmployee={handleUpdateEmployee}
                onPullWeeklyAttendance={handlePullWeeklyPartTimeAttendance}
              />
            )}

            {activeTab === 'payroll_adjustments' && (
              <PayrollAdjustmentPanel
                employees={employees}
                adjustments={employeeAdjustments}
                currentPayrollPeriod={companyConfig.currentPayrollPeriod}
                onSaveAdjustment={handleSaveEmployeeAdjustment}
                onDeleteAdjustment={handleDeleteEmployeeAdjustment}
                onUpdateEmployee={handleUpdateEmployee}
                companyConfig={companyConfig}
                onOpenPayslipByEmployeeId={(empId) => {
                  const payRec = syncedPayrolls.find((p) => p.employeeId === empId);
                  if (payRec) {
                    handleOpenPayslip(payRec);
                  }
                }}
                onRefreshAdjustments={async () => {
                  const fresh = await fetchEmployeeAdjustments();
                  setEmployeeAdjustments(fresh);
                }}
              />
            )}

            {activeTab === 'payroll_deductions' && (
              <PayrollDeductionPanel
                employees={employees}
                deductions={payrollDeductions}
                leaveRequests={leaveRequests}
                cashAdvances={cashAdvances}
                currentPayrollPeriod={companyConfig.currentPayrollPeriod}
                onSaveDeduction={handleSavePayrollDeduction}
                onDeleteDeduction={handleDeletePayrollDeduction}
                onOpenPayslipByEmployeeId={(empId) => {
                  const payRec = syncedPayrolls.find((p) => p.employeeId === empId);
                  if (payRec) {
                    handleOpenPayslip(payRec);
                  }
                }}
                onRefreshDeductions={async () => {
                  const fresh = await fetchPayrollDeductions();
                  setPayrollDeductions(fresh);
                }}
              />
            )}

            {activeTab === 'thr_management' && (
              <ThrManagementPanel
                employees={employees}
                thrPayouts={thrPayouts}
                partTimeLogs={partTimeLogs}
                attendances={attendances}
                currentPayrollPeriod={companyConfig.currentPayrollPeriod}
                adminName={adminUser?.name || 'Administrator HR'}
                onSaveThrPayout={handleSaveThrPayout}
                onBatchSaveThrPayouts={handleBatchSaveThrPayouts}
                onOpenPayslipByEmployeeId={(empId) => {
                  const payRec = syncedPayrolls.find((p) => p.employeeId === empId);
                  if (payRec) {
                    handleOpenPayslip(payRec);
                  }
                }}
                onRefreshThrPayouts={async () => {
                  const fresh = await fetchThrPayoutsFromSupabase();
                  setThrPayouts(fresh);
                }}
              />
            )}

            {activeTab === 'bonus_management' && (
              <BonusManagementView
                employees={employees}
                bonuses={employeeBonuses}
                currentPayrollPeriod={companyConfig.currentPayrollPeriod}
                selectedPeriod={companyConfig.currentPayrollPeriod}
                onAddBonus={handleAddEmployeeBonus}
                onDeleteBonus={handleDeleteEmployeeBonus}
                onMarkAsRead={handleMarkBonusAsRead}
                onRefreshBonuses={async () => {
                  const fresh = await fetchEmployeeBonuses();
                  setEmployeeBonuses(fresh);
                }}
              />
            )}

            {(activeTab === 'attendance' || activeTab === 'work_shifts') && (
              <AttendanceView
                employees={employees}
                attendances={attendances}
                companyConfig={companyConfig}
                initialSubTab={activeTab === 'work_shifts' ? 'shifts' : 'attendance'}
                onAddAttendance={handleAddAttendance}
                onUpdateAttendance={handleUpdateAttendance}
                onDeleteAttendance={handleDeleteAttendance}
                onUpdateShifts={handleUpdateShifts}
                onUpdatePenaltyPolicy={handleUpdatePenaltyPolicy}
                onAssignEmployeeShift={handleAssignEmployeeShift}
                onBulkAssignDepartmentShift={handleBulkAssignDepartmentShift}
                onApplyImportedAttendance={(importedAttendances) => {
                  setAttendances((prev) =>
                    deduplicateDailyAttendances(
                      [...importedAttendances, ...prev],
                      employees,
                      companyConfig.workShifts,
                      companyConfig.attendancePenaltyPolicy
                    )
                  );
                  importedAttendances.forEach((att) => upsertAttendanceToSupabase(att));
                }}
              />
            )}

            {activeTab === 'leave' && (
              <LeaveAndOvertime
                employees={employees}
                leaveRequests={leaveRequests}
                overtimeRequests={overtimeRequests}
                onApproveLeave={handleApproveLeave}
                onRejectLeave={handleRejectLeave}
                onAddLeave={handleAddLeave}
                onApproveOvertime={handleApproveOvertime}
                onRejectOvertime={handleRejectOvertime}
                onAddOvertime={handleAddOvertime}
                onUpdateOvertimeWorkType={handleUpdateOvertimeWorkType}
              />
            )}

            {activeTab === 'overtime' && (
              <LeaveAndOvertime
                employees={employees}
                leaveRequests={leaveRequests}
                overtimeRequests={overtimeRequests}
                onApproveLeave={handleApproveLeave}
                onRejectLeave={handleRejectLeave}
                onAddLeave={handleAddLeave}
                onApproveOvertime={handleApproveOvertime}
                onRejectOvertime={handleRejectOvertime}
                onAddOvertime={handleAddOvertime}
                onUpdateOvertimeWorkType={handleUpdateOvertimeWorkType}
              />
            )}

            {activeTab === 'reimbursement' && (
              <ReimbursementView
                employees={employees}
                reimbursements={reimbursements}
                onAddReimbursement={handleAddReimbursement}
                onUpdateReimbursement={handleUpdateReimbursement}
                onDeleteReimbursement={handleDeleteReimbursement}
                onImportReimbursements={handleImportReimbursements}
                adminEmail={adminUser?.email}
              />
            )}

            {activeTab === 'cash_advance' && (
              <CashAdvanceView
                cashAdvances={cashAdvances}
                employees={employees}
                payrolls={syncedPayrolls}
                companyConfig={companyConfig}
                adminUser={adminUser}
                onApproveCashAdvance={handleApproveCashAdvance}
                onRejectCashAdvance={handleRejectCashAdvance}
                onDisburseCashAdvance={handleDisburseCashAdvance}
                onCreateCashAdvance={handleCreateCashAdvance}
                onApplyDeductionToPayroll={handleApplyCashAdvanceDeductionToPayroll}
                onNavigateToPayroll={() => setActiveTab('payroll')}
              />
            )}

            {activeTab === 'assets' && (
              <AssetManagementView
                assets={assets}
                assetLogs={assetLogs}
                employees={employees}
                adminUser={adminUser}
                onAddAsset={handleAddAsset}
                onUpdateAsset={handleUpdateAsset}
                onDeleteAsset={handleDeleteAsset}
                onAssignAsset={handleAssignAsset}
                onReturnAsset={handleReturnAsset}
              />
            )}

            {activeTab === 'tax_bpjs' && (
              <TaxAndBpjsView employees={employees} payrolls={syncedPayrolls} />
            )}

            {activeTab === 'performance_review' && (
              <PerformanceReviewView
                reviews={reviews}
                employees={employees}
                payrolls={syncedPayrolls}
                attendances={attendances}
                payrollDeductions={payrollDeductions}
                companyConfig={companyConfig}
                adminUser={adminUser}
                onChangePayrollPeriod={handleChangePayrollPeriod}
                onAddReview={handleAddReview}
                onUpdateReview={handleUpdateReview}
                onDeleteReview={handleDeleteReview}
                onApplyBonusToPayroll={handleApplyBonusToPayroll}
                onBatchApplyBonusesToPayroll={handleBatchApplyBonusesToPayroll}
                onNavigateToPayroll={() => setActiveTab('payroll')}
                onOpenNewPeriod={handleOpenNewReviewPeriod}
                onSendDeadlineReminder={handleSendDeadlineReminder}
              />
            )}

            {activeTab === 'kpi_performance' && (
              <DepartmentKpiView employees={employees} />
            )}

            {activeTab === 'reports' && (
              <ReportsView
                employees={employees}
                payrolls={syncedPayrolls}
                attendances={attendances}
                payrollDeductions={payrollDeductions}
                companyConfig={companyConfig}
                thrPayouts={thrPayouts}
                partTimePayouts={partTimePayouts}
                partTimeLogs={partTimeLogs}
                onChangePayrollPeriod={handleChangePayrollPeriod}
              />
            )}

            {activeTab === 'audit_logs' && (
              <AuditLogsView
                logs={systemAuditLogs}
                adminUser={adminUser}
                allowedAdmins={companyConfig.allowedGoogleAdmins}
                onAddLogNote={(note) => {
                  logActivity(
                    'MANUAL_AUDIT_NOTE',
                    note.category,
                    note.description,
                    {
                      targetName: note.targetName,
                      severity: note.severity,
                      notes: note.notes,
                    }
                  );
                }}
              />
            )}

            {activeTab === 'roles_management' && (
              <RoleManagementView
                onLogAudit={logActivity}
                onSendNotification={sendNotification}
                adminUser={adminUser}
                companyConfig={companyConfig}
                employees={employees}
                onUpdateConfig={(newConfig) => {
                  setCompanyConfig(newConfig);
                  void upsertCompanyConfigToSupabase(newConfig);
                  if (adminUser) {
                    const matched = newConfig.allowedGoogleAdmins?.find(
                      (a) => a.email.trim().toLowerCase() === adminUser.email.trim().toLowerCase()
                    );
                    if (matched && matched.role !== adminUser.role) {
                      const updatedUser: GoogleAdminUser = {
                        ...adminUser,
                        name: matched.name || adminUser.name,
                        role: matched.role,
                      };
                      setAdminUser(updatedUser);
                      try {
                        localStorage.setItem('tgi_admin_google_user', JSON.stringify(updatedUser));
                      } catch {
                        // ignore
                      }
                    }
                  }
                }}
                onSwitchAdminUserRole={handleSwitchAdminUserRole}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                companyConfig={companyConfig}
                onUpdateConfig={(newConfig) => {
                  // Audit Logging: Track changes in Role Permissions, Admin Accounts, or Settings
                  const oldPerms = JSON.stringify(companyConfig.rolePermissions);
                  const newPerms = JSON.stringify(newConfig.rolePermissions);
                  if (oldPerms !== newPerms) {
                    logActivity(
                      'ROLE_PERMISSION_UPDATE',
                      'Hak Akses & Admin',
                      'Mengubah matriks pengaturan hak akses peran dan wewenang modul dashboard.',
                      {
                        targetId: 'role-permissions',
                        targetName: 'Matriks Hak Akses Peran',
                        severity: 'warning',
                        notes: 'Pembaruan izin akses modul dan eksekusi admin.',
                      }
                    );
                  }

                  const oldAdmins = companyConfig.allowedGoogleAdmins || [];
                  const newAdmins = newConfig.allowedGoogleAdmins || [];
                  if (newAdmins.length > oldAdmins.length) {
                    const added = newAdmins.find((a) => !oldAdmins.some((o) => o.id === a.id)) || newAdmins[newAdmins.length - 1];
                    logActivity(
                      'ADMIN_CREATE',
                      'Hak Akses & Admin',
                      `Menambahkan akun Google Admin baru: ${added?.name} (${added?.email}) dengan peran "${added?.role}".`,
                      {
                        targetId: added?.id,
                        targetName: `${added?.name} (${added?.email})`,
                        newValue: `Role: ${added?.role}, Status: ${added?.status}`,
                        severity: 'warning',
                      }
                    );
                  } else if (newAdmins.length < oldAdmins.length) {
                    const removed = oldAdmins.find((a) => !newAdmins.some((n) => n.id === a.id));
                    logActivity(
                      'ADMIN_DELETE',
                      'Hak Akses & Admin',
                      `Menghapus akses akun Google Admin: ${removed?.name || 'Admin'} (${removed?.email || 'Email'}).`,
                      {
                        targetId: removed?.id,
                        targetName: `${removed?.name} (${removed?.email})`,
                        oldValue: `Role: ${removed?.role}`,
                        newValue: 'Akun dihapus dari daftar pengelola',
                        severity: 'danger',
                      }
                    );
                  } else {
                    const changed = newAdmins.find((a) => {
                      const match = oldAdmins.find((o) => o.id === a.id);
                      return match && (match.status !== a.status || match.role !== a.role);
                    });
                    if (changed) {
                      const oldMatch = oldAdmins.find((o) => o.id === changed.id);
                      logActivity(
                        'ADMIN_UPDATE',
                        'Hak Akses & Admin',
                        `Mengubah akun Google Admin ${changed.name} (${changed.email}): Status ${oldMatch?.status} → ${changed.status}, Peran ${oldMatch?.role} → ${changed.role}.`,
                        {
                          targetId: changed.id,
                          targetName: changed.name,
                          oldValue: `Status: ${oldMatch?.status}, Role: ${oldMatch?.role}`,
                          newValue: `Status: ${changed.status}, Role: ${changed.role}`,
                          severity: changed.status === 'suspended' ? 'danger' : 'warning',
                          notes: 'Pembaruan status operasional akun admin.',
                        }
                      );
                    }
                  }

                  if (
                    companyConfig.disbursementAccount !== newConfig.disbursementAccount ||
                    companyConfig.disbursementBank !== newConfig.disbursementBank
                  ) {
                    logActivity(
                      'COMPANY_SETTINGS_UPDATE',
                      'Pengaturan Sistem',
                      `Memperbarui rekening bank pencairan gaji utama perusahaan: ${newConfig.disbursementBank} (${newConfig.disbursementAccount}).`,
                      {
                        targetId: 'bank-disbursement',
                        targetName: 'Rekening Payroll Perusahaan',
                        oldValue: `${companyConfig.disbursementBank} (${companyConfig.disbursementAccount})`,
                        newValue: `${newConfig.disbursementBank} (${newConfig.disbursementAccount})`,
                        severity: 'warning',
                      }
                    );
                  }

                  setCompanyConfig(newConfig);
                  void upsertCompanyConfigToSupabase(newConfig);
                  if (adminUser) {
                    const matched = newConfig.allowedGoogleAdmins?.find(
                      (a) => a.email.toLowerCase() === adminUser.email.toLowerCase()
                    );
                    if (matched) {
                      const updatedUser: GoogleAdminUser = {
                        ...adminUser,
                        name: matched.name,
                        picture: matched.avatarUrl || adminUser.picture,
                        role: matched.role,
                        phone: matched.phone,
                      };
                      setAdminUser(updatedUser);
                      try {
                        localStorage.setItem('tgi_admin_google_user', JSON.stringify(updatedUser));
                      } catch (e) {
                        console.error('Storage error', e);
                      }
                    } else if (newConfig.adminGoogleEmail && adminUser.email !== newConfig.adminGoogleEmail) {
                      const updatedUser: GoogleAdminUser = { ...adminUser, email: newConfig.adminGoogleEmail };
                      setAdminUser(updatedUser);
                      try {
                        localStorage.setItem('tgi_admin_google_user', JSON.stringify(updatedUser));
                      } catch (e) {
                        console.error('Storage error', e);
                      }
                    }
                  }
                }}
                employees={employees}
                onUpdateEmployee={handleUpdateEmployee}
                onLogAudit={logActivity}
                onSendNotification={sendNotification}
                adminUser={adminUser}
                onSwitchAdminUserRole={handleSwitchAdminUserRole}
                onOpenSupabaseModal={() => setIsSupabaseModalOpen(true)}
              />
            )}
            </>
            )}
            </Suspense>
          </main>
        </div>
      </div>

      {/* Notifikasi Toast Status Penyimpanan Supabase Cloud */}
      {Boolean(supabaseToast) && (
        <div
          className={`fixed bottom-5 right-5 z-50 max-w-md w-full p-4 rounded-2xl shadow-2xl border flex items-start justify-between gap-3 animate-in fade-in slide-in-from-bottom-4 ${
            supabaseToast?.ok
              ? 'bg-neutral-900 text-amber-300 border-amber-500/40'
              : 'bg-rose-950 text-rose-50 border-rose-700'
          }`}
        >
          <div className="space-y-1">
            <p className="text-xs font-extrabold uppercase tracking-wider">
              {supabaseToast?.ok
                ? `✓ Tersimpan di Supabase Cloud (${supabaseToast?.module})`
                : `⚠ Peringatan Cloud Sync (${supabaseToast?.module})`}
            </p>
            <p className="text-xs opacity-90 leading-relaxed">{supabaseToast?.message}</p>
            {!supabaseToast?.ok && (
              <button
                type="button"
                onClick={() => {
                  setSupabaseToast(null);
                  setIsSupabaseModalOpen(true);
                }}
                className="mt-1.5 inline-block text-[11px] font-bold underline text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                Buka Skrip SQL Supabase →
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSupabaseToast(null)}
            className="text-xs font-bold opacity-75 hover:opacity-100 px-1.5 py-0.5 rounded cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Slip Gaji Modal (Printable) */}
      <PayslipModal
        payroll={liveComputedPayslip}
        employee={selectedEmployeeForPayslip}
        companyConfig={companyConfig}
        employees={employees}
        cashAdvances={cashAdvances}
        leaveRequests={leaveRequests}
        overtimeRequests={overtimeRequests}
        employeeBonuses={employeeBonuses}
        employeeAdjustments={employeeAdjustments}
        payrollDeductions={payrollDeductions}
        thrPayouts={thrPayouts}
        onClose={() => setSelectedPayslip(null)}
        onUpdateSignatories={(newSigConfig) => {
          setCompanyConfig((prev) => {
            const next = {
              ...prev,
              payrollSignatories: newSigConfig,
            };
            void upsertCompanyConfigToSupabase(next);
            return next;
          });
        }}
      />

      {/* Admin PIN & Supabase Auth Modal */}
      <AdminPinAuthModal
        isOpen={isAdminAuthModalOpen}
        onClose={() => setIsAdminAuthModalOpen(false)}
        onSuccess={handleAdminUnlockSuccess}
        companyConfig={companyConfig}
      />

      {/* Supabase Cloud Database & SQL Schema Modal */}
      <SupabaseSyncModal
        isOpen={isSupabaseModalOpen}
        onClose={() => setIsSupabaseModalOpen(false)}
        syncStatus={supabaseStatus}
        onRefreshStatus={refreshSupabaseStatus}
        onTriggerSeed={handleTriggerSeed}
        isSeeding={isSeedingSupabase}
        employeeCount={employees.length}
        assetCount={assets.length}
      />
    </div>
  );
}
