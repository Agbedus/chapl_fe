"use client";

/**
 * The root layout itself failed, so nothing of it is here: no fonts, no
 * theme, no stylesheet. Plain HTML in the product's colours, following
 * the system's light or dark, and a way to try again.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = typeof error === "object" && error && "digest" in error ? String(error.digest) : null;
  return (
    <html lang="en">
      <head>
        <title>Something went wrong — Christli</title>
        <meta name="color-scheme" content="light dark" />
      </head>
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          background: "Canvas",
          color: "CanvasText",
        }}
      >
        <main style={{ maxWidth: 380, padding: 24 }}>
          <p style={{ fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase", opacity: 0.6 }}>Christli</p>
          <h1 style={{ fontSize: 24, margin: "12px 0" }}>Something went wrong</h1>
          <p style={{ fontSize: 14, lineHeight: 1.6, opacity: 0.8 }}>
            The page could not be loaded. Trying again is safe.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ marginTop: 16, padding: "10px 16px", borderRadius: 12, border: 0, background: "#2b50e8", color: "#fff", fontSize: 14, cursor: "pointer" }}
          >
            Try again
          </button>
          {digest && <p style={{ marginTop: 24, fontSize: 12, opacity: 0.6 }}>Reference {digest}</p>}
        </main>
      </body>
    </html>
  );
}
