"use client";

import type { OrderDetail, OrderStatus } from "../client";
import { formatINR } from "../lib/money";

const STEPS: OrderStatus[] = ["Confirmed", "Processing", "Shipped", "Delivered"];

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export function OrderDetailView({ order }: { order: OrderDetail }) {
  const reached = STEPS.indexOf(order.status);
  const when = (step: OrderStatus) => order.history.find((h) => h.status === step)?.at;

  return (
    <section className="grid gap-10 lg:grid-cols-[1fr_320px]">
      <div>
        <div className="flex items-baseline justify-between border-b border-neutral-200 pb-4">
          <h1 className="text-2xl font-bold tracking-tight">Order {order.reference}</h1>
          <span className="meta text-neutral-500">{order.status}</span>
        </div>
        <ol aria-label="Order progress" className="mt-6 space-y-5">
          {STEPS.map((step, i) => {
            const state = i < reached ? "done" : i === reached ? "current" : "todo";
            const at = when(step);
            return (
              <li
                key={step}
                data-step={step}
                data-state={state}
                className="flex items-center gap-4"
              >
                <span
                  aria-hidden
                  className={`flex h-7 w-7 items-center justify-center border text-xs font-bold ${
                    state === "todo"
                      ? "border-neutral-300 text-neutral-300"
                      : "border-neutral-900 bg-neutral-900 text-white"
                  }`}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className={`text-sm font-semibold ${state === "todo" ? "text-neutral-400" : ""}`}>
                  {step}
                </span>
                {at && <span className="meta ml-auto text-neutral-400">{shortDate(at)}</span>}
              </li>
            );
          })}
        </ol>
        {order.trackingUrl && order.courier && (
          <a
            href={order.trackingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex h-11 items-center border border-neutral-900 px-5 text-sm font-semibold hover:bg-neutral-900 hover:text-white"
          >
            Track with {order.courier}
          </a>
        )}
        {order.tracking && (
          <p className="meta mt-2 text-neutral-500">Tracking no. {order.tracking}</p>
        )}
      </div>
      <aside className="h-fit border border-neutral-900 p-5 text-sm">
        <h2 className="text-base font-bold tracking-tight">Delivering to</h2>
        <p className="mt-3 whitespace-pre-line text-neutral-700">{order.address}</p>
        <div className="mt-5 flex justify-between border-t border-neutral-200 pt-3 font-bold">
          <span>Total paid</span>
          <span>{formatINR(order.total)}</span>
        </div>
      </aside>
    </section>
  );
}
