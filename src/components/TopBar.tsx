"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function TopBar() {
  const path = usePathname();
  if (path === "/login") return null;
  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    window.location.href = "/login";
  }
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1500px] items-center justify-between px-6">
        <Link href="/" className="text-lg font-semibold tracking-wide text-gold hover:opacity-80">
          Wolf Prompt Builder
        </Link>
        <div className="flex items-center gap-1">
          <Link href="/saved" className="rounded-md px-3 py-1.5 text-sm text-muted transition hover:bg-surface hover:text-ink">
            ⭐️ My Saved Prompts
          </Link>
          <button onClick={logout} className="rounded-md px-3 py-1.5 text-sm text-muted transition hover:bg-surface hover:text-ink">
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
