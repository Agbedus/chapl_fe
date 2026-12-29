"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { Resource } from "@/lib/access";

import { ProfileDot } from "@/components/profile-completion";
import { ChurchSwitcher } from "@/components/church-switcher";
import { Tooltip } from "@/components/tooltip";
import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import {
  Activity,
  CalendarDays,
  Building2,
  ChevronLeft,
  Church,
  CreditCard,
  Home,
  Layers,
  LogOut,
  Megaphone,
  Mic,
  PanelLeft,
  UserCircle,
  Users,
  Compass,
  MailPlus,
  ShieldCheck,
  History,
  ArrowLeftRight,
  Bell,
  Radio,
  HeartHandshake,
  House as HomeIcon,
 MapPin,
} from "lucide-react";

export type Item = {
  href: string;
  label: string;
  icon: typeof Home;
  tone: string;
  /**
   * Only with one church in scope. A live service belongs to a church:
   * across all of them (platform staff, nothing chosen) there is no room
   * to run, and the entry would open on a page about nobody.
   */
  needsChurch?: boolean;
  /**
   * The resource this page reads. An item with none is for everybody —
   * the dashboard and the account page are the only two.
   *
   * Filtering on this is what stops a member being shown Branches,
   * Everyone and Team & roles and then being 403'd by the API on all
   * three. See `lib/access.ts` for why the table lives in the frontend
   * at all.
   */
  needs?: Resource;
  /** Shown only to platform staff, whatever roles they hold. */
  platformOnly?: boolean;
};

/**
 * Ordered by how widely each section is held, not by the shape of the
 * tree. Every member can open Worship, so it sits under the dashboard; the
 * sections below it thin out as authority narrows, and a member sees a
 * short nav rather than a long one with holes in it.
 *
 * Choosing a church is not here. It is a fact about the person — which
 * churches they belong to — so it lives with them, in the footer and on
 * the account page, as it does in the phone app.
 */
export const SECTIONS: { heading: string; items: Item[] }[] = [
  {
    heading: "Overview",
    items: [
      { href: "/app", label: "Dashboard", icon: Home, tone: "var(--cobalt)" },
      // Where and when the church meets: for everyone in it.
      { href: "/app/about", label: "Your church", icon: MapPin, tone: "var(--violet)" },
    ],
  },
  {
    // What a member comes for.
    heading: "Worship",
    items: [
      { href: "/app/sermons", label: "Sermons", icon: Mic, tone: "var(--ruby)", needs: "sermon" },
      { href: "/app/events", label: "Events", icon: CalendarDays, tone: "var(--violet)", needs: "event" },
      { href: "/app/notices", label: "Notices", icon: Megaphone, tone: "var(--cobalt)", needs: "notice" },
      // Open to everyone: a member checks in and asks for prayer here;
      // a leader opens the service and answers the requests.
      { href: "/app/live", label: "Live service", icon: Radio, tone: "var(--ruby)", needsChurch: true },
      { href: "/app/care", label: "Care", icon: HeartHandshake, tone: "var(--ruby)" },
    ],
  },
  {
    // The weekly records a leader keeps.
    heading: "Records",
    items: [
      { href: "/app/attendance", label: "Attendance", icon: Activity, tone: "var(--gold)", needs: "attendance" },
      { href: "/app/giving", label: "Giving", icon: CreditCard, tone: "var(--emerald)", needs: "donation" },
    ],
  },
  {
    heading: "People",
    items: [
      { href: "/app/people", label: "Everyone", icon: Users, tone: "var(--cobalt)", needs: "user" },
      { href: "/app/households", label: "Households", icon: HomeIcon, tone: "var(--teal)", needs: "user" },
      { href: "/app/invitations", label: "Invitations", icon: MailPlus, tone: "var(--gold)", needs: "membership" },
      { href: "/app/team", label: "Team & roles", icon: ShieldCheck, tone: "var(--ruby)", needs: "assignment" },
    ],
  },
  {
    // The tree, top down: the church, its sites, the groups inside them.
    heading: "Church",
    items: [
      { href: "/app/church", label: "Church", icon: Church, tone: "var(--violet)", needs: "church" },
      { href: "/app/branches", label: "Branches", icon: Building2, tone: "var(--violet)", needs: "branch" },
      { href: "/app/cells", label: "Cells", icon: Compass, tone: "var(--teal)", needs: "cell" },
      { href: "/app/departments", label: "Departments", icon: Layers, tone: "var(--emerald)", needs: "department" },
    ],
  },
  {
    // The trail is not something the church does, it is the record of
    // what was done to it. Gated on `audit_log`, so a cell leader never
    // sees a link they would be refused at.
    heading: "Oversight",
    items: [
      // Platform staff only, and gated on `platformOnly` rather than a
      // resource: "may I check other people's churches" is not
      // something a church role should ever imply.
      { href: "/app/platform", label: "Verification", icon: ShieldCheck, tone: "var(--gold)", platformOnly: true },
      { href: "/app/audit", label: "Audit log", icon: History, tone: "var(--ink-3)", needs: "audit_log" },
    ],
  },
  {
    heading: "You",
    items: [
      { href: "/app/notifications", label: "Notifications", icon: Bell, tone: "var(--ruby)" },
      { href: "/app/account", label: "Account", icon: UserCircle, tone: "var(--ink-3)" },
    ],
  },
];

