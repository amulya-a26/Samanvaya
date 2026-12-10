"use client";
// TEMPORARY backend test page (Amulya). Shailendra's real UI replaces this file.
import { useState } from "react";

const SAMPLE =
  "Hi, we need a modern website for our bakery ASAP. It should have a contact form and an online menu. We also want customers to be able to place pickup orders. Keep it simple.";

export default function Page() {
  const [text, setText] = useState(SAMPLE);
  const [result, setResult] = useState<string>("");
  const [loading, setLoading] = useState(false);

  async function run() {
    setLoading(true);
    setResult("");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request: text }),
      });
      setResult(JSON.stringify(await res.json(), null, 2));
    } catch (e) {
      setResult(String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}>
      <h1>BriefReady — backend test console</h1>
      <p style={{ color: "#666" }}>Temporary page for testing <code>POST /api/analyze</code>.</p>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} style={{ width: "100%", fontSize: 14 }} />
      <button onClick={run} disabled={loading} style={{ marginTop: 8, padding: "8px 16px" }}>
        {loading ? "Analysing…" : "Analyse"}
      </button>
      {result && (
        <pre style={{ background: "#f5f5f5", padding: 16, overflow: "auto", fontSize: 12, whiteSpace: "pre-wrap" }}>{result}</pre>
      )}
    </main>
  );
}
