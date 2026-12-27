"use client";

/**
 * A GET search form that answers while you type.
 *
 * It is the same form underneath, so Enter still works and the address
 * still carries the search. Typing replaces the address rather than
 * adding to history, so Back leaves the page instead of undoing letters.
 */

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

export function LiveSearch({
  action,
  className,
  role = "search",
  children,
}: {
  action: string;
  className?: string;
  role?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const q = useSearchParams().get("q") ?? "";

  // "Clear" and Back change the address from outside; the box follows,
  // unless somebody is in the middle of typing in it.
  useEffect(() => {
    const box = form.current?.elements.namedItem("q") as HTMLInputElement | null;
    if (box && box !== document.activeElement) box.value = q;
  }, [q]);

  useEffect(() => () => clearTimeout(timer.current), []);

  function go() {
    clearTimeout(timer.current);
    if (!form.current) return;
    const query = new URLSearchParams();
    for (const [name, value] of new FormData(form.current)) {
      if (typeof value === "string" && value.trim()) query.set(name, value.trim());
    }
    const search = query.toString();
    router.replace(search ? `${action}?${search}` : action, { scroll: false });
  }

  return (
    <form
      ref={form}
      action={action}
      role={role}
      className={className}
      onInput={() => {
        clearTimeout(timer.current);
        timer.current = setTimeout(go, 300);
      }}
      onSubmit={(event) => {
        event.preventDefault();
        go();
      }}
    >
      {children}
    </form>
  );
}