/**
 * What this person is offered, in sections.
 *
 * Shared by the side nav and the phone's tab bar so the two can never
 * disagree about what somebody may open. Sections whose every item was
 * filtered out disappear with their heading — a "People" heading over
 * nothing reads as a loading bug.
 */
export function permittedSections(allowed: Resource[], isPlatform: boolean, scoped = true) {
  const permitted = new Set(allowed);
  return SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter(
      (item) =>
        (!item.needs || permitted.has(item.needs)) &&
        (!item.platformOnly || isPlatform) &&
        (!item.needsChurch || scoped),
    ),
  })).filter((section) => section.items.length > 0);
}

const COLLAPSE_KEY = "chapl-nav-collapsed";
const RAIL_OPEN = 248;
const RAIL_COLLAPSED = 76;
/** Where the rail is icons-only unless the reader opened it. */
const TABLET = "(max-width: 1023px)";

/**
 * The collapsed preference lives in localStorage, which the server cannot
 * see. `useSyncExternalStore` is the sanctioned way to read it without a
 * hydration mismatch — the server renders the expanded default and the
 * client corrects it after hydration, with no setState in an effect.
 */
const collapseStore = {
  subscribe(onChange: () => void) {
    const tablet = window.matchMedia(TABLET);
    window.addEventListener("storage", onChange);
    window.addEventListener("chapl:nav", onChange);
    tablet.addEventListener("change", onChange);
    return () => {
      window.removeEventListener("storage", onChange);
      window.removeEventListener("chapl:nav", onChange);
      tablet.removeEventListener("change", onChange);
    };
  },
  /*
   * A choice the reader made wins. Without one, a tablet (the rail shows
   * from 768px, where the phone's tab bar ends) gets the icons only, so a
   * portrait iPad keeps its width for the page, and a wider screen gets
   * the labels.
   */
  get() {
    try {
      const saved = localStorage.getItem(COLLAPSE_KEY);
      if (saved === "1") return true;
      if (saved === "0") return false;
    } catch {
      /* private mode: fall through to the width */
    }
    return window.matchMedia(TABLET).matches;
  },
  set(value: boolean) {
    try {
      localStorage.setItem(COLLAPSE_KEY, value ? "1" : "0");
    } catch {
      /* private mode — the session default is fine */
    }
    window.dispatchEvent(new Event("chapl:nav"));
  },
};

/**
 * A rail that hangs inside the viewport rather than sitting flush against
 * it — inset on every side, so the page reads as a surface the nav floats
 * over.
 *
 * The active marker is one element that slides between items rather than a
 * class toggled per link. Moving a single node is what makes the change
 * feel continuous instead of instantaneous, and it means only one thing
 * animates no matter how long the list grows.
 */
