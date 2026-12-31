"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { MarketingHeader, MarketingFooter } from "@/components/marketing";
import { Reveal } from "@/components/motion";

type QA = { q: string; a: string };
type Group = { label: string; items: QA[] };

const GROUPS: Group[] = [
  {
    label: "Designing",
    items: [
      {
        q: "Which parts can I print?",
        a: "Place artwork inside the dashed rectangle on the front or back. Rotate the shirt to inspect the sides before you order.",
      },
      {
        q: "Can I design the back as well as the front?",
        a: "Yes. Front and back are independent print areas — switch sides at any time and each keeps its own layers.",
      },
      {
        q: "What can I do with text?",
        a: "Eight typefaces are available with full styling, weight and alignment. Text sits on the same layer stack as your images, so you can reorder, lock, hide and rename every element.",
      },
    ],
  },
  {
    label: "Files & print",
    items: [
      {
        q: "Which files can I upload?",
        a: "PNG, JPEG and WebP originals can be validated for checkout. SVG is available for local editing. Keep your original file so print-resolution checks can run against it.",
      },
      {
        q: "Why should I keep my original artwork?",
        a: "The highest-quality source is used for print-resolution checks. A browser-only derivative is fine for previewing, but a fresh original upload is needed before an order is finalised.",
      },
    ],
  },
  {
    label: "Orders & delivery",
    items: [
      {
        q: "How do I check out?",
        a: "Add your design to the bag, review the quote, then place the order. Payment is handled on the following step.",
      },
      {
        q: "How do I track an order?",
        a: "Open your account and find the order. After dispatch, its timeline shows the courier, tracking number and a link.",
      },
    ],
  },
  {
    label: "Account",
    items: [
      {
        q: "Where are my designs saved?",
        a: "Guest designs stay in the browser where you saved them. From your account you can select a saved design and copy it into your verified account and cart.",
      },
      {
        q: "How do I sign in?",
        a: "You can sign in with an email and password, continue with Google, or use a mobile number and we text you a 6-digit code.",
      },
    ],
  },
];

function AccordionItem({ item, defaultOpen }: { item: QA; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className="border-t border-black/10">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-6 py-6 text-left"
      >
        <span className="text-[clamp(1.05rem,2.2vw,1.35rem)] font-semibold tracking-[-0.01em]">
          {item.q}
        </span>
        <span
          className={cn(
            "grid h-9 w-9 shrink-0 place-items-center rounded-full border border-black/10 transition-all duration-500",
            open ? "rotate-45 bg-black text-white" : "bg-white text-black",
          )}
        >
          <Plus className="h-4 w-4" />
        </span>
      </button>
      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="overflow-hidden">
          <p className="max-w-2xl pb-6 text-base leading-relaxed text-[#6e6e73]">
            {item.a}
          </p>
        </div>
      </div>
    </div>
  );
}

export function FaqView() {
  return (
    <div className="min-h-[100dvh] bg-white text-neutral-900 antialiased">
      <MarketingHeader />
      <main>
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_45%_at_50%_15%,#eeeef1_0%,#ffffff_70%)]"
          />
          <div className="relative mx-auto max-w-5xl px-5 pb-10 pt-32 sm:px-8 sm:pb-16 sm:pt-40">
            <Reveal as="p" className="meta text-[#86868b]">
              Support
            </Reveal>
            <Reveal
              as="h1"
              delay={80}
              className="mt-4 max-w-3xl text-balance text-[clamp(2.6rem,7vw,5rem)] font-bold leading-[0.98] tracking-[-0.03em]"
            >
              Questions, answered.
            </Reveal>
            <Reveal
              as="p"
              delay={160}
              className="mt-5 max-w-xl text-[clamp(1.05rem,2.2vw,1.3rem)] leading-relaxed text-[#6e6e73]"
            >
              Everything about designing, printing and ordering. Still stuck?{" "}
              <Link href="/contact" className="text-black underline underline-offset-4">
                Contact the studio
              </Link>
              .
            </Reveal>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-5 pb-24 sm:px-8 sm:pb-32">
          <div className="flex flex-col gap-14 sm:gap-20">
            {GROUPS.map((group, gi) => (
              <div
                key={group.label}
                className="grid gap-6 lg:grid-cols-[0.5fr_1.5fr] lg:gap-12"
              >
                <div className="lg:sticky lg:top-24 lg:self-start">
                  <Reveal as="p" className="meta text-[#a1a1a6]">
                    {String(gi + 1).padStart(2, "0")}
                  </Reveal>
                  <Reveal
                    as="h2"
                    delay={60}
                    className="mt-3 text-[clamp(1.4rem,3vw,2rem)] font-bold tracking-[-0.02em]"
                  >
                    {group.label}
                  </Reveal>
                </div>
                <Reveal delay={80} className="border-b border-black/10">
                  {group.items.map((item, i) => (
                    <AccordionItem
                      key={item.q}
                      item={item}
                      defaultOpen={gi === 0 && i === 0}
                    />
                  ))}
                </Reveal>
              </div>
            ))}
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
