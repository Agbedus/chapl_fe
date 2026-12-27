"use client";

/**
 * Where a place is, set by pointing at it.
 *
 * Three ways in, because a church secretary has whichever of them they
 * have: tap the map (and drag the pin), "Use where I am" while standing
 * at the building, or paste a Google Maps link or a pair of numbers. It
 * posts `latitude` and `longitude`, which is all the record holds.
 *
 * The map is the same OpenFreeMap one the members see, behind the same
 * consent, and is only fetched once this field is actually on screen.
 */

import "maplibre-gl/dist/maplibre-gl.css";

import { Loader2, LocateFixed, MapPinned, X } from "lucide-react";
import type { Map as MapView, Marker } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";

import { saveConsent, useConsent } from "@/components/consent";
import { allows } from "@/lib/consent";
import { readPlace, type Spot } from "@/lib/place";

const STYLE = {
  light: "https://tiles.openfreemap.org/styles/liberty",
  dark: "https://tiles.openfreemap.org/styles/dark",
};

const round = (n: number) => Math.round(n * 1e6) / 1e6;

export function PlaceField({
  latitude,
  longitude,
  near,
}: {
  latitude?: number | null;
  longitude?: number | null;
  /** Where to open the map when there is no pin yet. */
  near?: Spot;
}) {
  const [spot, setSpot] = useState<Spot | null>(
    latitude != null && longitude != null ? { latitude, longitude } : null,
  );
  const [finding, setFinding] = useState(false);
  const [problem, setProblem] = useState("");
  const { consent } = useConsent();
  const maps = allows(consent, "maps");

  /** `look` moves the map to the pin, for a place that did not come off it. */
  const view = useRef<{ look: (at: Spot) => void } | null>(null);

  function put(at: Spot | null, look = false) {
    const next = at && { latitude: round(at.latitude), longitude: round(at.longitude) };
    setProblem("");
    setSpot(next);
    if (next && look) view.current?.look(next);
  }

  function locate() {
    if (!navigator.geolocation) {
      setProblem("This browser cannot tell where it is.");
      return;
    }
    setFinding(true);
    setProblem("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setFinding(false);
        put({ latitude: coords.latitude, longitude: coords.longitude }, true);
      },
      (error) => {
        setFinding(false);
        setProblem(
          error.code === error.PERMISSION_DENIED
            ? "Location is blocked for this site. Allow it in the browser, or tap the map."
            : "Your location could not be found. Tap the map instead.",
        );
      },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  }

  function paste(text: string, field: HTMLInputElement) {
    if (!text.trim()) return;
    const found = readPlace(text);
    if (found) {
      put(found, true);
      field.value = "";
    } else {
      setProblem(
        /goo\.gl|maps\.app/i.test(text)
          ? "A short link hides the place. Open it, then copy the long address from the bar."
          : "No coordinates in that. Try “5.7060, -0.1660” or a full map link.",
      );
    }
  }

  return (
    <fieldset className="space-y-2">
      <legend className="pick-label">
        On the map <span className="font-normal text-ink-3">· optional</span>
      </legend>
      <input type="hidden" name="latitude" value={spot ? String(spot.latitude) : ""} />
      <input type="hidden" name="longitude" value={spot ? String(spot.longitude) : ""} />

      {maps ? (
        <PickMap spot={spot} near={near} onPick={put} view={view} />
      ) : (
        <div className="place-map place-off">
          <button
            type="button"
            className="btn btn-quiet btn-sm"
            onClick={() => saveConsent({ video: allows(consent, "video"), maps: true })}
          >
            <MapPinned className="h-3.5 w-3.5" aria-hidden /> Show the map
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-quiet btn-sm" onClick={locate} disabled={finding}>
          {finding
            ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
            : <LocateFixed className="h-3.5 w-3.5" aria-hidden />}
          Use where I am
        </button>
        <input
          type="text"
          aria-label="Paste a map link or coordinates"
          placeholder="Or paste a map link"
          className="h-10 min-w-[10rem] flex-1 rounded-xl border border-line bg-paper px-3 text-[13px]
                     text-ink placeholder:text-ink-3 hover:border-line-strong focus:border-transparent
                     focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          onPaste={(event) => {
            const text = event.clipboardData.getData("text");
            if (!readPlace(text)) return;
            event.preventDefault();
            paste(text, event.currentTarget);
          }}
          onBlur={(event) => paste(event.currentTarget.value, event.currentTarget)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            // Not "Next": this Enter is about the link.
            event.preventDefault();
            event.stopPropagation();
            paste(event.currentTarget.value, event.currentTarget);
          }}
        />
      </div>

      {spot && (
        <p className="flex items-center gap-2 text-[12px] text-ink-3">
          <span className="tnum">{spot.latitude}, {spot.longitude}</span>
          <button type="button" className="quick inline-flex items-center gap-1" onClick={() => put(null)}>
            <X className="h-3 w-3" aria-hidden /> Remove pin
          </button>
        </p>
      )}
      {problem && <p role="alert" className="text-[12px]" style={{ color: "var(--ruby)" }}>{problem}</p>}
    </fieldset>
  );
}

function PickMap({
  spot,
  near,
  onPick,
  view,
}: {
  spot: Spot | null;
  near?: Spot;
  onPick: (at: Spot) => void;
  view: React.RefObject<{ look: (at: Spot) => void } | null>;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapView | null>(null);
  const pin = useRef<Marker | null>(null);
  const [failed, setFailed] = useState(false);
  // The map is built once; these are read when it needs them.
  const now = useRef({ spot, near, onPick });
  const drawPin = useRef<() => void>(() => {});

  useEffect(() => {
    now.current = { spot, near, onPick };
    drawPin.current();
  });

  useEffect(() => {
    const node = box.current;
    if (!node) return;
    let cancelled = false;
    let teardown = () => {};

    async function build(node: HTMLDivElement) {
      const maplibre = await import("maplibre-gl");
      if (cancelled) return;
      maplibre.setWorkerUrl(`/vendor/maplibre-gl-worker-${maplibre.getVersion()}.mjs`);
      const at = now.current.spot ?? now.current.near;
      let made: MapView;
      try {
        made = new maplibre.Map({
          container: node,
          style: STYLE[document.documentElement.classList.contains("dark") ? "dark" : "light"],
          center: at ? [at.longitude, at.latitude] : [0, 10],
          zoom: now.current.spot ? 15 : at ? 11 : 1,
          attributionControl: { compact: true },
          cooperativeGestures: true,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
        });
      } catch {
        setFailed(true); // No WebGL: the other two ways still work.
        return;
      }
      made.touchZoomRotate.disableRotation();
      made.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
      made.on("click", (event) => now.current.onPick({ latitude: event.lngLat.lat, longitude: event.lngLat.lng }));
      map.current = made;

      drawPin.current = () => {
        const here = now.current.spot;
        if (!here) {
          pin.current?.remove();
          pin.current = null;
          return;
        }
        if (!pin.current) {
          const el = document.createElement("span");
          el.className = "place-pin";
          const marker = new maplibre.Marker({ element: el, draggable: true })
            .setLngLat([here.longitude, here.latitude])
            .addTo(made);
          marker.on("dragend", () => {
            const moved = marker.getLngLat();
            now.current.onPick({ latitude: moved.lat, longitude: moved.lng });
          });
          pin.current = marker;
        } else {
          pin.current.setLngLat([here.longitude, here.latitude]);
        }
      };
      drawPin.current();
      view.current = {
        look: (to) => made.jumpTo({ center: [to.longitude, to.latitude], zoom: Math.max(made.getZoom(), 15) }),
      };

      teardown = () => {
        drawPin.current = () => {};
        view.current = null;
        pin.current?.remove();
        pin.current = null;
        made.remove();
        map.current = null;
      };
    }

    // A form's later steps are in the document but hidden: wait to be seen
    // before fetching anything.
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      seen.disconnect();
      void build(node);
    });
    seen.observe(node);

    return () => {
      cancelled = true;
      seen.disconnect();
      teardown();
    };
  }, [view]);

  return (
    <div className="place-map">
      {failed
        ? <p className="place-off-note">The map cannot be drawn here. Paste a link or use your location.</p>
        : <div ref={box} className="place-canvas" />}
    </div>
  );
}