export function AppNav({
  churchName,
  userName,
  userEmail,
  signOutAction,
  allowed,
  isPlatform = false,
  profileIncomplete = false,
  canSwitch = false,
  userAvatar = null,
  churchId = null,
  roleLabel = "Member",
}: {
  churchName: string | null;
  userName: string;
  userEmail: string;
  signOutAction: () => Promise<void>;
  /** Platform staff see the verification queue; nobody else does. */
  isPlatform?: boolean;
  profileIncomplete?: boolean;
  /** More than one church to work in, so the footer offers the switch. */
  canSwitch?: boolean;
  /** Their photo, where they have set one; initials otherwise. */
  userAvatar?: string | null;
  /** The church in effect, or null for every church. */
  churchId?: string | null;
  /** What they are here — "Church admin", "Cell leader", "Member". */
  roleLabel?: string;
  /**
   * Resources this person can read, worked out on the server.
   *
   * A plain array rather than the `Me` record: only things that
   * serialise cross into a Client Component, and the nav has no business
   * with the rest of a person's identity anyway.
   */
  allowed: Resource[];
}) {
  const pathname = usePathname();

  // Platform staff with no church chosen are across all of them.
  const sections = permittedSections(allowed, isPlatform, !(isPlatform && !churchId));

  const collapsed = useSyncExternalStore(
    collapseStore.subscribe,
    collapseStore.get,
    () => false, // the server has no localStorage; expanded is the default
  );
  const asideRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);

  /*
   * The rail's width is a transition, and everything beside it used to
   * re-flow on every frame of it: each chart rebuilt its SVG on resize,
   * the map resized its canvas, eighteen times in 300ms. Instead the
   * content column is pinned at the width it will end at the moment the
   * toggle is pressed, so it lays out and draws once and then only slides
   * beside the moving rail (the shell clips the overhang). It lets go when
   * the rail lands, at which point its width is already right.
   */
  const settle = useRef<(() => void) | null>(null);
  const toggle = useCallback(() => {
    const next = !collapsed;
    // Pressed again mid-move: unpin first, so the measure below is real.
    settle.current?.();
    const aside = asideRef.current;
    const main = document.querySelector<HTMLElement>("[data-app-main]");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (aside && main && !still) {
      const final = main.offsetWidth + aside.offsetWidth - (next ? RAIL_COLLAPSED : RAIL_OPEN);
      main.style.flex = "none";
      main.style.width = `${final}px`;
      let timer = 0;
      const release = (event?: TransitionEvent) => {
        if (event && (event.target !== aside || event.propertyName !== "width")) return;
        aside.removeEventListener("transitionend", release);
        window.clearTimeout(timer);
        settle.current = null;
        main.style.flex = "";
        main.style.width = "";
      };
      settle.current = () => release();
      aside.addEventListener("transitionend", release);
      // In case the transition never ends (a hidden tab, a cancelled run).
      timer = window.setTimeout(() => release(), 500);
    }
    collapseStore.set(next);
  }, [collapsed]);

  // Longest matching href wins, so a detail page keeps its section lit.
  const activeHref = SECTIONS.flatMap((s) => s.items)
    .map((i) => i.href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];

  // The marker's position is four numbers the browser needs, not data the
  // tree does, so it is written to the node: measuring into state rendered
  // the whole rail, tooltips and all, on every frame of a resize.
  useEffect(() => {
    const list = listRef.current;
    const marker = markerRef.current;
    if (!list || !marker) return;

    let placed = false;
    const measure = () => {
      const el = activeHref ? list.querySelector<HTMLElement>(`[data-href="${activeHref}"]`) : null;
      if (!el) {
        marker.style.opacity = "0";
        placed = false;
        return;
      }
      // The first placement lands where it is; only moves between items glide.
      if (!placed) marker.style.transition = "none";
      marker.style.top = `${el.offsetTop}px`;
      marker.style.height = `${el.offsetHeight}px`;
      marker.style.left = `${el.offsetLeft}px`;
      marker.style.width = `${el.offsetWidth}px`;
      marker.style.opacity = "1";
      if (!placed) {
        void marker.offsetWidth;
        marker.style.transition = "";
        placed = true;
      }
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [activeHref, collapsed]);

  return (
    <aside
      ref={asideRef}
      data-collapsed={collapsed || undefined}
      className="group/nav sticky top-4 z-30 hidden h-[calc(100vh-2rem)] shrink-0
                 flex-col
                 transition-[width] duration-300 ease-out md:flex
                 motion-reduce:transition-none"
      style={{ width: collapsed ? RAIL_COLLAPSED : RAIL_OPEN }}
      aria-label="Sections"
    >
      {/*
        Church badge and the collapse control.

        Expanded, the toggle sits at the right of the row where a control
        acting on the panel belongs. Collapsed there is no right-hand side
        left — the rail is 76px and the badge fills it — so the toggle
        moves on top of the badge and waits for a hover. The badge is the
        only thing in that row, which makes it the one place the cursor
        will already be.
      */}
      {/* Collapsed, everything in the rail shares one centre line; open,
          everything lines up on the left. */}
      <div className={`group/brand relative flex items-center py-4 ${collapsed ? "justify-center" : "gap-2.5 px-4"}`}>
        <span
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[11px] font-bold
                     transition-opacity duration-150 motion-reduce:transition-none"
          style={{
            background:
              "var(--accent)",
            color: "var(--accent-ink)",
          }}
          title={churchName ?? "All churches"}
        >
          {(churchName ?? "ALL").slice(0, 2).toUpperCase()}
        </span>

        <span
          className="min-w-0 flex-1 overflow-hidden transition-[opacity,width] duration-200
                     motion-reduce:transition-none"
          style={{ opacity: collapsed ? 0 : 1, width: collapsed ? 0 : "auto", display: collapsed ? "none" : undefined }}
        >
          <span className="block truncate text-[13px] font-semibold text-ink">
            {churchName ?? "All churches"}
          </span>
          <span className="block truncate text-[11px] text-ink-3">Christli</span>
        </span>

        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
          aria-expanded={!collapsed}
          className={
            collapsed
              ? `absolute left-1/2 top-4 grid h-9 w-9 -translate-x-1/2 place-items-center rounded-xl
                 border border-line bg-paper text-ink opacity-0
                 transition-opacity duration-150
                 group-hover/brand:opacity-100 focus-visible:opacity-100
                 motion-reduce:transition-none`
              : `grid h-7 w-7 shrink-0 place-items-center rounded-lg text-ink-3
                 transition-colors hover:bg-sunk hover:text-ink`
          }
        >
          {collapsed ? (
            <PanelLeft className="h-4 w-4" strokeWidth={1.9} />
          ) : (
            <ChevronLeft className="h-4 w-4" strokeWidth={1.9} />
          )}
        </button>
      </div>

      {/* items */}
      {/* Up and down only. Anything wider than the rail (a hidden heading,
          a hidden name) would let the whole list slide sideways. */}
      <div ref={listRef} className="relative flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-3 pb-3">
        {/* Sized to the item itself, so collapsed it is a square around
            the icon rather than a bar with padding trailing off right. */}
        <span
          ref={markerRef}
          aria-hidden
          className="pointer-events-none absolute rounded-xl bg-sunk opacity-0
                     transition-[top,height,left,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]
                     motion-reduce:transition-none"
        />

        {/* Account lives once, in the footer with the person's name and
            photo — listing it here as well put "you" in the nav twice. */}
        {sections
          .map((s) => ({ ...s, items: s.items.filter((i) => i.href !== "/app/account") }))
          .filter((s) => s.items.length > 0)
          .map((section) => (
          <div key={section.heading} className="mb-5">
            <p
              className="eyebrow truncate px-3 pb-2 text-ink-3 transition-opacity duration-200
                         motion-reduce:transition-none"
              style={{ opacity: collapsed ? 0 : 1 }}
            >
              {section.heading}
            </p>

            <ul className="space-y-1">
              {section.items.map((item) => {
                const active = item.href === activeHref;
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    {/* Collapsed, the item is an icon and nothing else, so
                        it needs a real label rather than the OS one. */}
                    <Tooltip label={item.label} disabled={!collapsed}>
                    <Link
                      href={item.href}
                      data-href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`group/item relative flex items-center rounded-xl
                                 text-[13.5px] font-medium transition-[color,transform] duration-150
                                 ease-[cubic-bezier(0.22,1,0.36,1)]
                                 motion-reduce:transition-none ${
                                   // Collapsed: a 44px square, icon dead centre.
                                   collapsed ? "mx-auto h-11 w-11 justify-center" : "gap-3 px-3 py-2.5"
                                 }`}
                      style={{ color: active ? "var(--ink)" : "var(--ink-2)" }}
                    >
                      <Icon
                        className="h-[18px] w-[18px] shrink-0 transition-colors duration-150
                                   motion-reduce:transition-none"
                        strokeWidth={1.9}
                        style={{ color: active ? item.tone : undefined }}
                      />
                      <span
                        className="min-w-0 flex-1 truncate transition-[opacity,transform] duration-200
                                   motion-reduce:transition-none"
                        style={{
                          opacity: collapsed ? 0 : 1,
                          transform: collapsed ? "translateX(-4px)" : "none",
                          // Out of the flow when collapsed, so it cannot push
                          // the icon off centre; still the link's name.
                          position: collapsed ? "absolute" : undefined,
                          insetInline: collapsed ? 0 : undefined,
                          pointerEvents: collapsed ? "none" : undefined,
                        }}
                      >
                        {item.label} {item.href === "/app/account" && <ProfileDot incomplete={profileIncomplete} />}
                      </span>
                      <span
                        aria-hidden
                        className="h-1.5 w-1.5 shrink-0 rounded-full transition-opacity duration-200
                                   motion-reduce:transition-none"
                        style={{
                          background: item.tone,
                          opacity: active && !collapsed ? 1 : 0,
                          display: collapsed ? "none" : undefined,
                        }}
                      />
                    </Link>
                    </Tooltip>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      {/* who */}
      <div className="border-t border-line px-3 py-3">
        <Link href="/app/account#complete-profile" className={`flex items-center rounded-xl ${collapsed ? "mx-auto h-11 w-11 justify-center" : "gap-3 px-3 py-2"}`} aria-label={profileIncomplete ? "Complete your profile" : "Your profile"}>
          <span
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11px] font-semibold"
            style={{
              background: "color-mix(in oklab, var(--violet) 14%, transparent)",
              color: "var(--violet)",
            }}
          >
            {userAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element -- the API serves it; no loader to configure
              <img src={userAvatar} alt="" className="h-full w-full rounded-full object-cover" />
            ) : (
              userName.slice(0, 1).toUpperCase()
            )}
            <ProfileDot incomplete={profileIncomplete} />
          </span>
          <span
            className="min-w-0 flex-1 overflow-hidden transition-opacity duration-200
                       motion-reduce:transition-none"
            style={{ opacity: collapsed ? 0 : 1, display: collapsed ? "none" : undefined }}
          >
            <span className="block truncate text-[12.5px] font-medium text-ink">{userName}</span>
            <span className="block truncate text-[11px] text-ink-3" title={userEmail}>{roleLabel}</span>
          </span>
        </Link>

        {canSwitch && (
          <Tooltip label="Switch church" disabled={!collapsed}>
            {/* Collapsed, the list opens beside the rail rather than over it. */}
            <ChurchSwitcher
              current={churchId}
              side={collapsed ? "right" : "bottom"}
              className={`mt-1 flex items-center rounded-xl text-[13.5px] font-medium text-ink-2
                         transition-colors hover:bg-sunk hover:text-ink ${
                           collapsed ? "mx-auto h-11 w-11 justify-center" : "w-full gap-3 px-3 py-2.5"
                         }`}
            >
              <ArrowLeftRight className="h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />
              <span
                className="truncate transition-opacity duration-200 motion-reduce:transition-none"
                style={{ opacity: collapsed ? 0 : 1, display: collapsed ? "none" : undefined }}
              >
                Switch church
              </span>
            </ChurchSwitcher>
          </Tooltip>
        )}

        <form action={signOutAction}>
          <button
            type="submit"
            title={collapsed ? "Sign out" : undefined}
            className={`flex items-center rounded-xl text-[13.5px] font-medium text-ink-2
                       transition-colors hover:bg-sunk hover:text-ink ${
                         collapsed ? "mx-auto h-11 w-11 justify-center" : "w-full gap-3 px-3 py-2.5"
                       }`}
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />
            <span
              className="truncate transition-opacity duration-200 motion-reduce:transition-none"
              style={{ opacity: collapsed ? 0 : 1, display: collapsed ? "none" : undefined }}
            >
              Sign out
            </span>
          </button>
        </form>
      </div>
    </aside>
  );
}
