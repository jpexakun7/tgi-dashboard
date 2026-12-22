import React from 'react';
import {
  Users,
  Wallet,
  Clock,
  CalendarCheck,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  FileText,
  Calendar,
  Gift,
  ArrowRight,
  ShieldAlert,
  ChevronRight,
  Calculator,
  Upload,
  PieChart as PieIcon,
  Target,
  Award,
  Receipt,
  Eye,
  X,
  Download,
  FileCheck2,
  MessageCircle,
  Edit3,
  Trash2,
  Trophy,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { getContractReminderWhatsAppUrl } from '../utils/notificationHelper';
import {
  Employee,
  PayrollRecord,
  AttendanceRecord,
  LeaveRequest,
  OvertimeRequest,
  CompanyConfig,
  ReimbursementClaim,
} from '../types';
import {
  formatRupiah,
  formatIndoDate,
  calculatePayroll,
  getOvertimeMinutes,
  getContractValidityInfo,
  isEmployeePartTime,
  getTodayDeduplicatedAttendances,
  calculateEmployeeAttendancePenalty,
  getEmployeeShift,
  evaluateAttendanceAgainstShift,
  getAttendancePenaltyPolicy,
  getJakartaDateParts,
  getJakartaFullDateTimeLabel,
  getJakartaDateString,
  addDaysToDateString,
  getEmployeeContractProbationAlert,
  calculateEmployeeDisciplineLeaderboard,
  formatCutOffPeriodRange,
} from '../utils/formatters';
import { EmployeeDemographicsCharts } from './EmployeeDemographicsCharts';
import { PayrollTrendChart } from './PayrollTrendChart';
import { initialDepartmentKpiData, calculateDeptOverallScore } from '../data/kpiData';

interface DashboardOverviewProps {
  employees: Employee[];
  payrolls: PayrollRecord[];
  attendances: AttendanceRecord[];
  leaveRequests: LeaveRequest[];
  overtimeRequests: OvertimeRequest[];
  reimbursements?: ReimbursementClaim[];
  companyConfig: CompanyConfig;
  onNavigateTab: (tab: any) => void;
  onOpenPayslip: (payroll: PayrollRecord) => void;
  onApproveLeave: (id: string) => void;
  onRejectLeave: (id: string) => void;
  onApproveOvertime: (id: string) => void;
  onRejectOvertime: (id: string) => void;
  onUpdateAttendance?: (att: AttendanceRecord) => void;
  onDeleteAttendance?: (attId: string, employeeId?: string, date?: string) => void;
  onUpdateEmployee?: (updatedEmp: Employee) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  employees,
  payrolls,
  attendances,
  leaveRequests,
  overtimeRequests,
  reimbursements = [],
  companyConfig,
  onNavigateTab,
  onOpenPayslip,
  onApproveLeave,
  onRejectLeave,
  onApproveOvertime,
  onRejectOvertime,
  onUpdateAttendance,
  onDeleteAttendance,
  onUpdateEmployee,
}) => {
  const [previewLeaveAttachment, setPreviewLeaveAttachment] = React.useState<{
    title: string;
    subtitle: string;
    imageUrl: string;
    fileName?: string;
  } | null>(null);

  const [editingDashAtt, setEditingDashAtt] = React.useState<AttendanceRecord | null>(null);
  const [dashAttCheckIn, setDashAttCheckIn] = React.useState('09:00');
  const [dashAttCheckOut, setDashAttCheckOut] = React.useState('17:30');
  const [dashAttHasCheckOut, setDashAttHasCheckOut] = React.useState(true);
  const [dashAttStatusMode, setDashAttStatusMode] = React.useState<
    'AUTO_SHIFT' | 'Hadir Tepat Waktu' | 'Terlambat' | 'Izin' | 'Sakit' | 'Cuti' | 'Alpa'
  >('AUTO_SHIFT');
  const [dashAttNotes, setDashAttNotes] = React.useState('');
  const [deletingDashAtt, setDeletingDashAtt] = React.useState<AttendanceRecord | null>(null);
  const [dashWibNow, setDashWibNow] = React.useState<Date>(() => new Date());

  React.useEffect(() => {
    const timer = setInterval(() => {
      setDashWibNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const dashLiveClock = React.useMemo(
    () => getJakartaFullDateTimeLabel(dashWibNow, true),
    [dashWibNow]
  );

  const handleOpenDashEditAtt = (att: AttendanceRecord) => {
    const emp = employees.find((e) => e.id === att.employeeId);
    const shift = getEmployeeShift(emp, companyConfig.workShifts);
    const hasOut = Boolean(att.checkOut && att.checkOut !== '-' && att.checkOut.trim() !== '');
    setEditingDashAtt(att);
    setDashAttCheckIn(att.checkIn && att.checkIn !== '-' ? att.checkIn : shift.checkInTime);
    setDashAttCheckOut(hasOut ? att.checkOut : shift.checkOutTime);
    setDashAttHasCheckOut(hasOut);
    if (
      att.status === 'Izin' ||
      att.status === 'Sakit' ||
      att.status === 'Cuti' ||
      att.status === 'Alpa'
    ) {
      setDashAttStatusMode(att.status);
    } else if (att.isManualStatus) {
      setDashAttStatusMode(att.status);
    } else {
      setDashAttStatusMode('AUTO_SHIFT');
    }
    setDashAttNotes(att.notes || att.locationAddress || '');
  };

  const handleSaveDashEditAtt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDashAtt || !onUpdateAttendance) return;
    const emp = employees.find((em) => em.id === editingDashAtt.employeeId);
    const shift = getEmployeeShift(emp, companyConfig.workShifts);
    const policy = getAttendancePenaltyPolicy(companyConfig.attendancePenaltyPolicy);
    const effectiveGrace = policy.useShiftGracePeriod
      ? shift.gracePeriodMinutes
      : policy.gracePeriodMinutes;

    const isNonPresent =
      dashAttStatusMode === 'Izin' ||
      dashAttStatusMode === 'Sakit' ||
      dashAttStatusMode === 'Cuti' ||
      dashAttStatusMode === 'Alpa';

    const finalIn = isNonPresent ? '-' : dashAttCheckIn || shift.checkInTime;
    const finalOut = isNonPresent ? '-' : dashAttHasCheckOut ? dashAttCheckOut : '-';
    const evalRes = !isNonPresent
      ? evaluateAttendanceAgainstShift(finalIn, finalOut, shift, effectiveGrace)
      : null;

    const finalStatus: AttendanceRecord['status'] =
      dashAttStatusMode === 'AUTO_SHIFT'
        ? evalRes?.status || 'Hadir Tepat Waktu'
        : dashAttStatusMode;

    onUpdateAttendance({
      ...editingDashAtt,
      checkIn: finalIn,
      checkOut: finalOut,
      status: finalStatus,
      isManualStatus: dashAttStatusMode !== 'AUTO_SHIFT',
      lateMinutes: isNonPresent
        ? 0
        : dashAttStatusMode === 'Hadir Tepat Waktu'
        ? 0
        : evalRes?.lateMinutes || 0,
      earlyLeaveMinutes: isNonPresent ? 0 : evalRes?.earlyLeaveMinutes || 0,
      workHours: isNonPresent ? 0 : evalRes?.workHours || 0,
      notes: dashAttNotes.trim() || editingDashAtt.notes,
    });
    setEditingDashAtt(null);
  };

  const [trackerFilter, setTrackerFilter] = React.useState<'ALL_ALERTS' | 'LE_7' | 'LE_30' | 'ALL'>('ALL_ALERTS');
  const [showAllTrackerItems, setShowAllTrackerItems] = React.useState(false);
  const [showAllMonthBirthdays, setShowAllMonthBirthdays] = React.useState(false);
  const [showAllExpiringContracts, setShowAllExpiringContracts] = React.useState(false);
  const [showAllPendingApprovals, setShowAllPendingApprovals] = React.useState(false);
  const [extendingEmp, setExtendingEmp] = React.useState<Employee | null>(null);
  const [extendTargetDate, setExtendTargetDate] = React.useState<string>('');
  const [extendMonthsPreset, setExtendMonthsPreset] = React.useState<number>(6);
  const [trackerToast, setTrackerToast] = React.useState<string | null>(null);

  const showTrackerToast = (msg: string) => {
    setTrackerToast(msg);
    setTimeout(() => {
      setTrackerToast((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  // Active employees list
  const activeEmployees = React.useMemo(() => {
    return employees.filter((e) => e.isActive !== false);
  }, [employees]);

  const disciplineLeaderboardAll = React.useMemo(() => {
    return calculateEmployeeDisciplineLeaderboard({
      employees,
      attendances,
      companyConfig,
      period: companyConfig.currentPayrollPeriod,
      payrolls,
    });
  }, [employees, attendances, companyConfig, payrolls]);

  const top5DisciplineList = React.useMemo(() => {
    return disciplineLeaderboardAll.slice(0, 5);
  }, [disciplineLeaderboardAll]);

  const contractEmployeesInfo = React.useMemo(() => {
    return activeEmployees
      .filter((emp) => {
        const hasDates = Boolean(
          (emp.contractEndDate && emp.contractEndDate.trim()) ||
            (emp.contract_end_date && emp.contract_end_date.trim()) ||
            (emp.probationEndDate && emp.probationEndDate.trim()) ||
            (emp.probation_end_date && emp.probation_end_date.trim())
        );
        if (isEmployeePartTime(emp) && !hasDates) {
          return false;
        }
        return true;
      })
      .map((emp) => ({
        emp,
        info: getContractValidityInfo(emp),
        tracker: getEmployeeContractProbationAlert(emp),
      }))
      .filter(({ info, tracker }) => !info.isPermanent && !tracker.isPermanent);
  }, [activeEmployees]);

  const expiringContractEmployees = React.useMemo(() => {
    return contractEmployeesInfo.filter(
      ({ info, tracker }) =>
        info.isExpiringSoon ||
        info.isExpired ||
        tracker.isExpired ||
        tracker.isWithin7Days ||
        tracker.isWithin30Days
    );
  }, [contractEmployeesInfo]);

  const critical7DaysList = React.useMemo(() => {
    return contractEmployeesInfo.filter(
      ({ tracker }) => tracker.isWithin7Days || tracker.isExpired
    );
  }, [contractEmployeesInfo]);

  const warning30DaysList = React.useMemo(() => {
    return contractEmployeesInfo
      .filter(({ tracker }) => tracker.isWithin30Days || tracker.isExpired)
      .sort((a, b) => {
        const aDays = a.tracker.daysRemaining ?? 9999;
        const bDays = b.tracker.daysRemaining ?? 9999;
        return aDays - bDays;
      });
  }, [contractEmployeesInfo]);

  const filteredTrackerItems = React.useMemo(() => {
    if (trackerFilter === 'LE_7') return critical7DaysList;
    if (trackerFilter === 'LE_30') return warning30DaysList;
    if (trackerFilter === 'ALL') return contractEmployeesInfo;
    return warning30DaysList;
  }, [trackerFilter, critical7DaysList, warning30DaysList, contractEmployeesInfo]);

  const visibleTrackerItems = React.useMemo(() => {
    return showAllTrackerItems ? filteredTrackerItems : filteredTrackerItems.slice(0, 6);
  }, [filteredTrackerItems, showAllTrackerItems]);

  const handleOpenExtendModal = (emp: Employee) => {
    const todayWib = getJakartaDateString();
    const currentEnd =
      emp.contractEndDate ||
      emp.contract_end_date ||
      emp.probationEndDate ||
      emp.probation_end_date ||
      todayWib;
    const baseDate = currentEnd >= todayWib ? currentEnd : todayWib;
    setExtendingEmp(emp);
    setExtendMonthsPreset(6);
    setExtendTargetDate(addDaysToDateString(baseDate, 180));
  };

  const handleConfirmExtendContract = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendingEmp || !extendTargetDate) return;
    const todayFormatted = formatIndoDate(getJakartaDateString());
    const updated: Employee = {
      ...extendingEmp,
      employmentStatus:
        extendingEmp.employmentStatus === 'Probation'
          ? 'PKWT (Kontrak)'
          : extendingEmp.employmentStatus || 'PKWT (Kontrak)',
      status:
        extendingEmp.employmentStatus === 'Probation'
          ? 'PKWT (Kontrak)'
          : extendingEmp.employmentStatus || 'PKWT (Kontrak)',
      employmentType: 'Contract',
      employment_type: 'Contract',
      contractEndDate: extendTargetDate,
      contract_end_date: extendTargetDate,
      probationEndDate: undefined,
      probation_end_date: undefined,
      contractUpdatedAt: todayFormatted,
    };
    onUpdateEmployee?.(updated);
    showTrackerToast(
      `Kontrak ${extendingEmp.fullName} berhasil diperpanjang hingga ${formatIndoDate(
        extendTargetDate
      )} (Tersinkron ke Supabase Cloud)!`
    );
    setExtendingEmp(null);
  };

  const handleConvertToPkwtt = (emp: Employee) => {
    const todayFormatted = formatIndoDate(getJakartaDateString());
    const updated: Employee = {
      ...emp,
      employmentStatus: 'PKWTT (Tetap)',
      status: 'PKWTT (Tetap)',
      employmentType: 'Full-Time',
      employment_type: 'Full-Time',
      contractEndDate: undefined,
      contract_end_date: undefined,
      probationEndDate: undefined,
      probation_end_date: undefined,
      contractUpdatedAt: todayFormatted,
    };
    onUpdateEmployee?.(updated);
    showTrackerToast(
      `Status ${emp.fullName} (${emp.nik}) berhasil diubah menjadi Karyawan Tetap (PKWTT) & disinkronkan ke Supabase Cloud!`
    );
  };

  // Dynamic Employee Birthdays from real active employees
  const { currentMonthName, todayJakartaDay } = React.useMemo(() => {
    const monthsFull = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
    ];
    const parts = getJakartaDateParts();
    return {
      currentMonthName: monthsFull[parts.month - 1] || 'Bulan Ini',
      todayJakartaDay: parts.day,
    };
  }, []);

  const employeeBirthdays = React.useMemo(() => {
    const monthsShort = [
      'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
      'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
    ];
    const currentMonth = getJakartaDateParts().month - 1; // 0-11 in WIB

    return activeEmployees
      .map((emp) => {
        const rawBirth = emp.birthDate || emp.joinDate;
        if (!rawBirth) return null;
        const parsed = new Date(
          /^\d{4}-\d{2}-\d{2}$/.test(rawBirth.trim()) ? `${rawBirth.trim()}T12:00:00+07:00` : rawBirth
        );
        if (isNaN(parsed.getTime())) return null;
        const wibBirth = getJakartaDateParts(parsed);
        const day = wibBirth.day;
        const monthIdx = wibBirth.month - 1;
        const monthDiff = (monthIdx - currentMonth + 12) % 12;
        return {
          emp,
          day,
          monthIdx,
          monthLabel: `${String(day).padStart(2, '0')} ${monthsShort[monthIdx]}`,
          isThisMonth: monthIdx === currentMonth,
          monthDiff,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => a.monthDiff - b.monthDiff || a.day - b.day);
  }, [activeEmployees]);

  const currentMonthBirthdays = React.useMemo(() => {
    return employeeBirthdays
      .filter((b) => b.isThisMonth)
      .sort((a, b) => a.day - b.day);
  }, [employeeBirthdays]);

  const visibleMonthBirthdays = React.useMemo(() => {
    return showAllMonthBirthdays ? currentMonthBirthdays : currentMonthBirthdays.slice(0, 5);
  }, [currentMonthBirthdays, showAllMonthBirthdays]);

  const visibleExpiringContracts = React.useMemo(() => {
    return showAllExpiringContracts ? warning30DaysList : warning30DaysList.slice(0, 5);
  }, [warning30DaysList, showAllExpiringContracts]);

  // Dynamic KPI summary strictly for unique departments that have active employees
  const activeKpiSummary = React.useMemo(() => {
    const uniqueActiveDepts = Array.from(
      new Set(activeEmployees.map((e) => e.department?.trim() || 'Operasional'))
    );
    const evaluated = uniqueActiveDepts.map((deptName) => {
      const existing = initialDepartmentKpiData.find((d) => d.department === deptName);
      if (existing) {
        const calc = calculateDeptOverallScore(existing.metrics);
        return {
          department: deptName,
          score: calc.score,
          grade: calc.grade,
          metricsCount: existing.metrics.length,
        };
      }
      return {
        department: deptName,
        score: 93.5,
        grade: 'A' as const,
        metricsCount: 3,
      };
    });
    const avgScore =
      evaluated.length > 0
        ? Number(
            (
              evaluated.reduce((sum, item) => sum + item.score, 0) /
              evaluated.length
            ).toFixed(1)
          )
        : 0;
    const avgGrade =
      avgScore >= 95
        ? 'A+'
        : avgScore >= 90
        ? 'A'
        : avgScore >= 85
        ? 'B+'
        : avgScore >= 75
        ? 'B'
        : 'C';
    const sortedTop = [...evaluated].sort((a, b) => b.score - a.score);
    const topDept = sortedTop[0] || null;
    const totalIndicators = evaluated.reduce(
      (sum, item) => sum + item.metricsCount,
      0
    );
    return {
      activeDeptCount: evaluated.length,
      activeDeptNames: evaluated.map((d) => d.department).join(', '),
      avgScore,
      avgGrade,
      topDept,
      totalIndicators,
    };
  }, [activeEmployees]);

  const activeEmployeeIdSet = React.useMemo(
    () => new Set(activeEmployees.map((e) => e.id)),
    [activeEmployees]
  );

  // Synchronized Payroll Records: Automatically computes payroll, PPh 21 TER 2026, BPJS, & Potongan Terlambat/Absen
  // for every active employee so cards never display Rp 0 and immediately deduct late/alpha penalties
  const syncedActivePayrolls = React.useMemo(() => {
    return activeEmployees.map((emp) => {
      const existing = payrolls.find((p) => p.employeeId === emp.id);

      const approvedOtMinutes = overtimeRequests
        .filter((o) => o.employeeId === emp.id && o.status === 'Disetujui')
        .reduce((sum, o) => sum + getOvertimeMinutes(o), 0);

      const effectiveOtMinutes =
        existing?.overtimeMinutes !== undefined ? existing.overtimeMinutes : approvedOtMinutes;

      const penaltySummary = calculateEmployeeAttendancePenalty(
        emp,
        attendances,
        companyConfig.workShifts,
        companyConfig.attendancePenaltyPolicy,
        companyConfig.currentPayrollPeriod,
        companyConfig.cutOffStartDay || 26,
        companyConfig.cutOffEndDay || 25
      );

      const computed = calculatePayroll(
        emp,
        companyConfig.currentPayrollPeriod,
        effectiveOtMinutes,
        existing?.bonus || 0,
        penaltySummary.totalLateMinutes,
        existing?.cashAdvanceDeduction || 0,
        existing?.cashAdvanceNotes,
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
          penaltyPolicy: companyConfig.attendancePenaltyPolicy,
        }
      );

      if (existing) {
        return {
          ...computed,
          id: existing.id,
          referenceNumber: existing.referenceNumber || computed.referenceNumber,
          paymentStatus: existing.paymentStatus || computed.paymentStatus,
          paymentDate: existing.paymentDate || computed.paymentDate,
        };
      }
      return computed;
    });
  }, [
    activeEmployees,
    payrolls,
    overtimeRequests,
    attendances,
    companyConfig.currentPayrollPeriod,
    companyConfig.cutOffStartDay,
    companyConfig.cutOffEndDay,
    companyConfig.workShifts,
    companyConfig.attendancePenaltyPolicy,
  ]);

  // Aggregate Metrics
  const totalEmployees = activeEmployees.length;
  const permanentCount = activeEmployees.filter(
    (e) => e.employmentStatus === 'PKWTT (Tetap)'
  ).length;
  const contractCount = activeEmployees.filter(
    (e) => e.employmentStatus === 'PKWT (Kontrak)'
  ).length;
  const probationCount = activeEmployees.filter(
    (e) => e.employmentStatus === 'Probation' || e.employmentStatus === 'Internship'
  ).length;

  const totalTakeHomePay = syncedActivePayrolls.reduce(
    (acc, curr) => acc + curr.takeHomePay,
    0
  );
  const totalGrossPayroll = syncedActivePayrolls.reduce(
    (acc, curr) => acc + curr.totalGrossSalary,
    0
  );
  const totalLateAndAlphaDeductions = syncedActivePayrolls.reduce(
    (acc, curr) => acc + (curr.lateDeduction || 0),
    0
  );
  const totalPph21 = syncedActivePayrolls.reduce((acc, curr) => acc + curr.pph21TER, 0);
  const totalBpjsDeduction = syncedActivePayrolls.reduce(
    (acc, curr) =>
      acc + curr.bpjsKesehatanEmployee + curr.bpjsJhtEmployee + curr.bpjsJpEmployee,
    0
  );

  // Deduplicated Attendance metrics today (strictly 1 first log per active employee per date, preventing 7/4 hadir bug)
  const validAttendances = React.useMemo(
    () =>
      getTodayDeduplicatedAttendances(
        attendances,
        activeEmployees,
        companyConfig.workShifts,
        companyConfig.attendancePenaltyPolicy
      ),
    [attendances, activeEmployees, companyConfig.workShifts, companyConfig.attendancePenaltyPolicy]
  );
  const totalPresent = validAttendances.filter(
    (a) => a.status === 'Hadir Tepat Waktu' || a.status === 'Terlambat'
  ).length;
  const onTimeCount = validAttendances.filter((a) => a.status === 'Hadir Tepat Waktu').length;
  const lateCount = validAttendances.filter((a) => a.status === 'Terlambat').length;
  const sickLeaveCount = validAttendances.filter(
    (a) => a.status === 'Sakit' || a.status === 'Cuti' || a.status === 'Izin'
  ).length;
  const attendanceRate =
    totalEmployees > 0 ? Math.min(100, Math.round((totalPresent / totalEmployees) * 100)) : 0;

  // Pending Approvals (filtered strictly to active employees)
  const pendingLeaves = leaveRequests.filter(
    (l) => l.status === 'Menunggu Persetujuan' && activeEmployeeIdSet.has(l.employeeId)
  );
  const pendingOvertimes = overtimeRequests.filter(
    (o) => o.status === 'Menunggu Persetujuan' && activeEmployeeIdSet.has(o.employeeId)
  );
  const pendingReimbursements = reimbursements.filter(
    (r) => r.status === 'Menunggu Persetujuan' && activeEmployeeIdSet.has(r.employeeId)
  );
  const totalPendingActions =
    pendingLeaves.length + pendingOvertimes.length + pendingReimbursements.length;

  // Department cost breakdown (strictly departments that have active employees)
  const deptCostMap: { [key: string]: { amount: number; count: number } } = {};
  activeEmployees.forEach((emp) => {
    const dept = emp.department || 'Operasional';
    if (!deptCostMap[dept]) {
      deptCostMap[dept] = { amount: 0, count: 0 };
    }
    deptCostMap[dept].count += 1;
  });
  syncedActivePayrolls.forEach((p) => {
    const emp = activeEmployees.find((e) => e.id === p.employeeId);
    if (!emp) return;
    const dept = emp.department || 'Operasional';
    if (!deptCostMap[dept]) {
      deptCostMap[dept] = { amount: 0, count: 1 };
    }
    deptCostMap[dept].amount += p.takeHomePay;
  });

  // Unified pending approval queue for compact display + toggle
  const unifiedPendingApprovals = React.useMemo(() => {
    type PendingItem =
      | { kind: 'reimbursement'; id: string; data: ReimbursementClaim }
      | { kind: 'leave'; id: string; data: LeaveRequest }
      | { kind: 'overtime'; id: string; data: OvertimeRequest };

    return [
      ...pendingReimbursements.map(
        (r): PendingItem => ({ kind: 'reimbursement', id: `rmb-${r.id}`, data: r })
      ),
      ...pendingLeaves.map(
        (l): PendingItem => ({ kind: 'leave', id: `lv-${l.id}`, data: l })
      ),
      ...pendingOvertimes.map(
        (o): PendingItem => ({ kind: 'overtime', id: `ot-${o.id}`, data: o })
      ),
    ];
  }, [pendingReimbursements, pendingLeaves, pendingOvertimes]);

  const visiblePendingApprovals = React.useMemo(() => {
    return showAllPendingApprovals
      ? unifiedPendingApprovals
      : unifiedPendingApprovals.slice(0, 5);
  }, [unifiedPendingApprovals, showAllPendingApprovals]);

  return (
    <div className="space-y-5 w-full max-w-full overflow-x-hidden">
      {/* Welcome & Payroll Period Banner */}
      <div className="bg-[#141414] bg-cover bg-center rounded-2xl p-6 text-white shadow-xl border border-amber-500/30 relative overflow-hidden">
        {/* Background Logo TGI & Overlay Gelap Transparan bg-black/65 */}
        <img
          src="/assets/aistudio/WhatsApp_Image_2026-11-25_at_09.41.19_a4e57460.jpeg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
        />
        <div className="absolute inset-0 bg-black/65 pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold border border-amber-400/35 backdrop-blur-xs">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                Siklus Penggajian Berjalan: {companyConfig.currentPayrollPeriod}
              </div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/65 text-amber-200 text-xs font-mono font-bold border border-amber-500/35 backdrop-blur-xs">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>{dashLiveClock.compactLabel}</span>
              </div>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white drop-shadow-xs">
              Halo, Tim HR Tas Grosir Import 👋
            </h1>
            <p className="text-xs sm:text-sm text-stone-200 mt-1 max-w-xl drop-shadow-2xs">
              Periode cut-off presensi: Tanggal {companyConfig.cutOffStartDay} s/d{' '}
              {companyConfig.cutOffEndDay}. Jadwal pencairan gaji:{' '}
              <span className="text-amber-300 font-semibold">
                Tanggal {companyConfig.payrollDisbursementDay}{' '}
                {companyConfig.currentPayrollPeriod}
              </span>
              .
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => onNavigateTab('payroll')}
              className="px-3.5 py-2 bg-black/55 hover:bg-black/75 text-amber-200 border border-amber-500/40 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer backdrop-blur-xs"
            >
              <Upload className="w-4 h-4 text-amber-400" />
              Upload Excel / CSV
            </button>
            <button
              onClick={() => onNavigateTab('payroll')}
              className="px-4 py-2 bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-stone-950 font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-amber-500/25 border border-amber-300/50 transition-all cursor-pointer"
            >
              <Calculator className="w-4 h-4" />
              Kelola Payroll Bulan Ini
            </button>
            <button
              onClick={() => onNavigateTab('attendance')}
              className="px-4 py-2 bg-stone-900/85 hover:bg-stone-800 text-stone-100 border border-amber-500/30 rounded-xl text-xs flex items-center gap-2 transition-all cursor-pointer backdrop-blur-xs"
            >
              <CalendarCheck className="w-4 h-4 text-amber-400" />
              Rekap Presensi
            </button>
          </div>
        </div>

        {/* Ambient subtle gold glow background */}
        <div className="absolute right-0 top-0 -mt-12 -mr-12 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
      </div>

      {/* Empty State Banner when Supabase has 0 employees */}
      {employees.length === 0 && (
        <div className="bg-white rounded-2xl border-2 border-dashed border-amber-300 p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3.5 text-center sm:text-left">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0 mx-auto sm:mx-0">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Belum ada data karyawan
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Database Supabase saat ini masih kosong. Tambahkan karyawan baru untuk memulai pengelolaan presensi dan penggajian.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('employees')}
            className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-neutral-950 font-semibold rounded-xl text-xs shadow-md shadow-amber-500/20 border border-amber-300/60 cursor-pointer shrink-0 transition-all"
          >
            + Tambah Karyawan Baru
          </button>
        </div>
      )}

      {/* Top 4 KPI Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Total Take Home Pay */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Estimasi Total Payroll (THP)</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
              {formatRupiah(totalTakeHomePay)}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-xs text-slate-500">
              <span className="text-amber-600 font-semibold flex items-center">
                <TrendingUp className="w-3.5 h-3.5 mr-0.5" /> {syncedActivePayrolls.length} Karyawan
              </span>
              <span>• Bruto {formatRupiah(totalGrossPayroll)}</span>
            </div>
            {totalLateAndAlphaDeductions > 0 && (
              <div className="mt-1 text-[11px] font-semibold text-rose-600">
                Potongan Terlambat/Absen: -{formatRupiah(totalLateAndAlphaDeductions)}
              </div>
            )}
          </div>
        </div>

        {/* Card 2: Karyawan Aktif */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Karyawan Aktif</span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
              {totalEmployees}{' '}
              <span className="text-xs font-normal text-slate-500">orang</span>
            </h3>
            <p className="mt-1.5 text-xs text-slate-500">
              {permanentCount} Tetap • {contractCount} Kontrak • {probationCount} Probation/Harian
            </p>
          </div>
        </div>

        {/* Card 3: Kehadiran Hari Ini */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Kehadiran Hari Ini</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <CalendarCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                {attendanceRate}%
              </h3>
              <span className="text-xs text-slate-500 font-medium">({totalPresent}/{totalEmployees} Hadir)</span>
            </div>
            <div className="flex items-center gap-2 mt-1.5 text-xs">
              <span className="text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded text-[11px] font-semibold">
                {onTimeCount} Tepat Waktu
              </span>
              <span className="text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded text-[11px] font-semibold">
                {lateCount} Terlambat
              </span>
              <span className="text-slate-500 text-[11px]">{sickLeaveCount} Sakit/Cuti</span>
            </div>
          </div>
        </div>

        {/* Card 4: Potongan Pajak & BPJS */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Pajak PPh 21 TER 2026 & BPJS</span>
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
              {formatRupiah(totalPph21 + totalBpjsDeduction)}
            </h3>
            <p className="mt-1.5 text-xs text-slate-500">
              PPh 21: {formatRupiah(totalPph21)} | BPJS: {formatRupiah(totalBpjsDeduction)}
            </p>
          </div>
        </div>
      </div>

      {/* Widget Alert: Contract & Probation Tracker (<= 30 Hari & <= 7 Hari) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-start gap-3">
            <div
              className={`p-2.5 rounded-xl shrink-0 ${
                critical7DaysList.length > 0
                  ? 'bg-rose-100 text-rose-600'
                  : warning30DaysList.length > 0
                  ? 'bg-amber-100 text-amber-600'
                  : 'bg-indigo-50 text-indigo-600'
              }`}
            >
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-sm sm:text-base text-slate-900">
                  Contract &amp; Probation Tracker (Pemantauan Kontrak PKWT &amp; Masa Percobaan)
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                  ≤ 7 Hari: {critical7DaysList.length} Staf
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                  ≤ 30 Hari: {warning30DaysList.length} Staf
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Peringatan otomatis kontrak kerja (<code className="font-mono">contract_end_date</code>) &amp; masa percobaan (<code className="font-mono">probation_end_date</code>) sesuai zona waktu WIB (Asia/Jakarta).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ALL_ALERTS', label: `Alert ≤ 30 Hari (${warning30DaysList.length})` },
                { id: 'LE_7', label: `Kritis ≤ 7 Hari (${critical7DaysList.length})` },
                { id: 'ALL', label: `Semua Kontrak/Probation (${contractEmployeesInfo.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setTrackerFilter(tab.id);
                  setShowAllTrackerItems(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  trackerFilter === tab.id
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {trackerToast && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-amber-600 shrink-0" />
              {trackerToast}
            </span>
            <button
              type="button"
              onClick={() => setTrackerToast(null)}
              className="text-amber-700 font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {filteredTrackerItems.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 text-slate-600">
              <CheckCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                {trackerFilter === 'LE_7'
                  ? 'Tidak ada kontrak PKWT atau masa probation kritis dalam ≤ 7 hari ke depan.'
                  : trackerFilter === 'ALL'
                  ? 'Tidak ada karyawan berstatus kontrak (PKWT) atau probation saat ini.'
                  : 'Tidak ada kontrak PKWT atau masa probation yang berakhir dalam ≤ 30 hari ke depan.'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('employees')}
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 font-bold text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
            >
              Atur Tanggal Kontrak / Probation di Data Karyawan →
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div
              className={`grid grid-cols-1 md:grid-cols-2 gap-3 ${
                showAllTrackerItems && filteredTrackerItems.length > 6
                  ? 'max-h-[380px] overflow-y-auto pr-1'
                  : ''
              }`}
            >
              {visibleTrackerItems.map(({ emp, tracker }) => {
                const isCrit = tracker.isWithin7Days || tracker.isExpired;
                const isWarn = tracker.isWithin30Days;
                return (
                  <div
                    key={emp.id}
                    className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 ${
                      isCrit
                        ? 'bg-rose-50/70 border-rose-200'
                        : isWarn
                        ? 'bg-amber-50/70 border-amber-200'
                        : 'bg-slate-50/80 border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={emp.avatarUrl}
                          alt={emp.fullName}
                          className="w-9 h-9 rounded-full object-cover border border-white shadow-2xs shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-xs text-slate-900 truncate">
                              {emp.fullName}
                            </span>
                            <span className="font-mono text-[10px] text-slate-500">
                              ({emp.nik})
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 truncate">
                            {emp.role} • {emp.department} ({emp.employmentStatus})
                          </p>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${tracker.badgeClass}`}
                      >
                        {tracker.badgeText}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] bg-white/80 p-2.5 rounded-lg border border-slate-200/70 tabular-nums">
                      <div>
                        <span className="text-slate-500 block text-[10px]">
                          Akhir Kontrak (contract_end_date):
                        </span>
                        <span className="font-mono font-bold text-slate-800">
                          {tracker.contractEndDate
                            ? formatIndoDate(tracker.contractEndDate)
                            : '-'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">
                          Akhir Probation (probation_end_date):
                        </span>
                        <span className="font-mono font-bold text-slate-800">
                          {tracker.probationEndDate
                            ? formatIndoDate(tracker.probationEndDate)
                            : '-'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenExtendModal(emp)}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
                        >
                          <Calendar className="w-3 h-3" />
                          <span>Perpanjang Kontrak</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConvertToPkwtt(emp)}
                          className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-neutral-950 font-bold text-[11px] inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
                        >
                          <CheckCircle className="w-3 h-3" />
                          <span>Ubah ke PKWTT</span>
                        </button>
                      </div>

                      <a
                        href={getContractReminderWhatsAppUrl(
                          emp,
                          tracker.daysRemaining,
                          companyConfig.companyName
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-neutral-950 font-bold text-[10px] inline-flex items-center gap-1 transition-colors"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>WA</span>
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredTrackerItems.length > 6 && (
              <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
                <span className="text-[11px] text-slate-500 tabular-nums">
                  Menampilkan {visibleTrackerItems.length} dari {filteredTrackerItems.length} data kontrak/probation
                </span>
                <button
                  type="button"
                  onClick={() => setShowAllTrackerItems((prev) => !prev)}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer whitespace-nowrap"
                >
                  {showAllTrackerItems
                    ? 'Tampilkan Lebih Ringkas'
                    : `Lihat Semua (${filteredTrackerItems.length})`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Widget Ringkas: Top 5 Karyawan Terajin & Disiplin (Real-Time Supabase) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-neutral-950 to-stone-900 text-amber-400 border border-amber-500/40 shadow-sm shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-sm sm:text-base text-slate-900">
                  Top 5 Karyawan Terajin &amp; Disiplin ({companyConfig.currentPayrollPeriod})
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-neutral-950 text-amber-300 border border-amber-500/40">
                  Cut-Off{' '}
                  {formatCutOffPeriodRange(
                    companyConfig.currentPayrollPeriod,
                    companyConfig.cutOffStartDay || 26,
                    companyConfig.cutOffEndDay || 25
                  )}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Peringkat kehadiran real-time dari Supabase: 0 Alpha &amp; 0 Menit Terlambat di urutan teratas, diurutkan menurut total jam hadir &amp; rata-rata jam masuk paling pagi.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateTab('reports')}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-neutral-950 font-extrabold text-xs inline-flex items-center gap-1 shadow-2xs cursor-pointer"
            >
              <span>Tabel Peringkat Lengkap</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {top5DisciplineList.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200/80">
            Belum ada data karyawan aktif pada periode cut-off ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {top5DisciplineList.map((row) => {
              const isFirst = row.rank === 1;
              return (
                <div
                  key={row.employeeId}
                  className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 transition-all ${
                    isFirst
                      ? 'bg-gradient-to-br from-neutral-950 via-stone-900 to-neutral-900 text-white border-amber-500/50 shadow-md'
                      : 'bg-slate-50/90 border-slate-200 hover:border-amber-400/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-black ${
                        isFirst
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-neutral-950'
                          : row.rank <= 3
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : 'bg-white text-slate-700 border border-slate-300'
                      }`}
                    >
                      <Trophy className="w-3 h-3" />#{row.rank}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                        isFirst
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/35'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      <MapPin className="w-2.5 h-2.5" />
                      {row.branchDisplayLabel}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <img
                      src={row.employee.avatarUrl}
                      alt={row.fullName}
                      className={`w-10 h-10 rounded-full object-cover border shrink-0 ${
                        isFirst ? 'border-amber-400 ring-2 ring-amber-400/30' : 'border-white shadow-2xs'
                      }`}
                    />
                    <div className="min-w-0">
                      <p
                        className={`font-bold text-xs truncate ${
                          isFirst ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {row.fullName}
                      </p>
                      <p
                        className={`text-[11px] truncate ${
                          isFirst ? 'text-amber-300/90' : 'text-slate-500'
                        }`}
                      >
                        {row.role}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={isFirst ? 'text-stone-300' : 'text-slate-500'}>
                        Hadir: <strong>{row.presentDaysCount}/{row.requiredWorkDays} Hr</strong>
                      </span>
                      <span
                        className={`font-mono font-extrabold ${
                          isFirst ? 'text-amber-400' : 'text-slate-900'
                        }`}
                      >
                        {row.attendancePercentage}%
                      </span>
                    </div>
                    <div
                      className={`w-full h-1.5 rounded-full overflow-hidden ${
                        isFirst ? 'bg-neutral-800' : 'bg-slate-200'
                      }`}
                    >
                      <div
                        className={`h-full rounded-full ${
                          row.badgeCategory === 'teladan'
                            ? 'bg-gradient-to-r from-amber-400 to-yellow-500'
                            : row.badgeCategory === 'cukup_disiplin'
                            ? 'bg-amber-400'
                            : 'bg-rose-500'
                        }`}
                        style={{
                          width: `${Math.max(5, Math.min(100, row.attendancePercentage))}%`,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] pt-0.5">
                      <span className={isFirst ? 'text-stone-300' : 'text-slate-600'}>
                        Alpha: <strong>{row.alphaDaysCount} Hr</strong> • Telat:{' '}
                        <strong>{row.totalLateMinutes}m</strong>
                      </span>
                      {row.avgCheckInTimeLabel !== '-' && (
                        <span className={isFirst ? 'text-amber-300 font-semibold' : 'text-amber-800 font-semibold'}>
                          {row.avgCheckInTimeLabel.replace(' WIB', '')}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-1">
                    {row.badgeCategory === 'teladan' && (
                      <span
                        className={`w-full inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg text-[10px] font-extrabold border ${
                          isFirst
                            ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                            : 'bg-neutral-950 text-amber-300 border-amber-500/40'
                        }`}
                      >
                        <Sparkles className="w-3 h-3 text-amber-400" />
                        <span>Teladan / 100% Disiplin</span>
                      </span>
                    )}
                    {row.badgeCategory === 'cukup_disiplin' && (
                      <span className="w-full inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-extrabold">
                        <span>Cukup Disiplin</span>
                      </span>
                    )}
                    {row.badgeCategory === 'perlu_evaluasi' && (
                      <span className="w-full inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-extrabold">
                        <span>Perlu Evaluasi / SP</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Visualisasi Tren Total Biaya Gaji Bulanan (Recharts 6 Bulan Terakhir) */}
      <PayrollTrendChart
        currentPayrolls={syncedActivePayrolls}
        employees={employees}
        companyConfig={companyConfig}
        onNavigatePayroll={() => onNavigateTab('payroll')}
      />

      {/* Pengingat & Agenda HR (Ringkas: Ulang Tahun Bulan Berjalan & Kontrak ≤ 30 Hari) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600 shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">Pengingat &amp; Agenda HR</h3>
              <p className="text-[11px] text-slate-500">
                Ulang tahun bulan {currentMonthName} &amp; kontrak berakhir dalam ≤ 30 hari ke depan
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-[11px] text-amber-900 shrink-0">
            <CheckCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>
              <strong>PPh 21 Coretax:</strong> Batas lapor SPT Masa tgl 20 bulan berikutnya
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          {/* Sub-panel 1: Ulang Tahun Bulan Berjalan */}
          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 flex flex-col justify-between gap-2.5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Gift className="w-4 h-4 text-pink-500 shrink-0" />
                  <span className="font-bold text-xs text-slate-800">
                    Ulang Tahun Bulan {currentMonthName}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-600 tabular-nums">
                    {currentMonthBirthdays.length} Staf
                  </span>
                </div>
                {currentMonthBirthdays.length > 5 && (
                  <button
                    type="button"
                    onClick={() => setShowAllMonthBirthdays((prev) => !prev)}
                    className="text-[11px] font-semibold text-amber-700 hover:text-amber-800 cursor-pointer whitespace-nowrap"
                  >
                    {showAllMonthBirthdays
                      ? 'Ringkas'
                      : `Lihat Semua (${currentMonthBirthdays.length})`}
                  </button>
                )}
              </div>

              {currentMonthBirthdays.length === 0 ? (
                <p className="text-[11px] text-slate-500 py-3 px-3 bg-white/80 rounded-lg border border-dashed border-slate-200">
                  Tidak ada karyawan aktif yang berulang tahun pada bulan {currentMonthName}.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                  {visibleMonthBirthdays.map((b) => {
                    const isToday = b.day === todayJakartaDay;
                    return (
                      <div
                        key={b.emp.id}
                        className={`flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg border text-xs ${
                          isToday
                            ? 'bg-pink-50/80 border-pink-200'
                            : 'bg-white border-slate-200/70'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={b.emp.avatarUrl}
                            alt={b.emp.fullName}
                            className="w-6 h-6 rounded-full object-cover shrink-0 border border-slate-200"
                          />
                          <div className="min-w-0">
                            <span className="font-semibold text-slate-900 truncate block leading-tight">
                              {b.emp.fullName}
                            </span>
                            <span className="text-[10px] text-slate-500 truncate block">
                              {b.emp.department || 'Operasional'} • {b.emp.role}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-bold shrink-0 tabular-nums ${
                            isToday
                              ? 'bg-pink-600 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {isToday ? `Hari Ini (${b.monthLabel})` : b.monthLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Sub-panel 2: Kontrak Berakhir <= 30 Hari */}
          <div
            className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${
              warning30DaysList.length > 0
                ? 'bg-amber-50/50 border-amber-200/90'
                : 'bg-slate-50/80 border-slate-200/80'
            }`}
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileCheck2
                    className={`w-4 h-4 shrink-0 ${
                      warning30DaysList.length > 0 ? 'text-amber-600' : 'text-indigo-600'
                    }`}
                  />
                  <span
                    className={`font-bold text-xs ${
                      warning30DaysList.length > 0 ? 'text-amber-950' : 'text-slate-800'
                    }`}
                  >
                    Kontrak Berakhir ≤ 30 Hari
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-700 tabular-nums">
                    {warning30DaysList.length} Staf
                  </span>
                </div>
                {warning30DaysList.length > 5 && (
                  <button
                    type="button"
                    onClick={() => setShowAllExpiringContracts((prev) => !prev)}
                    className="text-[11px] font-semibold text-amber-700 hover:text-amber-800 cursor-pointer whitespace-nowrap"
                  >
                    {showAllExpiringContracts
                      ? 'Ringkas'
                      : `Lihat Semua (${warning30DaysList.length})`}
                  </button>
                )}
              </div>

              {warning30DaysList.length === 0 ? (
                <p className="text-[11px] text-slate-500 py-3 px-3 bg-white/80 rounded-lg border border-dashed border-slate-200">
                  Tidak ada kontrak PKWT atau masa probation yang berakhir dalam ≤ 30 hari ke depan.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                  {visibleExpiringContracts.map(({ emp, info, tracker }) => {
                    const effectiveEnd =
                      tracker.contractEndDate || tracker.probationEndDate || info.endDate;
                    const effectiveDays =
                      tracker.daysRemaining !== null ? tracker.daysRemaining : info.daysRemaining;
                    return (
                      <div
                        key={emp.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-white border border-slate-200/80 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-slate-900 truncate">
                              {emp.fullName}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400 shrink-0">
                              ({emp.nik})
                            </span>
                          </div>
                          <span className="font-mono text-[10px] text-slate-600 tabular-nums block">
                            s/d {formatIndoDate(effectiveEnd)} • {tracker.badgeText || info.badgeText}
                          </span>
                        </div>
                        <a
                          href={getContractReminderWhatsAppUrl(
                            emp,
                            effectiveDays,
                            companyConfig.companyName
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-neutral-950 font-bold text-[10px] inline-flex items-center gap-1 shadow-2xs transition-colors shrink-0 whitespace-nowrap"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>WA</span>
                        </a>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Metrics: 2-Column Desktop Grid (Persetujuan, Log Presensi, Distribusi Gaji, KPI Departemen) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Card 1: Persetujuan Perlu Tindakan */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between min-w-0">
          <div className="flex flex-col flex-1 min-h-0">
            <div className="flex items-center justify-between gap-2 mb-3.5 pb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="font-bold text-sm text-slate-900 truncate">
                  Persetujuan Perlu Tindakan
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums shrink-0 ${
                    totalPendingActions > 0
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {totalPendingActions}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('leave')}
                className="text-xs text-amber-600 hover:text-amber-700 font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                Kelola Semua <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {totalPendingActions === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <CheckCircle className="w-7 h-7 text-amber-500 mb-2" />
                <p className="text-xs font-semibold text-slate-700">Semua pengajuan telah diproses!</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Tidak ada klaim cuti, lembur, atau reimbursement yang menunggu persetujuan.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                {visiblePendingApprovals.map((item) => {
                  if (item.kind === 'reimbursement') {
                    const rmb = item.data;
                    const emp = employees.find((e) => e.id === rmb.employeeId);
                    return (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl border border-rose-200/80 bg-rose-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <img
                            src={emp?.avatarUrl}
                            alt={emp?.fullName}
                            className="w-7 h-7 rounded-full object-cover shrink-0 mt-0.5"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold text-slate-900 truncate">
                                {emp?.fullName}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-semibold text-[10px]">
                                Reimbursement: {rmb.category}
                              </span>
                            </div>
                            <p className="text-slate-600 mt-0.5 tabular-nums">
                              <strong className="text-rose-900">{formatRupiah(rmb.amount)}</strong> •{' '}
                              {formatIndoDate(rmb.date)}
                            </p>
                            <p className="text-slate-500 text-[11px] truncate">"{rmb.description}"</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigateTab('reimbursement')}
                          className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg text-[11px] shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1 self-end sm:self-center shrink-0 whitespace-nowrap"
                        >
                          <Receipt className="w-3 h-3" />
                          <span>Periksa &amp; ACC</span>
                        </button>
                      </div>
                    );
                  }

                  if (item.kind === 'leave') {
                    const leave = item.data;
                    const emp = employees.find((e) => e.id === leave.employeeId);
                    return (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl border border-amber-200/80 bg-amber-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <img
                            src={emp?.avatarUrl}
                            alt={emp?.fullName}
                            className="w-7 h-7 rounded-full object-cover shrink-0 mt-0.5"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold text-slate-900 truncate">
                                {emp?.fullName}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold text-[10px]">
                                {leave.type}
                              </span>
                              {leave.attachmentUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewLeaveAttachment({
                                      title: `Bukti Pendukung Cuti / Izin — ${leave.type}`,
                                      subtitle: `${emp?.fullName || 'Karyawan'} • ${formatIndoDate(
                                        leave.startDate
                                      )} s/d ${formatIndoDate(leave.endDate)}`,
                                      imageUrl: leave.attachmentUrl!,
                                      fileName: leave.attachmentName || `Bukti-Cuti-${leave.id}.jpg`,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-100 hover:bg-indigo-200 text-indigo-800 font-bold text-[10px] cursor-pointer"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>Bukti</span>
                                </button>
                              )}
                            </div>
                            <p className="text-slate-600 mt-0.5 tabular-nums">
                              {formatIndoDate(leave.startDate)} s/d {formatIndoDate(leave.endDate)} (
                              {leave.totalDays} Hr)
                            </p>
                            <p className="text-slate-500 text-[11px] italic truncate">"{leave.reason}"</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                          <button
                            type="button"
                            onClick={() => onApproveLeave(leave.id)}
                            className="px-2.5 py-1.5 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-neutral-950 font-semibold rounded-lg text-[11px] shadow-xs transition-colors cursor-pointer"
                          >
                            Setujui
                          </button>
                          <button
                            type="button"
                            onClick={() => onRejectLeave(leave.id)}
                            className="px-2 py-1.5 bg-white hover:bg-rose-50 text-rose-600 border border-slate-300 rounded-lg text-[11px] transition-colors cursor-pointer"
                          >
                            Tolak
                          </button>
                        </div>
                      </div>
                    );
                  }

                  const ot = item.data;
                  const emp = employees.find((e) => e.id === ot.employeeId);
                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl border border-indigo-200/80 bg-indigo-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <img
                          src={emp?.avatarUrl}
                          alt={emp?.fullName}
                          className="w-7 h-7 rounded-full object-cover shrink-0 mt-0.5"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-slate-900 truncate">
                              {emp?.fullName}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 font-semibold text-[10px]">
                              Lembur ({ot.hours} Jam)
                            </span>
                          </div>
                          <p className="text-slate-600 mt-0.5 tabular-nums">
                            {formatIndoDate(ot.date)} •{' '}
                            <strong className="text-indigo-900">
                              {formatRupiah(ot.calculatedPay)}
                            </strong>
                          </p>
                          <p className="text-slate-500 text-[11px] italic truncate">
                            "{ot.taskDescription}"
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                        <button
                          type="button"
                          onClick={() => onApproveOvertime(ot.id)}
                          className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg text-[11px] shadow-xs transition-colors cursor-pointer"
                        >
                          Setujui
                        </button>
                        <button
                          type="button"
                          onClick={() => onRejectOvertime(ot.id)}
                          className="px-2 py-1.5 bg-white hover:bg-rose-50 text-rose-600 border border-slate-300 rounded-lg text-[11px] transition-colors cursor-pointer"
                        >
                          Tolak
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {unifiedPendingApprovals.length > 5 && (
            <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 text-xs">
              <span className="text-[11px] text-slate-500 tabular-nums">
                Menampilkan {visiblePendingApprovals.length} dari {unifiedPendingApprovals.length} pengajuan
              </span>
              <button
                type="button"
                onClick={() => setShowAllPendingApprovals((prev) => !prev)}
                className="text-xs font-semibold text-amber-700 hover:text-amber-800 cursor-pointer whitespace-nowrap"
              >
                {showAllPendingApprovals
                  ? 'Tampilkan Lebih Ringkas'
                  : `Lihat Semua (${unifiedPendingApprovals.length})`}
              </button>
            </div>
          )}
        </div>

        {/* Card 2: Log Presensi Hari Ini */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col min-w-0">
          <div className="flex items-center justify-between gap-2 mb-3.5 pb-2.5 border-b border-slate-100">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-slate-900 truncate">Log Presensi Hari Ini</h3>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-bold tabular-nums shrink-0">
                  {validAttendances.length} Log
                </span>
              </div>
              <p className="text-[11px] text-slate-500">Live monitoring absensi kantor &amp; WFH</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('attendance')}
              className="text-xs text-amber-600 hover:text-amber-700 font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              Detail Absensi <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {validAttendances.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <Clock className="w-7 h-7 text-slate-400 mb-2" />
              <p className="text-xs font-semibold text-slate-700">Belum ada log presensi hari ini</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Data absensi wajah/GPS karyawan hari ini akan muncul otomatis di sini.
              </p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto max-h-[340px] overflow-y-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 sticky top-0 z-10">
                  <tr>
                    <th className="py-2 px-2.5">Karyawan</th>
                    <th className="py-2 px-2">Masuk / Pulang</th>
                    <th className="py-2 px-2">Status</th>
                    <th className="py-2 px-2 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {validAttendances.slice(0, 10).map((att) => {
                    const emp = employees.find((e) => e.id === att.employeeId);
                    return (
                      <tr key={att.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2 px-2.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src={emp?.avatarUrl}
                              alt={emp?.fullName}
                              className="w-6 h-6 rounded-full object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <span className="font-semibold text-slate-800 block truncate max-w-[140px]">
                                {emp?.fullName}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono tabular-nums">
                                {formatIndoDate(att.date)}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-2 px-2 font-mono text-[11px] text-slate-700 whitespace-nowrap tabular-nums">
                          {att.checkIn} <span className="text-slate-400">/</span> {att.checkOut || '-'}
                        </td>
                        <td className="py-2 px-2">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap ${
                              att.status === 'Hadir Tepat Waktu'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                                : att.status === 'Terlambat'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {att.status === 'Hadir Tepat Waktu' ? 'Tepat Waktu' : att.status}
                            {att.lateMinutes > 0 ? ` (${att.lateMinutes}m)` : ''}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenDashEditAtt(att)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-semibold text-[10px] cursor-pointer"
                              title="Edit Jam Masuk/Pulang atau Status Absensi"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span className="hidden xl:inline">Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingDashAtt(att)}
                              className="inline-flex items-center gap-1 px-1.5 py-1 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-[10px] cursor-pointer"
                              title="Hapus Log Presensi"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Card 3: Distribusi & Beban Gaji Departemen */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h3 className="font-bold text-sm text-slate-900">
              Distribusi &amp; Beban Gaji Departemen
            </h3>
            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap shrink-0 tabular-nums">
              {Object.keys(deptCostMap).length} Departemen Aktif
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mb-3.5 pb-2.5 border-b border-slate-100">
            Departemen dengan karyawan aktif beserta estimasi total THP periode berjalan
          </p>

          {Object.entries(deptCostMap).filter(([, info]) => info.count > 0).length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-center py-6 text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              Belum ada departemen dengan karyawan aktif.
            </div>
          ) : (
            <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
              {Object.entries(deptCostMap)
                .filter(([, info]) => info.count > 0)
                .sort((a, b) => b[1].amount - a[1].amount)
                .map(([dept, info]) => {
                  const percentage =
                    totalTakeHomePay > 0
                      ? Math.round((info.amount / totalTakeHomePay) * 100)
                      : 0;
                  return (
                    <div key={dept} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-slate-700 truncate">
                          {dept}{' '}
                          <span className="text-[11px] text-amber-700 font-semibold tabular-nums">
                            ({info.count} staf)
                          </span>
                        </span>
                        <span className="font-semibold text-slate-900 tabular-nums shrink-0">
                          {formatRupiah(info.amount)}
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-amber-600 h-full rounded-full transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-slate-400 block text-right tabular-nums">
                        {percentage}% dari total payroll ({info.count} dari {totalEmployees} karyawan)
                      </span>
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        {/* Card 4: Kinerja KPI Departemen */}
        <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-900 rounded-2xl p-5 shadow-xs text-white border border-indigo-900/40 flex flex-col justify-between gap-4 min-w-0">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 shrink-0">
                  <Target className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-white truncate">Kinerja KPI Departemen</h3>
                  <span className="text-[11px] text-slate-400 block">
                    {activeKpiSummary.activeDeptCount} Departemen Aktif • Q4 2026
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 whitespace-nowrap shrink-0 tabular-nums">
                Grade {activeKpiSummary.avgGrade} ({activeKpiSummary.avgScore}%)
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {activeKpiSummary.activeDeptCount > 0
                ? `Kinerja ${activeKpiSummary.activeDeptCount} departemen aktif (${activeKpiSummary.activeDeptNames}) melampaui target minimum standar perusahaan (90%).`
                : 'Belum ada departemen dengan karyawan aktif.'}
            </p>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-slate-400 block mb-0.5">Departemen Terbaik:</span>
                <span className="font-bold text-amber-400 truncate block tabular-nums">
                  {activeKpiSummary.topDept
                    ? `${activeKpiSummary.topDept.department} (${activeKpiSummary.topDept.score}%)`
                    : '-'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-slate-400 block mb-0.5">Total Metrik Aktif:</span>
                <span className="font-bold text-white block tabular-nums">
                  {activeKpiSummary.totalIndicators} Indikator ({activeKpiSummary.activeDeptCount} Divisi)
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('kpi_performance')}
            className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-neutral-950 font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <span>Buka Analisis KPI Departemen Aktif</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Visual Analytics & Diagram Demografi Karyawan */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <PieIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-800">
                Statistik &amp; Diagram Demografi Karyawan (Pria, Wanita &amp; Jabatan)
              </h3>
              <p className="text-xs text-slate-500">
                Analisis komposisi gender, perbandingan jenis kelamin, dan distribusi posisi kerja Tas Grosir Import.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('employees')}
            className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold flex items-center gap-1 cursor-pointer"
          >
            Kelola Data Karyawan <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <EmployeeDemographicsCharts
          employees={employees}
          onSelectRole={() => onNavigateTab('employees')}
          onSelectDepartment={() => onNavigateTab('employees')}
        />
      </div>

      {/* Modal Pratinjau Bukti Cuti dari Dashboard */}
      {previewLeaveAttachment && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 space-y-3.5">
            <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-slate-100">
              <div>
                <h4 className="font-bold text-slate-900 text-sm">{previewLeaveAttachment.title}</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">{previewLeaveAttachment.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewLeaveAttachment(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="rounded-xl overflow-hidden bg-slate-900 border border-slate-200 flex items-center justify-center max-h-[65vh]">
              <img
                src={previewLeaveAttachment.imageUrl}
                alt={previewLeaveAttachment.title}
                className="w-full max-h-[62vh] object-contain"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <a
                href={previewLeaveAttachment.imageUrl}
                download={previewLeaveAttachment.fileName || 'Bukti-Cuti.jpg'}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-neutral-950 font-semibold rounded-xl transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Bukti</span>
              </a>
              <button
                type="button"
                onClick={() => setPreviewLeaveAttachment(null)}
                className="px-4 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-900 text-white rounded-xl cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit Jam/Status Log Presensi dari Dashboard */}
      {editingDashAtt && (() => {
        const editEmp = employees.find((e) => e.id === editingDashAtt.employeeId);
        const editShift = getEmployeeShift(editEmp, companyConfig.workShifts);
        const isNonPresent =
          dashAttStatusMode === 'Izin' ||
          dashAttStatusMode === 'Sakit' ||
          dashAttStatusMode === 'Cuti' ||
          dashAttStatusMode === 'Alpa';
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-xs">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Edit Jam &amp; Status Log Presensi
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    {editEmp?.fullName} • {formatIndoDate(editingDashAtt.date)} ({editShift.code})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingDashAtt(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveDashEditAtt} className="space-y-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Status Absensi</label>
                  <select
                    value={dashAttStatusMode}
                    onChange={(e) => setDashAttStatusMode(e.target.value as any)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900"
                  >
                    <option value="AUTO_SHIFT">Otomatis Evaluasi Shift</option>
                    <option value="Hadir Tepat Waktu">Hadir Tepat Waktu (Manual)</option>
                    <option value="Terlambat">Terlambat (Manual)</option>
                    <option value="Izin">Izin</option>
                    <option value="Sakit">Sakit</option>
                    <option value="Cuti">Cuti</option>
                    <option value="Alpa">Alpa / Mangkir</option>
                  </select>
                </div>

                {!isNonPresent && (
                  <div className="grid grid-cols-2 gap-3 p-3 bg-indigo-50/50 border border-indigo-200 rounded-xl">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Jam Masuk</label>
                      <input
                        type="time"
                        value={dashAttCheckIn}
                        onChange={(e) => setDashAttCheckIn(e.target.value)}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-bold text-slate-700">Jam Pulang</label>
                        <button
                          type="button"
                          onClick={() => {
                            setDashAttHasCheckOut(true);
                            setDashAttCheckOut(editShift.checkOutTime);
                          }}
                          className="text-[10px] font-bold text-amber-700 hover:underline cursor-pointer"
                        >
                          Isi {editShift.checkOutTime}
                        </button>
                      </div>
                      <input
                        type="time"
                        disabled={!dashAttHasCheckOut}
                        value={dashAttCheckOut}
                        onChange={(e) => setDashAttCheckOut(e.target.value)}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono font-bold"
                      />
                      <label className="inline-flex items-center gap-1 mt-1 text-[10px] text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={dashAttHasCheckOut}
                          onChange={(e) => setDashAttHasCheckOut(e.target.checked)}
                        />
                        <span>Sudah Check-Out</span>
                      </label>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Catatan</label>
                  <input
                    type="text"
                    value={dashAttNotes}
                    onChange={(e) => setDashAttNotes(e.target.value)}
                    placeholder="Catatan koreksi admin..."
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingDashAtt(null)}
                    className="px-3.5 py-2 border border-slate-300 rounded-xl font-semibold text-slate-700 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold cursor-pointer"
                  >
                    Simpan Perubahan
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Modal Konfirmasi Hapus Log Presensi dari Dashboard */}
      {deletingDashAtt && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 text-xs space-y-3">
            <h4 className="text-sm font-bold text-slate-900">Hapus Log Presensi Ini?</h4>
            <p className="text-slate-600">
              Log presensi tanggal <strong>{formatIndoDate(deletingDashAtt.date)}</strong> akan dihapus permanen.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingDashAtt(null)}
                className="px-3.5 py-1.5 border border-slate-300 rounded-xl font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteAttendance?.(
                    deletingDashAtt.id,
                    deletingDashAtt.employeeId,
                    deletingDashAtt.date
                  );
                  setDeletingDashAtt(null);
                }}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold cursor-pointer"
              >
                Ya, Hapus Log
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Aksi Cepat: Perpanjang Kontrak Karyawan */}
      {extendingEmp && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 text-xs space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Perpanjang Masa Kontrak Kerja (PKWT)
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {extendingEmp.fullName} ({extendingEmp.nik}) • {extendingEmp.department}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExtendingEmp(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmExtendContract} className="space-y-3.5">
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Pilih Durasi Perpanjangan Cepat:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { months: 3, days: 90, label: '+3 Bulan' },
                    { months: 6, days: 180, label: '+6 Bulan' },
                    { months: 12, days: 365, label: '+1 Tahun' },
                  ].map((preset) => (
                    <button
                      key={preset.months}
                      type="button"
                      onClick={() => {
                        const todayWib = getJakartaDateString();
                        const currentEnd =
                          extendingEmp.contractEndDate ||
                          extendingEmp.contract_end_date ||
                          extendingEmp.probationEndDate ||
                          extendingEmp.probation_end_date ||
                          todayWib;
                        const baseDate = currentEnd >= todayWib ? currentEnd : todayWib;
                        setExtendMonthsPreset(preset.months);
                        setExtendTargetDate(addDaysToDateString(baseDate, preset.days));
                      }}
                      className={`py-2 px-3 rounded-xl font-bold border transition-all cursor-pointer ${
                        extendMonthsPreset === preset.months
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tanggal Berakhir Kontrak Baru (<code className="font-mono">contract_end_date</code>):
                </label>
                <input
                  type="date"
                  required
                  value={extendTargetDate}
                  onChange={(e) => setExtendTargetDate(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50 font-mono font-bold text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setExtendingEmp(null)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 font-semibold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                >
                  Simpan Perpanjangan Kontrak
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

