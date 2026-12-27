"use client";

/**
 * Timezone and currency, searched for rather than spelled.
 *
 * The lists come from the browser's own tables, and only once it is
 * running: Node's and a browser's differ, so the server draws the value
 * already held and nothing else.
 */

import { Clock, Wallet } from "lucide-react";
import { useMemo, useSyncExternalStore } from "react";

import { ComboField } from "@/components/ui/pickers";

const never = () => () => {};

function useInBrowser() {
  return useSyncExternalStore(never, () => true, () => false);
}

/** The list, with what is already held in it even if the browser does not know it. */
function including(current: string, options: { value: string; label: string }[]) {
  return !current || options.some((o) => o.value === current)
    ? options
    : [{ value: current, label: current }, ...options];
}

export function TimezoneField({ defaultValue = "Africa/Accra" }: { defaultValue?: string }) {
  const ready = useInBrowser();
  const options = useMemo(
    () =>
      including(
        defaultValue,
        ready
          ? Intl.supportedValuesOf("timeZone").map((zone) => ({
              value: zone,
              label: zone.replaceAll("_", " ").replaceAll("/", " / "),
            }))
          : [],
      ),
    [ready, defaultValue],
  );
  return (
    <ComboField label="Timezone" name="timezone" required options={options}
                defaultValue={defaultValue} icon={<Clock className="h-full w-full" />}
                hint="Search by city." />
  );
}

export function CurrencyField({ defaultValue = "GHS" }: { defaultValue?: string }) {
  const ready = useInBrowser();
  const options = useMemo(() => {
    if (!ready) return including(defaultValue, []);
    const names = new Intl.DisplayNames(["en"], { type: "currency" });
    return including(
      defaultValue,
      Intl.supportedValuesOf("currency").map((code) => ({
        value: code,
        label: `${code} · ${names.of(code) ?? code}`,
      })),
    );
  }, [ready, defaultValue]);
  return (
    <ComboField label="Currency" name="currency" required options={options}
                defaultValue={defaultValue} icon={<Wallet className="h-full w-full" />}
                hint="Search by name or code." />
  );
}
