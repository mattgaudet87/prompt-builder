import Link from "next/link";

const cards = [
  { emoji: "🌇", title: "Image Generation", desc: "Build prompts for AI images and photo edits", href: "/image" },
  { emoji: "📝", title: "Writing & Editing", desc: "Prompts for drafting and polishing text" },
  { emoji: "🎥", title: "Video Generation", desc: "Prompts for AI video clips" },
  { emoji: "✂️", title: "Video Editing", desc: "Prompts for cutting and editing video" },
];

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <h1 className="mb-10 text-center text-3xl font-semibold">What kind of prompt do you need?</h1>
      <div className="grid gap-5 sm:grid-cols-2">
        {cards.map((c) => {
          const inner = (
            <>
              <div className="mb-3 text-4xl">{c.emoji}</div>
              <div className="text-xl font-medium">{c.title}</div>
              <div className="mt-1 text-sm text-muted">{c.desc}</div>
              {!c.href && (
                <span className="absolute right-4 top-4 rounded-full border border-border px-2.5 py-0.5 text-xs text-muted">
                  Coming soon
                </span>
              )}
            </>
          );
          return c.href ? (
            <Link
              key={c.title}
              href={c.href}
              className="relative rounded-xl border border-border bg-surface p-7 transition hover:-translate-y-0.5 hover:border-gold"
            >
              {inner}
            </Link>
          ) : (
            <div key={c.title} className="relative cursor-not-allowed rounded-xl border border-border bg-surface/50 p-7 opacity-50">
              {inner}
            </div>
          );
        })}
      </div>
    </main>
  );
}
