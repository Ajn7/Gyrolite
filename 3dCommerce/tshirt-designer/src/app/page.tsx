"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRight,
  Box,
  Layers,
  MousePointerClick,
  Palette,
  Shirt,
  Sparkles,
  Type,
  UploadCloud,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

const HeroShirt = dynamic(
  () =>
    import("@/features/configurator/three/HeroShirt").then((m) => m.HeroShirt),
  { ssr: false },
);

export default function LandingPage() {
  return (
    <div className="min-h-[100dvh] bg-white text-neutral-900">
      {/* Nav */}
      <header className="sticky top-0 z-20 border-b border-neutral-100 bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 text-white">
              <Shirt className="h-4 w-4" />
            </span>
            <span className="text-base font-semibold tracking-tight">
              GYROLITe
            </span>
          </div>
          <nav className="hidden items-center gap-8 text-sm text-neutral-600 md:flex">
            <a href="#how" className="hover:text-neutral-900">
              How it works
            </a>
            <a href="#features" className="hover:text-neutral-900">
              Features
            </a>
            <Link href="/designs" className="hover:text-neutral-900">
              My designs
            </Link>
          </nav>
          <Link href="/configurator">
            <Button variant="primary" size="sm">
              Create your shirt
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-12 sm:px-8 lg:grid-cols-2 lg:py-20">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-medium text-neutral-600">
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
              Real-time 3D product configurator
            </div>
            <h1 className="mt-5 text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Design a shirt you can{" "}
              <span className="text-indigo-600">actually see</span>.
            </h1>
            <p className="mt-5 max-w-md text-lg text-neutral-500">
              Upload artwork, add text, pick your colour, and watch it wrap onto
              a realistic 3D shirt — live, from every angle.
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

          <div className="relative h-[360px] rounded-3xl bg-gradient-to-b from-neutral-50 to-neutral-100 sm:h-[460px]">
            <HeroShirt />
            <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/70 px-3 py-1 text-xs font-medium text-neutral-500 backdrop-blur">
              <MousePointerClick className="mr-1 inline h-3.5 w-3.5" />
              Drag to rotate
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-t border-neutral-100 bg-neutral-50">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <h2 className="text-2xl font-semibold tracking-tight">
            Three steps to your shirt
          </h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            {[
              {
                icon: Palette,
                title: "Pick your base",
                body: "Choose from a curated palette of premium fabric colours.",
              },
              {
                icon: UploadCloud,
                title: "Add your art",
                body: "Upload logos or images and drop them into the print area.",
              },
              {
                icon: Box,
                title: "Preview in 3D",
                body: "See every change wrap onto a realistic shirt in real time.",
              },
            ].map((s) => (
              <div
                key={s.title}
                className="rounded-2xl border border-neutral-200 bg-white p-6"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-900 text-white">
                  <s.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-medium">{s.title}</h3>
                <p className="mt-1 text-sm text-neutral-500">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <h2 className="text-2xl font-semibold tracking-tight">
          A proper design tool
        </h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Type,
              title: "Text & fonts",
              body: "Eight fonts, full styling and alignment.",
            },
            {
              icon: Layers,
              title: "Layers",
              body: "Reorder, lock, hide and rename every element.",
            },
            {
              icon: Shirt,
              title: "Front & back",
              body: "Design both sides independently.",
            },
            {
              icon: Box,
              title: "Live 3D texture",
              body: "Zero-lag updates, no fake previews.",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-neutral-200 p-6 transition hover:shadow-sm"
            >
              <f.icon className="h-5 w-5 text-indigo-600" />
              <h3 className="mt-4 font-medium">{f.title}</h3>
              <p className="mt-1 text-sm text-neutral-500">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-neutral-100">
        <div className="mx-auto max-w-6xl px-5 py-16 text-center sm:px-8">
          <h2 className="text-balance text-3xl font-semibold tracking-tight">
            Ready to make something yours?
          </h2>
          <p className="mx-auto mt-3 max-w-md text-neutral-500">
            No account needed. Start designing in your browser right now.
          </p>
          <Link href="/configurator" className="mt-7 inline-block">
            <Button variant="accent" size="lg">
              Create your shirt
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t border-neutral-100 py-8 text-center text-xs text-neutral-400">
        GYROLITe · A premium 3D custom apparel designer
      </footer>
    </div>
  );
}
