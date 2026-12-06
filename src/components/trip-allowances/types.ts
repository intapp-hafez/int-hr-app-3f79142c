export type TripApprovalStatus = "pending" | "approved" | "rejected" | "adjusted" | "paid";

export type TripAllowanceRecord = {
  id: string;
  tripCode: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  position: string;
  department: string;
  governorate: string;
  projectSite: string;
  startDate: string;
  endDate: string;
  attendanceDate: string;
  checkInTime: string;
  checkOutTime: string;
  checkInCoords: [number, number];
  checkOutCoords: [number, number];
  gpsAccuracyMeters: number;
  gpsVerified: boolean;
  tripDays: number;
  dailyRateEgp: number;
  totalEgp: number;
  status: TripApprovalStatus;
  rejectionReason?: string;
  createdOn: string;
  auditHistory: {
    title: string;
    subtitle: string;
    time: string;
    tone: "blue" | "green" | "amber" | "red";
  }[];
};

export type EmployeeTripSummaryRow = {
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  position: string;
  days: number;
  rateEgp: number;
  totalEgp: number;
  status: TripApprovalStatus;
};

export type TripAllowanceRulesState = {
  autoDetectionEnabled: boolean;
  excludedGovernorates: string[];
  eligiblePositions: string[];
  positionRates: Record<string, number>;
  locationSpecificRateEnabled: boolean;
  maxDailyAllowance: number;
  minWorkingHours: number;
  weekendAllowanceEnabled: boolean;
  publicHolidayAllowanceEnabled: boolean;
  approvalRequirement: "mandatory" | "optional";
  payrollIntegrationEnabled: boolean;
  effectiveDate: string;
};

export const DEFAULT_TRIP_RULES: TripAllowanceRulesState = {
  autoDetectionEnabled: true,
  excludedGovernorates: ["Cairo", "Giza"],
  // Position ids come from the Positions page; rates are keyed by position id.
  eligiblePositions: [],
  positionRates: {},
  locationSpecificRateEnabled: true,
  maxDailyAllowance: 1000,
  minWorkingHours: 8,
  weekendAllowanceEnabled: true,
  publicHolidayAllowanceEnabled: true,
  approvalRequirement: "mandatory",
  payrollIntegrationEnabled: true,
  effectiveDate: "2026-12-01",
};

export type TripLookups = {
  positions: { id: string; nameEn: string; nameAr: string }[];
  locations: { id: string; name: string; radius: number }[];
  policies: { locationId: string; positionId: string; rate: number }[];
};

export const EMPTY_TRIP_LOOKUPS: TripLookups = { positions: [], locations: [], policies: [] };

