"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { MarketingHeader, MarketingFooter } from "@/components/marketing";
import { Reveal, useParallax } from "@/components/motion";

const PRINCIPLES = [
  {
    title: "Live 3D, not mockups",
    body: "Every edit wraps onto a real garment and re-renders instantly — what you see is the print.",
    span: "lg:col-span-2",
  },
  {
    title: "Front and back",
    body: "Design both sides independently, then rotate to inspect every angle.",
    span: "lg:col-span-1",
  },
  {
    title: "Eight typefaces",
    body: "Full text styling, weight and alignment, with layers you can reorder, lock and rename.",
    span: "lg:col-span-1",
  },
  {
    title: "Yours to keep",
    body: "Guest designs stay in your browser. Download a local backup any time, no account required.",
    span: "lg:col-span-2",
    dark: true,
  },
];

const STATS = [
  { k: "8", v: "Typefaces" },
  { k: "2", v: "Print sides" },
  { k: "360°", v: "Live preview" },
  { k: "0", v: "Sign-up to start" },
];

export function AboutView() {
  const stage = useParallax(0.06);
  return (
    <div className="min-h-[100dvh] bg-white text-neutral-900 antialiased">
      <MarketingHeader />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_45%_at_50%_20%,#eeeef1_0%,#ffffff_70%)]"
          />
          <div className="relative mx-auto max-w-5xl px-5 pb-16 pt-32 text-center sm:px-8 sm:pb-24 sm:pt-40">
            <Reveal as="p" className="meta text-[#86868b]">
              The studio
            </Reveal>
            <Reveal
              as="h1"
              delay={80}
              className="mx-auto mt-4 max-w-3xl text-balance text-[clamp(2.6rem,7vw,5rem)] font-bold leading-[0.98] tracking-[-0.03em]"
            >
              Apparel design, in your browser.
            </Reveal>
            <Reveal
              as="p"
              delay={160}
              className="mx-auto mt-6 max-w-xl text-[clamp(1.05rem,2.2vw,1.35rem)] leading-relaxed text-[#6e6e73]"
            >
              Gyrolite turns a blank Oversized Tee into a canvas. Pick a fabric,
              place your artwork and type, and watch it wrap onto a realistic 3D
              garment — then order it print-ready.
            </Reveal>
            <Reveal
              delay={240}
              className="mt-9 flex flex-wrap items-center justify-center gap-3"
            >
              <Link href="/configurator">
                <Button
                  variant="accent"
                  size="lg"
                  className="rounded-full px-8 transition-all hover:scale-[1.03] hover:shadow-[0_10px_40px_-10px_rgba(0,0,0,0.45)] active:scale-95"
                >
                  Open the studio
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/faq">
                <Button
                  variant="outline"
                  size="lg"
                  className="rounded-full border-black/15 px-8 transition-all hover:scale-[1.03] hover:bg-black hover:text-white"
                >
                  Read the FAQ
                </Button>
              </Link>
            </Reveal>
          </div>
        </section>

        {/* Story — sticky label + prose */}
        <section className="bg-[#f5f5f7]">
          <div className="mx-auto grid max-w-5xl gap-10 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div className="lg:sticky lg:top-24 lg:self-start">
              <Reveal as="p" className="meta text-[#86868b]">
                Why we built it
              </Reveal>
              <Reveal
                as="h2"
                delay={60}
                className="mt-4 text-[clamp(1.8rem,4vw,2.8rem)] font-bold leading-[1.05] tracking-[-0.03em]"
              >
                Custom apparel without the guesswork
              </Reveal>
            </div>
            <div className="space-y-6 text-[clamp(1rem,2vw,1.2rem)] leading-relaxed text-[#424245]">
              <Reveal as="p">
                Most custom-print tools hide your design behind a flat 2D
                preview, then surprise you when the real garment arrives.
                Gyrolite renders your work on a true 3D model as you go, so the
                placement, scale and colour you approve are the ones that print.
              </Reveal>
              <Reveal as="p" delay={80}>
                It runs entirely in your browser. Start as a guest, design freely,
                and only sign in when you are ready to order. Your originals stay
                with you, and a one-click local backup keeps your archive safe.
              </Reveal>
              <Reveal as="p" delay={160}>
                The toolset is deliberately small and sharp: curated fabrics,
                eight typefaces, independent front and back print areas, and a
                layer stack you can actually manage.
              </Reveal>
            </div>
          </div>
        </section>

        {/* Principles bento */}
        <section className="bg-white">
          <div className="mx-auto max-w-5xl px-5 py-20 sm:px-8 sm:py-28">
            <div className="mb-10 sm:mb-14">
              <Reveal as="p" className="meta text-[#86868b]">
                Principles
              </Reveal>
              <Reveal
                as="h2"
                delay={60}
                className="mt-4 max-w-2xl text-[clamp(1.9rem,4.5vw,3rem)] font-bold leading-[1.05] tracking-[-0.03em]"
              >
                Built around a few firm ideas
              </Reveal>
            </div>
            <div className="grid gap-4 sm:gap-5 lg:grid-cols-3">
              {PRINCIPLES.map((p, i) => (
                <Reveal
                  key={p.title}
                  delay={(i % 2) * 80}
                  className={cn(
                    "group flex min-h-[200px] flex-col justify-between rounded-[28px] p-8 transition-all duration-500 hover:-translate-y-1 sm:min-h-[240px] sm:p-10",
                    p.span,
                    p.dark
                      ? "bg-[#0a0a0a] text-white hover:shadow-[0_30px_80px_-30px_rgba(0,0,0,0.6)]"
                      : "bg-[#f5f5f7] text-neutral-900 hover:shadow-[0_24px_70px_-30px_rgba(0,0,0,0.3)]",
                  )}
                >
                  <span className="meta text-[#a1a1a6]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="text-[clamp(1.3rem,2.6vw,1.8rem)] font-semibold tracking-[-0.02em]">
                      {p.title}
                    </h3>
                    <p
                      className={cn(
                        "mt-2 text-base leading-relaxed",
                        p.dark ? "text-[#a1a1a6]" : "text-[#6e6e73]",
                      )}
                    >
                      {p.body}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Dark stat band with parallax wordmark */}
        <section className="relative overflow-hidden bg-black text-white">
          <div
            ref={stage}
            aria-hidden
            className="pointer-events-none absolute -right-10 top-1/2 -translate-y-1/2 select-none text-[22vw] font-bold leading-none tracking-[-0.05em] text-white/[0.04]"
          >
            3D
          </div>
          <div className="relative mx-auto max-w-5xl px-5 py-20 sm:px-8 sm:py-28">
            <Reveal as="p" className="meta text-white/50">
              At a glance
            </Reveal>
            <div className="mt-10 grid grid-cols-2 gap-10 sm:grid-cols-4">
              {STATS.map((s, i) => (
                <Reveal key={s.v} delay={i * 80}>
                  <div className="text-[clamp(2.4rem,6vw,4rem)] font-bold leading-none tracking-[-0.04em]">
                    {s.k}
                  </div>
                  <div className="meta mt-3 text-white/50">{s.v}</div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-white">
          <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-5 py-20 text-center sm:px-8 sm:py-28">
            <Reveal
              as="h2"
              className="max-w-2xl text-balance text-[clamp(2rem,5vw,3.4rem)] font-bold leading-[1.03] tracking-[-0.03em]"
            >
              Start with a blank tee.
            </Reveal>
            <Reveal delay={80}>
              <Link href="/configurator">
                <Button
                  variant="accent"
                  size="lg"
                  className="rounded-full px-8 transition-all hover:scale-[1.03] active:scale-95"
                >
                  Create your shirt
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </Reveal>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
