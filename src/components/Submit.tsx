"use client";
import { useFormStatus } from "react-dom";
import { Spinner } from "./Spinner";

/** Submit button that disables itself and shows a spinner while its form's action runs. */
export function Submit({ children, pending, className = "btn-primary", confirm }: {
  children: React.ReactNode; pending?: string; className?: string; confirm?: string;
}) {
  const { pending: p } = useFormStatus();
  return (
    <button type="submit" disabled={p} aria-busy={p} className={className}
      onClick={confirm ? (e) => { if (!window.confirm(confirm)) e.preventDefault(); } : undefined}>
      {p && <Spinner />}
      {p ? (pending ?? "Saving…") : children}
    </button>
  );
}

export function Notice({ state }: { state?: { error?: string; ok?: string } }) {
  if (!state?.error && !state?.ok) return null;
  return (
    <p role={state.error ? "alert" : "status"}
      className={`rounded-md border-l-4 px-3 py-2 text-sm ${state.error ? "border-brand bg-brand/5 text-brand" : "border-paid bg-paid/5 text-paid"}`}>
      {state.error ?? state.ok}
    </p>
  );
}
