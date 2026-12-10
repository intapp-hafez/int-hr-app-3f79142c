import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type {
  CustomFieldTarget,
  CustomFieldType,
  RecruitmentCustomField,
} from "./types";

const FIELD_TYPE_LABELS: Record<CustomFieldType, string> = {
  yes_no: "Yes / No Question",
  choose: "Choose (Dropdown)",
  text: "Text",
  number: "Number",
  boolean: "Boolean (Checkbox)",
  date: "Date",
};

export function CustomFieldsSection({
  target,
  fields,
  values,
  onChange,
  onAddField,
  onDeleteField,
}: {
  target: CustomFieldTarget;
  fields: RecruitmentCustomField[];
  values: Record<string, any>;
  onChange: (next: Record<string, any>) => void;
  onAddField: (field: Omit<RecruitmentCustomField, "id">) => void;
  onDeleteField: (id: string) => void;
}) {
  const [builderOpen, setBuilderOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [fieldType, setFieldType] = useState<CustomFieldType>("yes_no");
  const [optionsText, setOptionsText] = useState("");
  const [required, setRequired] = useState(false);

  const targetFields = fields.filter((f) => f.target === target);

  const handleSaveField = () => {
    if (!title.trim()) return;
    const options =
      fieldType === "choose"
        ? optionsText
            .split(",")
            .map((o) => o.trim())
            .filter(Boolean)
        : [];
    onAddField({
      target,
      title: title.trim(),
      fieldType,
      options,
      required,
    });
    setTitle("");
    setOptionsText("");
    setRequired(false);
    setBuilderOpen(false);
  };

  return (
    <div className="space-y-3 rounded-xl border border-dashed border-border bg-muted/20 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-brand">
            Custom Fields ({targetFields.length})
          </p>
          <p className="text-[11px] text-muted-foreground">
            Add Yes/No questions, choices, text, numbers, booleans, or dates stored in the database.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setBuilderOpen((v) => !v)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-brand/40 bg-brand/10 px-3 text-xs font-semibold text-brand hover:bg-brand/15"
        >
          <Plus className="h-3.5 w-3.5" />
          {builderOpen ? "Cancel" : "Add New Field"}
        </button>
      </div>

      {builderOpen && (
        <div className="grid gap-2.5 rounded-xl border border-brand/30 bg-card p-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Field Title / Question *"
            className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs outline-none focus:ring-2 focus:ring-brand/30"
          />
          <select
            value={fieldType}
            onChange={(e) => setFieldType(e.target.value as CustomFieldType)}
            className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs outline-none focus:ring-2 focus:ring-brand/30"
          >
            {(Object.keys(FIELD_TYPE_LABELS) as CustomFieldType[]).map((t) => (
              <option key={t} value={t}>
                {FIELD_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
          {fieldType === "choose" ? (
            <input
              value={optionsText}
              onChange={(e) => setOptionsText(e.target.value)}
              placeholder="Options (comma-separated: A, B, C)"
              className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs outline-none focus:ring-2 focus:ring-brand/30"
            />
          ) : (
            <label className="inline-flex h-8 items-center gap-2 px-1 text-xs font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={required}
                onChange={(e) => setRequired(e.target.checked)}
                className="h-3.5 w-3.5 accent-orange-600"
              />
              Required field
            </label>
          )}
          <button
            type="button"
            onClick={handleSaveField}
            className="h-8 rounded-lg bg-gradient-brand px-3 text-xs font-semibold text-brand-foreground shadow-brand"
          >
            Save Field to DB
          </button>
        </div>
      )}

      {targetFields.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {targetFields.map((f) => {
            const val = values[f.id];
            return (
              <div key={f.id} className="space-y-1 rounded-lg border border-border bg-card p-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">
                    {f.title}
                    {f.required && <span className="ml-0.5 text-destructive">*</span>}
                  </span>
                  <button
                    type="button"
                    title="Delete custom field"
                    onClick={() => onDeleteField(f.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {f.fieldType === "yes_no" && (
                  <div className="flex gap-1.5 pt-0.5">
                    {["Yes", "No"].map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => onChange({ ...values, [f.id]: opt })}
                        className={`flex-1 rounded-md border py-1 text-xs font-semibold transition-colors ${
                          val === opt
                            ? "border-brand bg-brand/10 text-brand"
                            : "border-input bg-background text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}

                {f.fieldType === "choose" && (
                  <select
                    required={f.required}
                    value={val ?? ""}
                    onChange={(e) => onChange({ ...values, [f.id]: e.target.value })}
                    className="h-8 w-full rounded-lg border border-input bg-background px-2 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                  >
                    <option value="">Select...</option>
                    {f.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                )}

                {f.fieldType === "text" && (
                  <input
                    type="text"
                    required={f.required}
                    value={val ?? ""}
                    onChange={(e) => onChange({ ...values, [f.id]: e.target.value })}
                    placeholder="Enter text..."
                    className="h-8 w-full rounded-lg border border-input bg-background px-2 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                  />
                )}

                {f.fieldType === "number" && (
                  <input
                    type="number"
                    required={f.required}
                    value={val ?? ""}
                    onChange={(e) => onChange({ ...values, [f.id]: e.target.value })}
                    placeholder="0"
                    className="h-8 w-full rounded-lg border border-input bg-background px-2 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                  />
                )}

                {f.fieldType === "boolean" && (
                  <label className="inline-flex items-center gap-2 pt-1 font-medium text-muted-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(val)}
                      onChange={(e) => onChange({ ...values, [f.id]: e.target.checked })}
                      className="h-4 w-4 accent-orange-600"
                    />
                    <span>{val ? "True" : "False"}</span>
                  </label>
                )}

                {f.fieldType === "date" && (
                  <input
                    type="date"
                    required={f.required}
                    value={val ?? ""}
                    onChange={(e) => onChange({ ...values, [f.id]: e.target.value })}
                    className="h-8 w-full rounded-lg border border-input bg-background px-2 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
