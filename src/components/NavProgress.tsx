"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

/**
 * Thin bar at the top of the screen while a page is loading.
 * Starts on any internal link click or search/filter form submit, stops when the URL changes.
 */
function Bar() {
  const path = usePathname();
  const search = useSearchParams().toString();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    let safety: ReturnType<typeof setTimeout>;
    const start = () => {
      setState("loading");
      clearTimeout(safety);
      safety = setTimeout(() => setState("idle"), 15000); // never stick if a navigation is cancelled
    };
    const here = () => location.pathname + location.search;

    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
      if (url.pathname + url.search !== here()) start();
    }
    function onSubmit(e: SubmitEvent) {
      const f = e.target as HTMLFormElement;
      // GET forms (search / filters) navigate; server-action forms show their own button spinner.
      if (!e.defaultPrevented && (f.getAttribute("method") ?? "get").toLowerCase() === "get" && !f.hasAttribute("action")) start();
    }
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit);
    };
  }, []);

  // URL changed: finish the bar, then hide it.
  useEffect(() => {
    setState((s) => (s === "loading" ? "done" : s));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 300);
  }, [path, search]);

  if (state === "idle") return null;
  return (
    <div role="progressbar" aria-label="Loading page" className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px]">
      <div className={`h-full bg-thread shadow-[0_0_8px_var(--color-thread)] ${state === "loading" ? "nav-progress" : "w-full opacity-0 transition-opacity duration-300"}`} />
    </div>
  );
}

export function NavProgress() {
  return <Suspense><Bar /></Suspense>;
}
