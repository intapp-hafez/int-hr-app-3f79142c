import { ArrowLeft, ChevronLeft, ChevronRight, MapPin, Building2, Clock, CheckCircle2, Check, X, Wallet, Navigation, Camera } from "lucide-react";
import { TrackingLeafletMap } from "@/components/tracking/TrackingLeafletMap";
import type { TripAllowanceRecord, TripApprovalStatus } from "./types";
import { StatusPill } from "./DailyTripAttendanceTab";

type Props = {
  record: TripAllowanceRecord;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onBack: () => void;
  onUpdateStatus: (ids: string[], status: TripApprovalStatus, reason?: string) => void;
};

export function TripDetailsVerificationView({
  record,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onBack,
  onUpdateStatus,
}: Props) {
  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground flex items-center gap-2">
            <MapPin className="w-5 h-5 text-brand" /> Trip Details & Location Verification
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            disabled={!hasPrev}
            onClick={onPrev}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold disabled:opacity-40"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Previous
          </button>
          <button
            disabled={!hasNext}
            onClick={onNext}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold disabled:opacity-40"
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to List
          </button>
        </div>
      </div>

      {/* Employee Banner */}
      <div className="rounded-3xl border border-border bg-card p-4 shadow-soft flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-full bg-brand/15 text-brand font-bold flex items-center justify-center text-base">
            {record.employeeName
              .split(" ")
              .map((n) => n[0])
              .slice(0, 2)
              .join("")}
          </div>
          <div>
            <div className="font-display font-bold text-base text-foreground">{record.employeeName}</div>
            <div className="text-xs text-muted-foreground">
              {record.employeeCode} · {record.position} · {record.department}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs">
          <StatusPill status={record.status} />
          <div>
            <span className="text-muted-foreground block text-[11px]">Trip ID</span>
            <span className="font-mono font-bold text-foreground">{record.tripCode}</span>
          </div>
          <div>
            <span className="text-muted-foreground block text-[11px]">Created On</span>
            <span className="font-semibold text-foreground">{record.createdOn}</span>
          </div>
        </div>
      </div>

      {/* 3-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Trip Info + GPS Details */}
        <div className="lg:col-span-3 space-y-4">
          <div className="rounded-3xl border border-border bg-card p-4 shadow-soft space-y-2.5 text-xs">
            <h4 className="font-display font-bold text-foreground flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-brand" /> Trip Information
            </h4>
            <InfoRow label="Governorate" value={record.governorate} />
            <InfoRow label="Project" value={record.projectSite} />
            <InfoRow label="Check-in" value={record.checkInTime} />
            <InfoRow label="Check-out" value={record.checkOutTime} />
            <InfoRow label="Attendance date" value={record.attendanceDate} />
            <div className="flex justify-between pt-1">
              <span className="text-muted-foreground">Verification</span>
              <span className="font-semibold text-success inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Verified
              </span>
            </div>
          </div>

          <div className="rounded-3xl border border-border bg-card p-4 shadow-soft space-y-2.5 text-xs">
            <h4 className="font-display font-bold text-foreground flex items-center gap-1.5">
              <Navigation className="w-4 h-4 text-brand" /> GPS Details
            </h4>
            <InfoRow label="Check-in coords" value={`${record.checkInCoords[0].toFixed(4)}° N, ${record.checkInCoords[1].toFixed(4)}° E`} mono />
            <InfoRow label="Check-out coords" value={`${record.checkOutCoords[0].toFixed(4)}° N, ${record.checkOutCoords[1].toFixed(4)}° E`} mono />
            <InfoRow label="Detected location" value={`${record.governorate}, Egypt`} />
            <InfoRow label="Location accuracy" value={`± ${record.gpsAccuracyMeters} meters`} />
          </div>
        </div>

        {/* Center: Map + Attendance Verification History */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-3xl border border-border bg-card p-3 shadow-soft space-y-2">
            <div className="text-xs font-display font-bold text-foreground px-1">Location & Route</div>
            <TrackingLeafletMap
              height={260}
              center={record.checkInCoords}
              zoom={14}
              route={{
                coords: [record.checkInCoords, record.checkOutCoords],
                color: "#ea580c",
                startLabel: `Check-in (${record.checkInTime})`,
                endLabel: `Check-out (${record.checkOutTime})`,
              }}
              employees={[
                {
                  id: record.employeeId,
                  name: record.employeeName,
                  code: record.employeeCode,
                  lat: record.checkInCoords[0],
                  lng: record.checkInCoords[1],
                  status: "on_site",
                  label: record.projectSite,
                },
              ]}
            />
          </div>

          <div className="rounded-3xl border border-border bg-card p-4 shadow-soft space-y-2.5">
            <h4 className="text-xs font-display font-bold text-foreground flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-brand" /> Attendance Verification History
            </h4>
            <table className="w-full text-start text-xs">
              <thead>
                <tr className="text-muted-foreground border-b border-border">
                  <th className="py-1.5">Event</th>
                  <th className="py-1.5">Time</th>
                  <th className="py-1.5">Location</th>
                  <th className="py-1.5">Verification</th>
                  <th className="py-1.5">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <td className="py-2 font-semibold">Check-in</td>
                  <td className="py-2 font-mono">{record.checkInTime}</td>
                  <td className="py-2">{record.governorate}</td>
                  <td className="py-2 text-success font-semibold">✓ Verified</td>
                  <td className="py-2 text-muted-foreground">GPS · Mobile App</td>
                </tr>
                <tr>
                  <td className="py-2 font-semibold">Check-out</td>
                  <td className="py-2 font-mono">{record.checkOutTime}</td>
                  <td className="py-2">{record.governorate}</td>
                  <td className="py-2 text-success font-semibold">✓ Verified</td>
                  <td className="py-2 text-muted-foreground">GPS · Mobile App</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Evidence + Audit Timeline */}
        <div className="lg:col-span-3 space-y-4">
          <div className="rounded-3xl border border-border bg-card p-4 shadow-soft space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-display font-bold text-foreground flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-brand" /> Evidence
              </h4>
              <span className="text-[11px] text-muted-foreground">2 Items</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-2xl border border-border bg-muted/40 p-3 text-center">
                <Camera className="w-5 h-5 mx-auto text-brand mb-1" />
                <div className="font-semibold">Check-in Photo</div>
                <div className="text-muted-foreground">{record.checkInTime}</div>
              </div>
              <div className="rounded-2xl border border-border bg-muted/40 p-3 text-center">
                <Camera className="w-5 h-5 mx-auto text-brand mb-1" />
                <div className="font-semibold">Check-out Photo</div>
                <div className="text-muted-foreground">{record.checkOutTime}</div>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-border bg-card p-4 shadow-soft space-y-3">
            <h4 className="text-xs font-display font-bold text-foreground">Audit Timeline</h4>
            <div className="space-y-2.5">
              {record.auditHistory.map((ev, idx) => (
                <div key={idx} className="ps-3 border-s-2 border-brand/40 relative text-xs">
                  <span className="w-2 h-2 rounded-full bg-brand absolute -start-[5px] top-1" />
                  <div className="font-semibold text-foreground">{ev.title}</div>
                  <div className="text-[11px] text-muted-foreground">{ev.subtitle}</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">{ev.time}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Eligible Allowance Bar */}
      <div className="rounded-3xl border border-brand/30 bg-accent/60 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-accent-foreground">
            <Wallet className="w-4 h-4 text-brand" /> Eligible allowance
          </div>
          <div className="font-display text-2xl font-bold text-brand">
            {record.dailyRateEgp} EGP
          </div>
          <span className="px-3 py-1 rounded-xl bg-card border border-border text-xs font-medium text-foreground">
            Calculation: 1 day × {record.dailyRateEgp} EGP ({record.position} rate)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onUpdateStatus([record.id], "approved")}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-success text-success-foreground hover:opacity-95 text-xs font-bold shadow-soft"
          >
            <Check className="w-4 h-4" /> Accept
          </button>
          <button
            onClick={() => onUpdateStatus([record.id], "rejected", "Rejected from Trip Details review")}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-destructive text-destructive-foreground hover:opacity-95 text-xs font-bold shadow-soft"
          >
            <X className="w-4 h-4" /> Reject
          </button>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-2 py-1 border-b border-border last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className={`text-end font-semibold text-foreground ${mono ? "font-mono text-[11px]" : ""}`}>
        {value}
      </span>
    </div>
  );
}
