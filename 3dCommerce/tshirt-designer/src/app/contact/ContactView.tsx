"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MarketingHeader, MarketingFooter } from "@/components/marketing";
import { Reveal } from "@/components/motion";

type CopyState = "idle" | "copied" | "error";
type SendState = "idle" | "opening" | "done";

function CopyEmailButton({ email }: { email: string }) {
  const [state, setState] = useState<CopyState>("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setState("copied");
    } catch {
      setState("error");
    }
    setTimeout(() => setState("idle"), 2000);
  }
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-2 rounded-full border border-black/15 px-4 py-2 text-sm font-medium transition-all hover:scale-[1.03] hover:bg-black hover:text-white active:scale-95"
    >
      {state === "copied" ? (
        <>
          <Check className="h-4 w-4" /> Copied
        </>
      ) : state === "error" ? (
        <>Copy failed</>
      ) : (
        <>
          <Copy className="h-4 w-4" /> Copy email
        </>
      )}
    </button>
  );
}

function MessageForm({ email }: { email: string | null }) {
  const [state, setState] = useState<SendState>("idle");
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email || state === "opening") return;
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name") || "").trim();
    const from = String(data.get("email") || "").trim();
    const message = String(data.get("message") || "").trim();
    const subject = `Studio enquiry${name ? ` from ${name}` : ""}`;
    const body = `${message}\n\n— ${name || "A visitor"}${from ? ` (${from})` : ""}`;
    const href = `mailto:${email}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(body)}`;
    setState("opening");
    window.location.href = href;
    setTimeout(() => setState("done"), 700);
  }
  const disabled = !email || state === "opening";
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2">
        <span className="meta text-[#86868b]">Your name</span>
        <input
          name="name"
          required
          autoComplete="name"
          className="h-12 rounded-2xl border border-black/10 bg-white px-4 text-base outline-none transition-colors focus:border-black"
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="meta text-[#86868b]">Your email</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          className="h-12 rounded-2xl border border-black/10 bg-white px-4 text-base outline-none transition-colors focus:border-black"
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="meta text-[#86868b]">Message</span>
        <textarea
          name="message"
          required
          rows={4}
          className="resize-none rounded-2xl border border-black/10 bg-white px-4 py-3 text-base outline-none transition-colors focus:border-black"
        />
      </label>
      <Button
        type="submit"
        variant="accent"
        size="lg"
        disabled={disabled}
        className="mt-1 rounded-full transition-all hover:scale-[1.02] active:scale-95"
      >
        {state === "opening" ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Opening your email…
          </>
        ) : state === "done" ? (
          <>
            <Check className="h-4 w-4" /> Opened your email app
          </>
        ) : (
          <>
            Send message <ArrowRight className="h-4 w-4" />
          </>
        )}
      </Button>
      {!email && (
        <p role="status" className="text-sm text-[#6e6e73]">
          A support address isn’t configured for this studio yet — reach out
          through the channels on the left.
        </p>
      )}
      {state === "done" && email && (
        <p role="status" className="text-sm text-[#6e6e73]">
          Your email app should be open with the message ready. We usually reply
          within one business day.
        </p>
      )}
    </form>
  );
}

export function ContactView({ email }: { email: string | null }) {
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
              Contact
            </Reveal>
            <Reveal
              as="h1"
              delay={80}
              className="mt-4 max-w-3xl text-balance text-[clamp(2.6rem,7vw,5rem)] font-bold leading-[0.98] tracking-[-0.03em]"
            >
              Let’s talk.
            </Reveal>
            <Reveal
              as="p"
              delay={160}
              className="mt-5 max-w-xl text-[clamp(1.05rem,2.2vw,1.3rem)] leading-relaxed text-[#6e6e73]"
            >
              Questions about a design, an order or print files? We’re happy to
              help.
            </Reveal>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-5 pb-24 sm:px-8 sm:pb-32">
          <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
            {/* Methods */}
            <div className="flex flex-col gap-5">
              <Reveal className="rounded-[28px] bg-[#f5f5f7] p-8 sm:p-10">
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-black text-white">
                  <Mail className="h-5 w-5" />
                </div>
                <h2 className="mt-5 text-[clamp(1.3rem,2.6vw,1.7rem)] font-semibold tracking-[-0.02em]">
                  Email support
                </h2>
                {email ? (
                  <>
                    <a
                      href={`mailto:${email}`}
                      className="mt-2 block break-all text-lg text-[#6e6e73] underline underline-offset-4 hover:text-black"
                    >
                      {email}
                    </a>
                    <div className="mt-5">
                      <CopyEmailButton email={email} />
                    </div>
                  </>
                ) : (
                  <p className="mt-2 text-base text-[#6e6e73]">
                    Support contact details are pending for this local studio.
                  </p>
                )}
              </Reveal>

              <Reveal
                delay={80}
                className="rounded-[28px] border border-black/10 p-8 sm:p-10"
              >
                <h2 className="text-[clamp(1.3rem,2.6vw,1.7rem)] font-semibold tracking-[-0.02em]">
                  Check the FAQ first
                </h2>
                <p className="mt-2 text-base leading-relaxed text-[#6e6e73]">
                  Designing, file formats, orders and accounts are covered in
                  detail — you may find your answer in seconds.
                </p>
                <Link
                  href="/faq"
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-black"
                >
                  Open the FAQ <ArrowRight className="h-4 w-4" />
                </Link>
              </Reveal>

              <Reveal
                delay={160}
                className="rounded-[28px] bg-black p-8 text-white sm:p-10"
              >
                <p className="meta text-white/50">Response time</p>
                <p className="mt-3 text-[clamp(1.1rem,2.4vw,1.5rem)] font-semibold leading-snug tracking-[-0.01em]">
                  We usually reply within one business day.
                </p>
              </Reveal>
            </div>

            {/* Form */}
            <Reveal
              delay={80}
              className="rounded-[28px] border border-black/10 p-8 sm:p-10"
            >
              <h2 className="text-[clamp(1.4rem,3vw,2rem)] font-bold tracking-[-0.02em]">
                Send a message
              </h2>
              <p className="mb-6 mt-2 text-base text-[#6e6e73]">
                This opens your email app with the details filled in — nothing is
                sent until you hit send there.
              </p>
              <MessageForm email={email} />
            </Reveal>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
