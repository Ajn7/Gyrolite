"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { HeaderBag } from "@/features/commerce/HeaderBag";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import {
  Reveal,
  useCoarsePointer,
  useParallax,
  useScrolled,
} from "@/components/motion";

const HeroShirt = dynamic(
  () =>
    import("@/features/configurator/three/HeroShirt").then((m) => m.HeroShirt),
  { ssr: false },
);

const pad = (n: number) => String(n).padStart(2, "0");

type NavItem = { href: string; label: string; anchor?: boolean };
const NAV: NavItem[] = [
  { href: "#how", label: "How it works", anchor: true },
  { href: "#features", label: "Features", anchor: true },
  { href: "/orders", label: "Orders" },
  { href: "/designs", label: "My designs" },
];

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

type Feature = { title: string; body: string; span: string; dark?: boolean };
const FEATURES: Feature[] = [
  {
    title: "Text & fonts",
    body: "Eight typefaces, full styling and alignment.",
    span: "lg:col-span-2",
  },
  {
    title: "Layers",
    body: "Reorder, lock, hide and rename every element.",
    span: "lg:col-span-1",
  },
  {
    title: "Front & back",
    body: "Design both sides independently.",
    span: "lg:col-span-1",
  },
  {
    title: "Live 3D texture",
    body: "Zero-lag updates, no fake previews.",
    span: "lg:col-span-2",
    dark: true,
  },
];

function NavLink({
  item,
  onClick,
  className,
}: {
  item: NavItem;
  onClick?: () => void;
  className?: string;
}) {
  const cls = cn("transition-colors", className);
  return item.anchor ? (
    <a href={item.href} onClick={onClick} className={cls}>
      {item.label}
    </a>
  ) : (
    <Link href={item.href} onClick={onClick} className={cls}>
      {item.label}
    </Link>
  );
}