export const INITIAL_TRIP_RECORDS: TripAllowanceRecord[] = [
  {
    id: "trp-1",
    tripCode: "TRP-2026-01258",
    employeeId: "emp-1",
    employeeName: "Ahmed Mohamed",
    employeeCode: "EMP-00125",
    position: "Engineer",
    department: "Engineering Department",
    governorate: "Alexandria",
    projectSite: "Infrastructure Project – Phase 2",
    startDate: "2026-12-01",
    endDate: "2026-12-08",
    attendanceDate: "06 December 2026",
    checkInTime: "08:00 AM",
    checkOutTime: "05:00 PM",
    checkInCoords: [31.2156, 29.9553],
    checkOutCoords: [31.2148, 29.9571],
    gpsAccuracyMeters: 8,
    gpsVerified: true,
    tripDays: 8,
    dailyRateEgp: 450,
    totalEgp: 3600,
    status: "pending",
    createdOn: "06 Dec 2026, 05:10 PM",
    auditHistory: [
      { title: "Trip record created (Pending)", subtitle: "Auto-generated from GPS check-in", time: "01 Dec 2026 · 08:05 AM", tone: "amber" },
      { title: "Location verified", subtitle: "Alexandria – GPS matched (±8 meters)", time: "01 Dec 2026 · 08:07 AM", tone: "green" },
      { title: "Trip days calculated", subtitle: "8 days × 450 EGP = 3,600 EGP", time: "08 Dec 2026 · 05:02 PM", tone: "blue" },
    ],
  },
  {
    id: "trp-2",
    tripCode: "TRP-2026-01259",
    employeeId: "emp-2",
    employeeName: "Mohamed Ali",
    employeeCode: "EMP-00098",
    position: "Driver",
    department: "Fleet & Logistics",
    governorate: "Suez",
    projectSite: "Logistics Support",
    startDate: "2026-12-01",
    endDate: "2026-12-12",
    attendanceDate: "06 December 2026",
    checkInTime: "07:45 AM",
    checkOutTime: "04:50 PM",
    checkInCoords: [29.9668, 32.5498],
    checkOutCoords: [29.9681, 32.5512],
    gpsAccuracyMeters: 6,
    gpsVerified: true,
    tripDays: 12,
    dailyRateEgp: 250,
    totalEgp: 3000,
    status: "pending",
    createdOn: "06 Dec 2026, 04:55 PM",
    auditHistory: [
      { title: "Trip record created (Pending)", subtitle: "Auto-generated from GPS check-in", time: "01 Dec 2026 · 07:46 AM", tone: "amber" },
      { title: "Location verified", subtitle: "Suez – GPS matched (±6 meters)", time: "01 Dec 2026 · 07:47 AM", tone: "green" },
    ],
  },
  {
    id: "trp-3",
    tripCode: "TRP-2026-01260",
    employeeId: "emp-3",
    employeeName: "Mostafa Hassan",
    employeeCode: "EMP-00142",
    position: "Technician",
    department: "Field Maintenance",
    governorate: "Aswan",
    projectSite: "Power Station Maintenance",
    startDate: "2026-12-02",
    endDate: "2026-12-07",
    attendanceDate: "06 December 2026",
    checkInTime: "08:15 AM",
    checkOutTime: "05:30 PM",
    checkInCoords: [24.0889, 32.8998],
    checkOutCoords: [24.0902, 32.9011],
    gpsAccuracyMeters: 10,
    gpsVerified: true,
    tripDays: 6,
    dailyRateEgp: 300,
    totalEgp: 1800,
    status: "pending",
    createdOn: "06 Dec 2026, 05:35 PM",
    auditHistory: [
      { title: "Trip record created (Pending)", subtitle: "Auto-generated from GPS check-in", time: "02 Dec 2026 · 08:16 AM", tone: "amber" },
      { title: "Location verified", subtitle: "Aswan – GPS matched (±10 meters)", time: "02 Dec 2026 · 08:17 AM", tone: "green" },
    ],
  },
  {
    id: "trp-4",
    tripCode: "TRP-2026-01261",
    employeeId: "emp-4",
    employeeName: "Khaled Ibrahim",
    employeeCode: "EMP-00077",
    position: "Project Director",
    department: "Infrastructure Projects Unit",
    governorate: "Port Said",
    projectSite: "Port Expansion Project",
    startDate: "2026-12-01",
    endDate: "2026-12-10",
    attendanceDate: "06 December 2026",
    checkInTime: "08:30 AM",
    checkOutTime: "06:00 PM",
    checkInCoords: [31.2653, 32.3019],
    checkOutCoords: [31.2661, 32.3034],
    gpsAccuracyMeters: 7,
    gpsVerified: true,
    tripDays: 10,
    dailyRateEgp: 600,
    totalEgp: 6000,
    status: "approved",
    createdOn: "06 Dec 2026, 06:05 PM",
    auditHistory: [
      { title: "Trip record created (Pending)", subtitle: "Auto-generated from GPS check-in", time: "01 Dec 2026 · 08:32 AM", tone: "amber" },
      { title: "Approved by HR Manager", subtitle: "Verified against project assignment", time: "06 Dec 2026 · 06:15 PM", tone: "green" },
    ],
  },
];
