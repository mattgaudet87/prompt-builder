import Link from "next/link";

export default function TopBar() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1500px] items-center justify-between px-6">
        <Link href="/" className="text-lg font-semibold tracking-wide text-gold hover:opacity-80">
          Wolf Prompt Builder
        </Link>
        <Link
          href="/saved"
          className="rounded-md px-3 py-1.5 text-sm text-muted transition hover:bg-surface hover:text-ink"
        >
          ⭐️ My Saved Prompts
        </Link>
      </div>
    </header>
  );
}
