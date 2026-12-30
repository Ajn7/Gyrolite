"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { HeaderBag } from "@/features/commerce/HeaderBag";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";

const HeroShirt = dynamic(
  () =>
    import("@/features/configurator/three/HeroShirt").then((m) => m.HeroShirt),
  { ssr: false },
);

const pad = (n: number) => String(n).padStart(2, "0");

const STEPS = [
  {
    title: "Pick your base",
    body: "Choose a cut and a fabric colour from the curated palette.",
  },
  {
    title: "Add your art",
    body: "Upload logos or images and place them in the print area.",
  },
  {
    title: "Preview in 3D",
    body: "Every change wraps onto the shirt live, from every angle.",
  },
];

const FEATURES = [
  { title: "Text & fonts", body: "Eight typefaces, full styling and alignment." },
  { title: "Layers", body: "Reorder, lock, hide and rename every element." },
  { title: "Front & back", body: "Design both sides independently." },
  { title: "Live 3D texture", body: "Zero-lag updates, no fake previews." },
];

/** Sheet header: bold title, slash-separated spec line, mono meta on the right. */
function SheetHeader({
  title,
  specs,
  label,
  meta,
  as: Tag = "h2",
}: {
  title: React.ReactNode;
  specs: string[];
  label: string;
  meta: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className="border-b border-rule pb-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Tag
            className={
              Tag === "h1"
                ? "text-balance text-4xl font-bold tracking-tight sm:text-5xl"
                : "text-2xl font-bold tracking-tight sm:text-3xl"
            }
          >
            {title}
          </Tag>
          <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm text-neutral-800 sm:text-base">
            {specs.map((s, i) => (
              <span key={s} className="flex gap-3">
                {i > 0 && <span aria-hidden>/</span>}
                {s}
              </span>
            ))}
          </p>
        </div>
        <div className="shrink-0 sm:text-right">
          <div className="text-xs font-bold uppercase tracking-wide sm:text-sm">
            {label}
          </div>
          <div className="meta mt-3 text-neutral-500">{meta}</div>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-[100dvh] bg-white text-neutral-900">
      {/* Nav */}
      <header className="sticky top-0 z-20 border-b border-rule bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-5 sm:px-8">
          <span className="text-sm font-bold uppercase tracking-[0.18em]">
            GYROLITe
          </span>
          <nav className="hidden items-center gap-8 text-[13px] font-medium text-neutral-500 md:flex">
            <a href="#how" className="hover:text-neutral-900">
              How it works
            </a>
            <a href="#features" className="hover:text-neutral-900">
              Features
            </a>
            <Link href="/orders" className="hover:text-neutral-900">Orders</Link>
            <Link href="/designs" className="hover:text-neutral-900">
              My designs
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <HeaderBag />
            <Link href="/configurator">
              <Button variant="primary" size="sm">
                Create your shirt
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-5 pt-10 sm:px-8 sm:pt-14">
        <SheetHeader
          as="h1"
          title="Design your own T-shirt"
          specs={["Upload artwork", "Add text", "Pick a colour", "Preview in 3D"]}
          label="3D Configurator"
          meta="Front / Back / 360°"
        />

        <div className="grid items-center gap-10 py-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="max-w-sm text-lg leading-relaxed text-neutral-600">
              Place your artwork, set the type, choose the fabric, and watch it
              wrap onto a realistic 3D shirt as you work.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/configurator">
                <Button variant="accent" size="lg">
                  Create your shirt
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/designs">
                <Button variant="outline" size="lg">
                  View my designs
                </Button>
              </Link>
            </div>
          </div>

          <figure>
            <div className="relative h-[360px] bg-[#cdc5c0] sm:h-[480px]">
              <HeroShirt />
            </div>
            <figcaption className="mt-4 flex items-center justify-between border-t border-rule pt-4 text-sm font-semibold">
              <span>
                <span className="idx">01</span>Drag to rotate
              </span>
              <span className="meta font-normal text-neutral-500">
                Live preview
              </span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <SheetHeader
          title="Three steps to your shirt"
          specs={["No account", "Runs in your browser"]}
          label="Process"
          meta={`${pad(STEPS.length)} steps`}
        />
        <ol className="grid sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className="border-b border-rule py-8 sm:border-b-0 sm:pr-8 sm:[&:not(:first-child)]:border-l sm:[&:not(:first-child)]:pl-8"
            >
              <div className="meta text-neutral-400">{pad(i + 1)}</div>
              <h3 className="mt-6 text-lg font-bold tracking-tight">
                {s.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-500">
                {s.body}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-5 pb-16 sm:px-8">
        <SheetHeader
          title="A proper design tool"
          specs={["Layers", "Typography", "Two-sided print"]}
          label="Specification"
          meta={`${pad(FEATURES.length)} features`}
        />
        <ul className="grid sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <li
              key={f.title}
              className="border-b border-rule py-8 lg:border-b-0 lg:pr-6 lg:[&:not(:first-child)]:border-l lg:[&:not(:first-child)]:pl-6"
            >
              <h3 className="text-[15px] font-semibold">
                <span className="idx">{pad(i + 1)}</span>
                {f.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-500">
                {f.body}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* CTA */}
      <section className="border-t border-rule">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 py-14 sm:flex-row sm:items-center sm:px-8">
          <div>
            <h2 className="text-balance text-3xl font-bold tracking-tight">
              Ready to make something yours?
            </h2>
            <p className="mt-2 text-neutral-500">
              Start designing in your browser right now.
            </p>
          </div>
          <Link href="/configurator">
            <Button variant="accent" size="lg">
              Create your shirt
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t border-rule">
        <div className="meta mx-auto flex max-w-7xl justify-between px-5 py-6 text-neutral-400 sm:px-8">
          <span>GYROLITe</span>
          <span>3D apparel designer</span>
        </div>
      <nav aria-label="Studio information" className="flex flex-wrap gap-4 px-4 py-3 text-sm"><Link href="/about">About</Link><Link href="/faq">FAQ</Link><Link href="/contact">Contact</Link></nav></footer>
    </div>
  );
}
