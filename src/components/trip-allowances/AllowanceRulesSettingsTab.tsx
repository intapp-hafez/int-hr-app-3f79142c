import { useMemo, useState } from "react";
import { RotateCcw, Save, MapPin, Calculator, Coins, Sliders, CheckCircle2, Plus, X, Building2 } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { DEFAULT_TRIP_RULES, type TripAllowanceRulesState, type TripLookups } from "./types";

type Props = {
  rules: TripAllowanceRulesState;
  lookups: TripLookups;
  saving?: boolean;
  onSaveRules: (next: TripAllowanceRulesState) => void;
  onSaveLocationRates: (entries: { locationId: string; positionId: string; rate: number | null }[]) => Promise<void> | void;
};

const EGYPT_GOVERNORATES = [
  "Cairo", "Giza", "Alexandria", "Qalyubia", "Port Said", "Suez", "Damietta", "Dakahlia", "Sharqia", "Gharbia",
  "Kafr El Sheikh", "Monufia", "Beheira", "Ismailia", "Faiyum", "Beni Suef", "Minya", "Asyut", "Sohag", "Qena",
  "Luxor", "Aswan", "Red Sea", "New Valley", "Matrouh", "North Sinai", "South Sinai",
];

export function AllowanceRulesSettingsTab({ rules, lookups, saving, onSaveRules, onSaveLocationRates }: Props) {
  const [draft, setDraft] = useState<TripAllowanceRulesState>(rules);
  const [govInput, setGovInput] = useState("");

  const posById = useMemo(() => new Map(lookups.positions.map((p) => [p.id, p])), [lookups.positions]);
  const locById = useMemo(() => new Map(lookups.locations.map((l) => [l.id, l])), [lookups.locations]);

  // ── Location rates (stored in trip_allowance_policies, shared with admin/allowances → Trip Allowances) ──
  const savedLocRate = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of lookups.policies) m.set(`${p.locationId}:${p.positionId}`, p.rate);
    return m;
  }, [lookups.policies]);
  const [locDrafts, setLocDrafts] = useState<Record<string, string>>({});
  const [addedLocIds, setAddedLocIds] = useState<string[]>([]);
  const [locSearch, setLocSearch] = useState("");
  const [locBusy, setLocBusy] = useState(false);

  const locationsWithRates = useMemo(() => {
    const ids = new Set<string>(addedLocIds);
    for (const p of lookups.policies) {
      if (draft.eligiblePositions.includes(p.positionId)) ids.add(p.locationId);
    }
    return Array.from(ids)
      .map((id) => locById.get(id))
      .filter((l): l is NonNullable<typeof l> => !!l)
      .filter((l) => !locSearch.trim() || l.name.toLowerCase().includes(locSearch.trim().toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [addedLocIds, lookups.policies, draft.eligiblePositions, locById, locSearch]);

  const addableLocations = lookups.locations.filter(
    (l) => !addedLocIds.includes(l.id) && !lookups.policies.some((p) => p.locationId === l.id && draft.eligiblePositions.includes(p.positionId)),
  );

  const cellValue = (locId: string, posId: string) => {
    const k = `${locId}:${posId}`;
    if (k in locDrafts) return locDrafts[k];
    const saved = savedLocRate.get(k);
    return saved === undefined ? "" : String(saved);
  };

  const dirtyLocEntries = useMemo(() => {
    const out: { locationId: string; positionId: string; rate: number | null }[] = [];
    for (const [k, raw] of Object.entries(locDrafts)) {
      const [locationId, positionId] = k.split(":");
      const saved = savedLocRate.get(k);
      const trimmed = raw.trim();
      if (trimmed === "") {
        if (saved !== undefined) out.push({ locationId, positionId, rate: null });
      } else {
        const n = Number(trimmed);
        if (Number.isFinite(n) && n >= 0 && n !== saved) out.push({ locationId, positionId, rate: n });
      }
    }
    return out;
  }, [locDrafts, savedLocRate]);

  // ── Calculator ──
  const [calcPositionId, setCalcPositionId] = useState<string>("");
  const [calcDetectedDays, setCalcDetectedDays] = useState(8);
  const [calcRejectedDays, setCalcRejectedDays] = useState(2);
  const effectiveCalcPos = draft.eligiblePositions.includes(calcPositionId) ? calcPositionId : draft.eligiblePositions[0] ?? "";
  const calcRate = effectiveCalcPos ? draft.positionRates[effectiveCalcPos] ?? 0 : 0;
  const totalDetectedEgp = calcDetectedDays * calcRate;
  const rejectedEgp = Math.min(calcRejectedDays, calcDetectedDays) * calcRate;
  const netDays = Math.max(0, calcDetectedDays - calcRejectedDays);
  const netEgp = totalDetectedEgp - rejectedEgp;

  const addPosition = (id: string) => {
    if (!id || draft.eligiblePositions.includes(id)) return;
    setDraft((p) => ({
      ...p,
      eligiblePositions: [...p.eligiblePositions, id],
      positionRates: { ...p.positionRates, [id]: p.positionRates[id] ?? 0 },
    }));
  };

  const removePosition = (id: string) => {
    setDraft((p) => {
      const nextRates = { ...p.positionRates };
      delete nextRates[id];
      return { ...p, eligiblePositions: p.eligiblePositions.filter((x) => x !== id), positionRates: nextRates };
    });
  };

  const addGovernorate = (raw: string) => {
    const name = raw.trim();
    if (!name) return;
    setDraft((p) =>
      p.excludedGovernorates.some((g) => g.toLowerCase() === name.toLowerCase())
        ? p
        : { ...p, excludedGovernorates: [...p.excludedGovernorates, name] },
    );
    setGovInput("");
  };

  const removeGovernorate = (name: string) =>
    setDraft((p) => ({ ...p, excludedGovernorates: p.excludedGovernorates.filter((g) => g !== name) }));

  const availablePositions = lookups.positions.filter((p) => !draft.eligiblePositions.includes(p.id));
  const availableGovs = EGYPT_GOVERNORATES.filter(
    (g) => !draft.excludedGovernorates.some((x) => x.toLowerCase() === g.toLowerCase()),
  );

  const saveLocationRates = async () => {
    if (!dirtyLocEntries.length) return;
    setLocBusy(true);
    try {
      await onSaveLocationRates(dirtyLocEntries);
      setLocDrafts({});
    } finally {
      setLocBusy(false);
    }
  };

  const inputCls =
    "rounded-xl border border-input bg-background text-foreground focus:outline-hidden focus:ring-1 focus:ring-brand";

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground">Allowance Rules & Settings</h2>
          <p className="text-xs text-muted-foreground">
            Configure the trip allowance policy, eligibility, rates, and approval workflow.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setDraft({ ...DEFAULT_TRIP_RULES, eligiblePositions: rules.eligiblePositions, positionRates: rules.positionRates });
              toast.info("Policy toggles reset to default (click Save Changes to persist)");
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset to Default
          </button>
          <button
            onClick={() => onSaveRules(draft)}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-brand text-brand-foreground text-xs font-semibold shadow-brand hover:opacity-95 disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" /> {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {/* Main Split: Left Rules + Right Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 space-y-4">
          {/* Trip Detection & Eligibility */}
          <div className="rounded-3xl border border-border bg-card p-4 shadow-soft space-y-4">
            <div className="flex items-center gap-2 border-b border-border pb-2.5">
              <MapPin className="w-4 h-4 text-brand" />
              <div>
                <h3 className="font-display text-sm font-semibold text-foreground">Trip Detection & Eligibility</h3>
                <p className="text-[11px] text-muted-foreground">Define how the system detects trips and which employees are eligible.</p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-foreground">Automatic trip detection</div>
                <div className="text-[11px] text-muted-foreground">
                  Automatically create trip allowance records when employees check in outside excluded governorates.
                </div>
              </div>
              <Switch
                checked={draft.autoDetectionEnabled}
                onCheckedChange={(v) => setDraft((p) => ({ ...p, autoDetectionEnabled: v }))}
              />
            </div>

            {/* Excluded governorates: editable chips + add */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-foreground">Excluded governorates</div>
              <div className="flex flex-wrap items-center gap-1.5">
                {draft.excludedGovernorates.map((g) => (
                  <span
                    key={g}
                    className="inline-flex items-center gap-1 rounded-lg bg-sidebar px-2.5 py-1 text-xs font-semibold text-sidebar-foreground"
                  >
                    {g}
                    <button type="button" onClick={() => removeGovernorate(g)} aria-label={`Remove ${g}`} className="opacity-70 hover:opacity-100">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                {draft.excludedGovernorates.length === 0 && (
                  <span className="text-[11px] text-muted-foreground">No governorates excluded — every check-in location qualifies.</span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <select
                  value=""
                  onChange={(e) => addGovernorate(e.target.value)}
                  className={`${inputCls} px-2.5 py-1.5 text-xs`}
                >
                  <option value="">+ Add governorate…</option>
                  {availableGovs.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                <input
                  value={govInput}
                  onChange={(e) => setGovInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addGovernorate(govInput);
                    }
                  }}
                  placeholder="or type a custom name"
                  className={`${inputCls} px-2.5 py-1.5 text-xs w-44`}
                />
                <button
                  type="button"
                  onClick={() => addGovernorate(govInput)}
                  disabled={!govInput.trim()}
                  className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-2.5 py-1.5 text-xs font-semibold hover:bg-muted disabled:opacity-50"
                >
                  <Plus className="w-3 h-3" /> Add
                </button>
              </div>
            </div>

            {/* Eligible positions: fetched from the Positions page */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-foreground">
                Eligible positions <span className="font-normal text-muted-foreground">(from the Positions page)</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {draft.eligiblePositions.map((id) => (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1 rounded-lg bg-gradient-brand px-2.5 py-1 text-xs font-semibold text-brand-foreground shadow-brand"
                  >
                    {posById.get(id)?.nameEn ?? "Unknown position"}
                    <button type="button" onClick={() => removePosition(id)} aria-label="Remove position" className="opacity-80 hover:opacity-100">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                {draft.eligiblePositions.length === 0 && (
                  <span className="text-[11px] text-muted-foreground">No positions selected yet — add the positions entitled to trip allowance.</span>
                )}
              </div>
              <select
                value=""
                onChange={(e) => addPosition(e.target.value)}
                disabled={availablePositions.length === 0}
                className={`${inputCls} px-2.5 py-1.5 text-xs disabled:opacity-50`}
              >
                <option value="">
                  {availablePositions.length === 0 ? "All positions added" : "+ Add position…"}
                </option>
                {availablePositions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nameEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Daily Allowance Rates */}
          <div className="rounded-3xl border border-border bg-card p-4 shadow-soft space-y-3">
            <div className="flex items-center gap-2 border-b border-border pb-2.5">
              <Coins className="w-4 h-4 text-brand" />
              <div>
                <h3 className="font-display text-sm font-semibold text-foreground">Daily Allowance Rates</h3>
                <p className="text-[11px] text-muted-foreground">Default daily allowance per position (used when no location-specific rate applies).</p>
              </div>
            </div>

            {draft.eligiblePositions.length === 0 ? (
              <p className="py-3 text-center text-xs text-muted-foreground">Add eligible positions above to set their daily rates.</p>
            ) : (
              <div className="divide-y divide-border text-xs">
                {draft.eligiblePositions.map((id) => (
                  <div key={id} className="py-2.5 flex items-center justify-between gap-4">
                    <span className="font-semibold text-foreground">{posById.get(id)?.nameEn ?? "Unknown position"}</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        value={draft.positionRates[id] ?? 0}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            positionRates: { ...p.positionRates, [id]: Math.max(0, Number(e.target.value) || 0) },
                          }))
                        }
                        className={`${inputCls} w-24 px-3 py-1 font-bold text-end`}
                      />
                      <span className="text-muted-foreground">EGP / day</span>
                      <button
                        type="button"
                        onClick={() => removePosition(id)}
                        aria-label="Remove position"
                        className="rounded-lg p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Location-specific rates: locations come from admin/allowances → Trip Allowances */}
          {draft.locationSpecificRateEnabled && (
            <div className="rounded-3xl border border-border bg-card p-4 shadow-soft space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-brand" />
                  <div>
                    <h3 className="font-display text-sm font-semibold text-foreground">Location-specific Rates</h3>
                    <p className="text-[11px] text-muted-foreground">
                      Work locations and rates are shared with Allowances → Trip Allowances. Leave a cell empty to use the position's default rate.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={saveLocationRates}
                  disabled={locBusy || dirtyLocEntries.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-brand px-3 py-1.5 text-xs font-semibold text-brand-foreground shadow-brand disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" /> {locBusy ? "Saving..." : `Save location rates${dirtyLocEntries.length ? ` (${dirtyLocEntries.length})` : ""}`}
                </button>
              </div>

              {draft.eligiblePositions.length === 0 ? (
                <p className="py-3 text-center text-xs text-muted-foreground">Add eligible positions first, then set their rates per location.</p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value=""
                      onChange={(e) => {
                        const id = e.target.value;
                        if (id) setAddedLocIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
                      }}
                      disabled={addableLocations.length === 0}
                      className={`${inputCls} px-2.5 py-1.5 text-xs max-w-[260px] disabled:opacity-50`}
                    >
                      <option value="">{addableLocations.length === 0 ? "All locations added" : "+ Add location…"}</option>
                      {addableLocations.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                    <input
                      value={locSearch}
                      onChange={(e) => setLocSearch(e.target.value)}
                      placeholder="Filter locations…"
                      className={`${inputCls} px-2.5 py-1.5 text-xs w-44`}
                    />
                  </div>

                  {locationsWithRates.length === 0 ? (
                    <p className="py-3 text-center text-xs text-muted-foreground">
                      No location-specific rates yet. Use “Add location” to start.
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-2xl border border-border">
                      <table className="w-full text-start text-xs">
                        <thead>
                          <tr className="bg-sidebar text-sidebar-foreground">
                            <th className="py-2 px-3 font-semibold text-start">Location</th>
                            {draft.eligiblePositions.map((pid) => (
                              <th key={pid} className="py-2 px-3 font-semibold text-center whitespace-nowrap">
                                {posById.get(pid)?.nameEn ?? "—"}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {locationsWithRates.map((l) => (
                            <tr key={l.id}>
                              <td className="py-2 px-3 font-semibold text-foreground whitespace-nowrap">{l.name}</td>
                              {draft.eligiblePositions.map((pid) => (
                                <td key={pid} className="py-1.5 px-3 text-center">
                                  <input
                                    type="number"
                                    min={0}
                                    placeholder={String(draft.positionRates[pid] ?? 0)}
                                    value={cellValue(l.id, pid)}
                                    onChange={(e) => setLocDrafts((d) => ({ ...d, [`${l.id}:${pid}`]: e.target.value }))}
                                    className={`${inputCls} w-20 px-2 py-1 text-center font-semibold`}
                                  />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Right: Trip Allowance Calculator */}
        <div className="lg:col-span-4 rounded-3xl border border-border bg-card p-4 shadow-soft space-y-4 h-fit">
          <div className="flex items-center gap-2 border-b border-border pb-2.5">
            <Calculator className="w-4 h-4 text-brand" />
            <div>
              <h3 className="font-display text-sm font-semibold text-foreground">Trip Allowance Calculator</h3>
              <p className="text-[11px] text-muted-foreground">Simulate the allowance calculation for an employee.</p>
            </div>
          </div>

          {draft.eligiblePositions.length === 0 ? (
            <p className="text-xs text-muted-foreground">Add an eligible position to use the calculator.</p>
          ) : (
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-foreground mb-1">Employee position</label>
                <select
                  value={effectiveCalcPos}
                  onChange={(e) => setCalcPositionId(e.target.value)}
                  className={`${inputCls} w-full px-3 py-2 font-semibold`}
                >
                  {draft.eligiblePositions.map((id) => (
                    <option key={id} value={id}>
                      {posById.get(id)?.nameEn ?? "Unknown"} — {draft.positionRates[id] ?? 0} EGP/day
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex justify-between font-semibold mb-1">
                  <span>Detected trip days</span>
                  <span className="text-brand">{calcDetectedDays} days</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={31}
                  value={calcDetectedDays}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setCalcDetectedDays(v);
                    if (calcRejectedDays > v) setCalcRejectedDays(v);
                  }}
                  className="w-full accent-brand"
                />
              </div>

              <div>
                <div className="flex justify-between font-semibold mb-1">
                  <span>Rejected days</span>
                  <span className="text-destructive">{calcRejectedDays} days</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={calcDetectedDays}
                  value={calcRejectedDays}
                  onChange={(e) => setCalcRejectedDays(Number(e.target.value))}
                  className="w-full accent-destructive"
                />
              </div>

              <div className="pt-2 border-t border-border space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total detected allowance</span>
                  <span className="font-bold text-foreground">{totalDetectedEgp.toLocaleString()} EGP</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Rejected allowance</span>
                  <span className="font-bold text-destructive">{rejectedEgp.toLocaleString()} EGP</span>
                </div>
              </div>

              <div className="rounded-2xl bg-accent border border-brand/30 p-3 flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-brand shrink-0" />
                <div>
                  <div className="text-[11px] font-semibold text-accent-foreground">
                    Net eligible allowance · {netDays} days
                  </div>
                  <div className="font-display text-xl font-bold text-brand">{netEgp.toLocaleString()} EGP</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Additional Policy Settings */}
      <div className="rounded-3xl border border-border bg-card p-4 shadow-soft space-y-4">
        <div className="flex items-center gap-2 border-b border-border pb-2.5">
          <Sliders className="w-4 h-4 text-brand" />
          <div>
            <h3 className="font-display text-sm font-semibold text-foreground">Additional Policy Settings</h3>
            <p className="text-[11px] text-muted-foreground">Configure advanced allowance rules and integration options.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-foreground">Location-specific rate</div>
              <div className="text-[11px] text-muted-foreground">Allow different daily rates by location or project.</div>
            </div>
            <Switch
              checked={draft.locationSpecificRateEnabled}
              onCheckedChange={(v) => setDraft((p) => ({ ...p, locationSpecificRateEnabled: v }))}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-foreground">Public holiday allowance</div>
              <div className="text-[11px] text-muted-foreground">Grant allowance for work on official public holidays.</div>
            </div>
            <Switch
              checked={draft.publicHolidayAllowanceEnabled}
              onCheckedChange={(v) => setDraft((p) => ({ ...p, publicHolidayAllowanceEnabled: v }))}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-foreground">Maximum daily allowance (EGP)</div>
              <div className="text-[11px] text-muted-foreground">Set an upper limit for the daily allowance amount.</div>
            </div>
            <input
              type="number"
              min={0}
              value={draft.maxDailyAllowance}
              onChange={(e) => setDraft((p) => ({ ...p, maxDailyAllowance: Math.max(0, Number(e.target.value) || 0) }))}
              className={`${inputCls} w-24 px-2.5 py-1 font-bold text-end`}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-foreground">Approval requirement</div>
              <div className="text-[11px] text-muted-foreground">Require HR/manager approval before payment.</div>
            </div>
            <select
              value={draft.approvalRequirement}
              onChange={(e) => setDraft((p) => ({ ...p, approvalRequirement: e.target.value as "mandatory" | "optional" }))}
              className={`${inputCls} px-3 py-1 font-semibold`}
            >
              <option value="mandatory">Mandatory</option>
              <option value="optional">Optional</option>
            </select>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-foreground">Minimum working hours</div>
              <div className="text-[11px] text-muted-foreground">Minimum worked hours to be eligible for allowance.</div>
            </div>
            <input
              type="number"
              min={0}
              max={24}
              value={draft.minWorkingHours}
              onChange={(e) => setDraft((p) => ({ ...p, minWorkingHours: Math.min(24, Math.max(0, Number(e.target.value) || 0)) }))}
              className={`${inputCls} w-20 px-2.5 py-1 font-bold text-end`}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-foreground">Payroll integration</div>
              <div className="text-[11px] text-muted-foreground">Send approved allowances to payroll automatically.</div>
            </div>
            <Switch
              checked={draft.payrollIntegrationEnabled}
              onCheckedChange={(v) => setDraft((p) => ({ ...p, payrollIntegrationEnabled: v }))}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-foreground">Weekend allowance</div>
              <div className="text-[11px] text-muted-foreground">Grant allowance for work on weekends (Fri – Sat).</div>
            </div>
            <Switch
              checked={draft.weekendAllowanceEnabled}
              onCheckedChange={(v) => setDraft((p) => ({ ...p, weekendAllowanceEnabled: v }))}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-foreground">Effective date</div>
              <div className="text-[11px] text-muted-foreground">The date from which these rules will be applied.</div>
            </div>
            <input
              type="date"
              value={draft.effectiveDate}
              onChange={(e) => setDraft((p) => ({ ...p, effectiveDate: e.target.value }))}
              className={`${inputCls} px-3 py-1 font-semibold`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
