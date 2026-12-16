"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Pencil, Plus, Shirt, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { designRepository } from "@/features/configurator/services/LocalDesignRepository";
import type { DesignProject } from "@/features/configurator/types";
import { timeAgo } from "@/lib/utils";

export default function DesignsPage() {
  const [designs, setDesigns] = useState<DesignProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [toDelete, setToDelete] = useState<DesignProject | null>(null);

  const refresh = async () => {
    setDesigns(await designRepository.listDesigns());
    setLoading(false);
  };

  useEffect(() => {
    void refresh();
  }, []);

  const duplicate = async (id: string) => {
    await designRepository.duplicateDesign(id);
    await refresh();
  };

  const remove = async (id: string) => {
    await designRepository.deleteDesign(id);
    setToDelete(null);
    await refresh();
  };

  return (
    <div className="min-h-[100dvh] bg-neutral-50">
      <header className="flex h-14 items-center justify-between border-b border-neutral-200 bg-white px-4 sm:px-8">
        <Link href="/" className="flex items-center gap-2 text-neutral-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 text-white">
            <Shirt className="h-4 w-4" />
          </span>
          <span className="text-sm font-semibold tracking-tight">GYROLITe</span>
        </Link>
        <Link href="/configurator">
          <Button variant="accent" size="sm">
            <Plus className="h-4 w-4" />
            New design
          </Button>
        </Link>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">
          My Designs
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Your saved designs are stored locally in this browser.
        </p>

        {loading ? (
          <div className="mt-10 text-sm text-neutral-400">Loading…</div>
        ) : designs.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-200 py-20 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-400">
              <Shirt className="h-7 w-7" />
            </span>
            <h2 className="mt-4 text-lg font-medium text-neutral-800">
              No designs yet
            </h2>
            <p className="mt-1 max-w-xs text-sm text-neutral-500">
              Create your first custom shirt and it will show up here.
            </p>
            <Link href="/configurator" className="mt-5">
              <Button variant="accent">
                <Plus className="h-4 w-4" />
                Start designing
              </Button>
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {designs.map((d) => (
              <div
                key={d.id}
                className="group overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:shadow-md"
              >
                <Link href={`/configurator?id=${d.id}`}>
                  <div
                    className="flex aspect-[4/3] items-center justify-center"
                    style={{ backgroundColor: d.shirtColor }}
                  >
                    {d.preview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={d.preview}
                        alt={d.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Shirt className="h-12 w-12 text-black/20" />
                    )}
                  </div>
                </Link>
                <div className="flex items-center justify-between gap-2 p-4">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-neutral-900">
                      {d.name}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-neutral-400">
                      <span
                        className="h-2.5 w-2.5 rounded-full ring-1 ring-black/10"
                        style={{ backgroundColor: d.shirtColor }}
                      />
                      Updated {timeAgo(d.updatedAt)}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Link
                      href={`/configurator?id=${d.id}`}
                      title="Edit"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100"
                    >
                      <Pencil className="h-4 w-4" />
                    </Link>
                    <button
                      title="Duplicate"
                      onClick={() => duplicate(d.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      title="Delete"
                      onClick={() => setToDelete(d)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <ConfirmDialog
        open={!!toDelete}
        title={`Delete "${toDelete?.name}"?`}
        description="This permanently removes the design from this browser."
        confirmLabel="Delete"
        onCancel={() => setToDelete(null)}
        onConfirm={() => toDelete && remove(toDelete.id)}
      />
    </div>
  );
}
