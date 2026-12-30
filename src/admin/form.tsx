import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

import { ApiError } from "@/admin/api";
import type { Field } from "@/admin/sections";
import { cn } from "@/lib/cn";
import { fieldErrors, schemas, type Section } from "@/lib/schema";

export const PRIMARY = "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg bg-[#1d4ed8] px-4 text-sm font-medium text-white transition hover:bg-[#1e40af] active:scale-[0.97] disabled:cursor-default disabled:opacity-60";
export const QUIET = "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-900 transition hover:bg-neutral-50 active:scale-[0.97] disabled:cursor-default disabled:opacity-60";
const INPUT = "block w-full rounded-lg border bg-white px-3 text-base text-neutral-950 sm:text-sm";

type Values = Record<string, unknown>;
type Target = { id: string; label: string };

function Control({ field, id, value, onChange, invalid, targets }: Readonly<{ field: Field; id: string; value: unknown; onChange: (value: unknown) => void; invalid: boolean; targets: readonly Target[] }>) {
  const shared = {
    id,
    name: field.key,
    "aria-invalid": invalid || undefined,
    "aria-describedby": [field.help && `${id}-help`, invalid && `${id}-error`].filter(Boolean).join(" ") || undefined,
    className: cn(INPUT, "h-11", invalid ? "border-red-700" : "border-neutral-400"),
  };
  switch (field.kind) {
    case "area":
      return <textarea {...shared} rows={4} className={cn(shared.className, "h-auto py-2.5")} value={String(value)} onChange={(event) => onChange(event.target.value)} />;
    case "lines":
      // Kept as typed, so that an empty line does not disappear while writing. Empty lines are dropped on save.
      return <textarea {...shared} rows={8} className={cn(shared.className, "h-auto py-2.5 leading-relaxed")} value={(value as string[]).join("\n")} onChange={(event) => onChange(event.target.value.split("\n"))} />;
    case "month":
      return <input {...shared} type="month" placeholder="2024-04" value={String(value)} onChange={(event) => onChange(event.target.value)} />;
    case "end-month":
      return (
        <div className="space-y-1">
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-neutral-900">
            <input type="checkbox" name="current-job" className="size-5 accent-[#1d4ed8]" checked={value === null} onChange={(event) => onChange(event.target.checked ? null : "")} />I still work here
          </label>
          {value === null ? null : <input {...shared} type="month" placeholder="2024-04" value={String(value)} onChange={(event) => onChange(event.target.value)} />}
        </div>
      );
    case "track":
    case "target":
      return (
        <select {...shared} className={cn(shared.className, "cursor-pointer")} value={String(value)} onChange={(event) => onChange(event.target.value)}>
          {field.kind === "track" ? (
            ["Engineering", "Design"].map((option) => <option key={option}>{option}</option>)
          ) : (
            <>
              {targets.some((target) => target.id === value) ? null : <option value="">Choose a job or website</option>}
              {targets.map((target) => (
                <option key={target.id} value={target.id}>{target.label}</option>
              ))}
            </>
          )}
        </select>
      );
    case "color":
      return <input {...shared} type="color" className={cn(shared.className, "w-24 cursor-pointer p-1")} value={String(value)} onChange={(event) => onChange(event.target.value)} />;
    default:
      return <input {...shared} type={field.type ?? "text"} autoComplete="off" value={String(value)} onChange={(event) => onChange(event.target.value)} />;
  }
}

function Row({ field, id, error, children }: Readonly<{ field: Field; id: string; error?: string; children: ReactNode }>) {
  const help = field.help ? <p id={`${id}-help`} className="mt-1 text-[13px] text-neutral-600">{field.help}</p> : null;
  return (
    <div>
      {field.kind === "end-month" ? (
        <label htmlFor={id} className="block text-sm font-medium text-neutral-900">{field.label}</label>
      ) : (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-neutral-900">
          {field.label}
          {field.optional ? <span className="font-normal text-neutral-600"> (optional)</span> : null}
        </label>
      )}
      {children}
      {help}
      {error ? <p id={`${id}-error`} className="mt-1 text-[13px] font-medium text-red-700">{error}</p> : null}
    </div>
  );
}

const clean = (values: Values) =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [key, Array.isArray(value) ? value.map((line: string) => line.trim()).filter(Boolean) : value]));

export function EntryForm({
  section,
  fields,
  initial,
  targets,
  onSave,
  onDirty,
  actions,
}: Readonly<{
  section: Section;
  fields: readonly Field[];
  initial: Values;
  targets: readonly Target[];
  onSave: (data: Values) => Promise<void>;
  onDirty?: (dirty: boolean) => void;
  actions?: ReactNode;
}>) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const [saving, setSaving] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  // Take the person to the first field that needs fixing.
  useEffect(() => {
    form.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [errors]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    const data = clean(values);
    const result = schemas[section].safeParse(data);
    const wrong = result.success ? {} : fieldErrors(result.error);
    if (section === "highlights" && !wrong.opens && !targets.some(({ id }) => id === data.opens)) wrong.opens = "Choose a job or website.";
    if (Object.keys(wrong).length > 0) {
      setErrors(wrong);
      setProblem("Fix the marked fields, then save again.");
      return;
    }
    setSaving(true);
    setProblem("");
    setErrors({});
    try {
      await onSave(data);
      onDirty?.(false);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "Not saved. Try again.");
      if (error instanceof ApiError) setErrors(error.fields);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form ref={form} noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
        {fields.map((field) => {
          const id = `field-${field.key}`;
          const change = (value: unknown) => {
            setValues((now) => ({ ...now, [field.key]: value }));
            onDirty?.(true);
          };
          if (field.kind === "yes-no") {
            return (
              <div key={field.key}>
                <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-medium text-neutral-900">
                  <input type="checkbox" name={field.key} aria-describedby={`${id}-help`} className="size-5 shrink-0 accent-[#1d4ed8]" checked={Boolean(values[field.key])} onChange={(event) => change(event.target.checked)} />
                  {field.label}
                </label>
                <p id={`${id}-help`} className="text-[13px] text-neutral-600">{field.help}</p>
              </div>
            );
          }
          return (
            <Row key={field.key} field={field} id={id} error={errors[field.key]}>
              <Control field={field} id={id} value={values[field.key]} onChange={change} invalid={Boolean(errors[field.key])} targets={targets} />
            </Row>
          );
        })}
      </div>
      <div className="border-t border-neutral-200 bg-white px-5 py-3.5 sm:px-6">
        <p role="alert" className={cn("text-sm font-medium text-red-700", problem && "mb-3")}>{problem}</p>
        <div className="flex gap-2.5">
          <button type="submit" disabled={saving} className={PRIMARY}>{saving ? "Saving…" : "Save"}</button>
          {actions}
        </div>
      </div>
    </form>
  );
}
