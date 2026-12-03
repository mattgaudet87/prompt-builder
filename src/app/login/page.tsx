"use client";

import { useState } from "react";

export default function Login() {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: pw }),
    });
    if (res.ok) {
      window.location.href = "/";
      return;
    }
    const data = await res.json().catch(() => ({}));
    setErr(data.error ?? "Something went wrong");
    setBusy(false);
  }

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-6">
      <form onSubmit={submit} className="w-full max-w-sm rounded-xl border border-border bg-surface p-8">
        <h1 className="mb-1 text-xl font-semibold text-gold">Wolf Prompt Builder</h1>
        <p className="mb-6 text-sm text-muted">Enter the password to continue.</p>
        <input
          type="password"
          autoFocus
          autoComplete="current-password"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          placeholder="Password"
          className="mb-3 w-full rounded-lg border border-border bg-bg px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
        />
        {err && <p className="mb-3 text-sm text-red-400">{err}</p>}
        <button disabled={busy || !pw} className="w-full rounded-lg bg-gold py-2.5 font-medium text-bg transition hover:brightness-110 disabled:opacity-40">
          {busy ? "Checking…" : "Enter"}
        </button>
      </form>
    </main>
  );
}