function Navbar() {
  const scrolled = useScrolled(8);
  const [open, setOpen] = useState(false);
  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled || open ? "glass border-b border-black/5" : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="text-sm font-bold uppercase tracking-[0.2em]">
          GYROLITe
        </Link>
        <nav className="hidden items-center gap-9 text-[13px] font-medium text-[#6e6e73] md:flex">
          {NAV.map((i) => (
            <NavLink key={i.href} item={i} className="hover:text-black" />
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <HeaderBag />
          <Link href="/configurator" className="hidden sm:block">
            <Button
              variant="accent"
              size="sm"
              className="rounded-full px-5 transition-all hover:scale-[1.03] active:scale-95"
            >
              Create your shirt
            </Button>
          </Link>
          <button
            type="button"
            aria-label="Toggle menu"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center md:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {/* Mobile drawer */}
      <div
        className={cn(
          "glass overflow-hidden transition-[max-height,opacity] duration-300 md:hidden",
          open
            ? "max-h-96 border-b border-black/5 opacity-100"
            : "max-h-0 opacity-0",
        )}
      >
        <nav className="flex flex-col gap-1 px-5 py-4 text-base font-medium">
          {NAV.map((i) => (
            <NavLink
              key={i.href}
              item={i}
              onClick={() => setOpen(false)}
              className="rounded-xl px-3 py-2.5 text-neutral-800 hover:bg-black/5"
            />
          ))}
          <Link
            href="/configurator"
            onClick={() => setOpen(false)}
            className="mt-2"
          >
            <Button variant="accent" className="w-full rounded-full">
              Create your shirt
            </Button>
          </Link>
        </nav>
      </div>
    </header>
  );
}

function Hero() {
  const coarse = useCoarsePointer();
  const stage = useParallax(0.05);
  return (
    <section className="relative overflow-hidden bg-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_28%,#eeeef1_0%,#ffffff_72%)]"
      />
      <div className="relative mx-auto flex min-h-[100svh] max-w-6xl flex-col px-5 pt-24 sm:px-8 sm:pt-28">
        <div className="text-center">
          <Reveal as="p" className="meta text-[#86868b]">
            3D Configurator
          </Reveal>
          <Reveal
            as="h1"
            delay={80}
            className="mx-auto mt-4 max-w-4xl text-balance text-[clamp(2.6rem,7vw,5.5rem)] font-bold leading-[0.98] tracking-[-0.03em]"
          >
            Design your own T-shirt
          </Reveal>
          <Reveal
            as="p"
            delay={160}
            className="mx-auto mt-5 max-w-xl text-[clamp(1rem,2.2vw,1.35rem)] leading-relaxed text-[#6e6e73]"
          >
            Place your artwork, set the type, choose the fabric, and watch it
            wrap onto a realistic 3D shirt as you work.
          </Reveal>
          <Reveal
            delay={240}
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <Link href="/configurator">
              <Button
                variant="accent"
                size="lg"
                className="rounded-full px-8 transition-all hover:scale-[1.03] hover:shadow-[0_10px_40px_-10px_rgba(0,0,0,0.45)] active:scale-95"
              >
                Create your shirt
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/designs">
              <Button
                variant="outline"
                size="lg"
                className="rounded-full border-black/15 bg-white/60 px-8 text-neutral-900 transition-all hover:scale-[1.03] hover:bg-white hover:text-neutral-900"
              >
                View my designs
              </Button>
            </Link>
          </Reveal>
        </div>

        <Reveal delay={320} className="relative mt-6 flex-1 sm:mt-10">
          <div
            ref={stage}
            className="relative mx-auto h-[clamp(320px,50vh,600px)] w-full"
            style={{ touchAction: "pan-y" }}
          >
            <HeroShirt enableRotate={!coarse} />
            <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2">
              <span className="glass inline-flex items-center gap-2 rounded-full border border-black/5 px-4 py-1.5 text-xs font-medium text-neutral-700 shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-black/60" />
                {coarse ? "Rotating live" : "Drag to rotate"}
              </span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Process() {
  return (
    <section id="how" className="scroll-mt-20 bg-[#f5f5f7]">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Reveal as="p" className="meta text-[#86868b]">
            Process
          </Reveal>
          <Reveal
            as="h2"
            delay={60}
            className="mt-4 text-[clamp(2rem,4.5vw,3.25rem)] font-bold leading-[1.03] tracking-[-0.03em]"
          >
            Three steps to your shirt
          </Reveal>
          <Reveal as="p" delay={120} className="mt-4 max-w-sm text-lg text-[#6e6e73]">
            No account. It runs entirely in your browser.
          </Reveal>
        </div>
        <ol className="flex flex-col">
          {STEPS.map((s, i) => (
            <Reveal
              as="li"
              key={s.title}
              delay={i * 80}
              className="border-t border-black/10 py-8 first:border-t-0 sm:py-10"
            >
              <div className="meta text-[#a1a1a6]">{pad(i + 1)}</div>
              <h3 className="mt-4 text-[clamp(1.4rem,3vw,2rem)] font-semibold tracking-[-0.02em]">
                {s.title}
              </h3>
              <p className="mt-2 max-w-md text-base leading-relaxed text-[#6e6e73]">
                {s.body}
              </p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section id="features" className="scroll-mt-20 bg-white">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="mb-10 sm:mb-14">
          <Reveal as="p" className="meta text-[#86868b]">
            Specification
          </Reveal>
          <Reveal
            as="h2"
            delay={60}
            className="mt-4 max-w-2xl text-[clamp(2rem,4.5vw,3.25rem)] font-bold leading-[1.03] tracking-[-0.03em]"
          >
            A proper design tool
          </Reveal>
        </div>
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal
              key={f.title}
              delay={(i % 2) * 80}
              className={cn(
                "group flex min-h-[200px] flex-col justify-between rounded-[28px] p-8 transition-all duration-500 hover:-translate-y-1 sm:min-h-[260px] sm:p-10",
                f.span,
                f.dark
                  ? "bg-[#0a0a0a] text-white hover:shadow-[0_30px_80px_-30px_rgba(0,0,0,0.6)]"
                  : "bg-[#f5f5f7] text-neutral-900 hover:shadow-[0_24px_70px_-30px_rgba(0,0,0,0.3)]",
              )}
            >
              <span className="meta text-[#a1a1a6]">{pad(i + 1)}</span>
              <div>
                <h3 className="text-[clamp(1.3rem,2.6vw,1.9rem)] font-semibold tracking-[-0.02em]">
                  {f.title}
                </h3>
                <p
                  className={cn(
                    "mt-2 text-base leading-relaxed",
                    f.dark ? "text-[#a1a1a6]" : "text-[#6e6e73]",
                  )}
                >
                  {f.body}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="bg-black text-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-7 px-5 py-24 text-center sm:px-8 sm:py-32">
        <Reveal
          as="h2"
          className="max-w-3xl text-balance text-[clamp(2.2rem,5.5vw,4rem)] font-bold leading-[1.02] tracking-[-0.03em]"
        >
          Ready to make something yours?
        </Reveal>
        <Reveal as="p" delay={80} className="max-w-md text-lg text-[#a1a1a6]">
          Start designing in your browser right now.
        </Reveal>
        <Reveal delay={160}>
          <Link href="/configurator">
            <Button
              size="lg"
              className="rounded-full bg-white px-8 text-black transition-all hover:scale-[1.03] hover:bg-neutral-200 hover:text-black active:scale-95"
            >
              Create your shirt
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-black/10 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex items-center gap-4">
          <span className="text-sm font-bold uppercase tracking-[0.2em]">
            GYROLITe
          </span>
          <span className="meta text-[#a1a1a6]">3D apparel designer</span>
        </div>
        <nav
          aria-label="Studio information"
          className="flex flex-wrap gap-6 text-sm text-[#6e6e73]"
        >
          <Link href="/about" className="hover:text-black">
            About
          </Link>
          <Link href="/faq" className="hover:text-black">
            FAQ
          </Link>
          <Link href="/contact" className="hover:text-black">
            Contact
          </Link>
        </nav>
      </div>
    </footer>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-[100dvh] bg-white text-neutral-900 antialiased">
      <Navbar />
      <main>
        <Hero />
        <Process />
        <Features />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}
