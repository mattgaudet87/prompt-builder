import Link from "next/link";

export default function ImageHome() {
  const cards = [
    { href: "/image/create", title: "Create something new", desc: "Generate an image from scratch", emoji: "✨" },
    { href: "/image/edit", title: "Edit an existing image", desc: "Change a photo you already have", emoji: "🖌️" },
  ];
  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <Link href="/" className="text-sm text-muted hover:text-gold">← All categories</Link>
      <h1 className="mb-10 mt-3 text-3xl font-semibold">🌇 Image Generation</h1>
      <div className="grid gap-5 sm:grid-cols-2">
        {cards.map((c) => (
          <Link key={c.href} href={c.href} className="rounded-xl border border-border bg-surface p-8 transition hover:-translate-y-0.5 hover:border-gold">
            <div className="mb-3 text-4xl">{c.emoji}</div>
            <div className="text-xl font-medium">{c.title}</div>
            <div className="mt-1 text-sm text-muted">{c.desc}</div>
          </Link>
        ))}
      </div>
    </main>
  );
}
