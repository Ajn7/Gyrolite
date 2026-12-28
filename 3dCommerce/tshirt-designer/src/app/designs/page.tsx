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

  const [error, setError] = useState("");
  const refresh = async () => {
    try { setDesigns(await designRepository.listDesigns()); setError(""); }
    catch { setError("The local archive could not be read. Your saved data is preserved."); }
    setLoading(false);
  };

  useEffect(() => {
    void refresh();
  }, []);

  const duplicate = async (id: string) => {
    try { await designRepository.duplicateDesign(id); await refresh(); }
    catch { setError("Could not duplicate this design. Check browser storage and retry."); }
  };

  const remove = async (id: string) => {
    try { await designRepository.deleteDesign(id); await refresh(); }
    catch { setError("The archive could not be updated."); }
    finally { setToDelete(null); }
  };

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="min-h-[100dvh] bg-white">
      <header className="flex h-14 items-center justify-between border-b border-rule bg-white px-4 sm:px-8">
        <Link
          href="/"
          className="text-sm font-bold uppercase tracking-[0.18em] text-neutral-900"
        >
          GYROLITe
        </Link>
        <Link href="/account" className="text-sm underline">Account and cart</Link>
        <Link href="/configurator">
          <Button variant="accent" size="sm">
            <Plus className="h-4 w-4" />
            New design
          </Button>
        </Link>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
        <div className="flex flex-col gap-4 border-b border-rule pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
              My designs
            </h1>
            <p className="mt-3 flex flex-wrap gap-x-3 text-sm text-neutral-800 sm:text-base">
              <span>Saved locally</span>
              <button className="underline" onClick={()=>{
                try{
                  const raw=localStorage.getItem("tshirt-designer:projects:v1");
                  if(raw===null){setError("There are no local designs to back up.");return;}
                  const url=URL.createObjectURL(new Blob([raw],{type:"application/json"}));
                  const a=document.createElement("a");a.href=url;a.download="gyrolite-designs-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
                }catch{setError("Browser storage is unavailable.");}
              }}>Download local backup</button>
              <span aria-hidden>/</span>
              <span>This browser only</span>
            </p>
          </div>
          <div className="shrink-0 sm:text-right">
            <div className="text-xs font-bold uppercase tracking-wide sm:text-sm">
              Design archive
            </div>
            <div className="meta mt-3 text-neutral-500">
              {loading ? "—" : `${pad(designs.length)} designs`}
            </div>
          </div>
        </div>

        {error ? <p role="alert">{error}</p> : loading ? (
          <div className="meta mt-10 text-neutral-400">Loading…</div>
        ) : designs.length === 0 ? (
          <div className="flex flex-col items-start py-20">
            <span className="meta text-neutral-400">00</span>
            <h2 className="mt-4 text-xl font-bold tracking-tight text-neutral-900">
              No designs yet
            </h2>
            <p className="mt-2 max-w-xs text-sm text-neutral-500">
              Create your first custom shirt and it will show up here.
            </p>
            <Link href="/configurator" className="mt-6">
              <Button variant="accent">
                <Plus className="h-4 w-4" />
                Start designing
              </Button>
            </Link>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-10 pt-8 sm:grid-cols-3 lg:grid-cols-5">
            {designs.map((d, i) => (
              <li key={d.id} className="group">
                <Link href={`/configurator?id=${d.id}`}>
                  <div className="flex aspect-square items-center justify-center bg-white">
                    {d.preview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={d.preview}
                        alt={d.name}
                        className="h-full w-full object-contain transition group-hover:scale-[1.02]"
                      />
                    ) : (
                      <Shirt
                        className="h-16 w-16 text-neutral-200"
                        strokeWidth={1}
                      />
                    )}
                  </div>
                </Link>
                <div className="mt-4 text-center">
                  <div className="truncate text-sm font-semibold text-neutral-900">
                    <span className="idx">{pad(i + 1)}</span>
                    {d.name}
                  </div>
                  <div className="meta mt-1.5 flex items-center justify-center gap-1.5 text-[10px] text-neutral-400">
                    <span
                      className="h-2 w-2 rounded-full ring-1 ring-black/10"
                      style={{ backgroundColor: d.shirtColor }}
                    />
                    {timeAgo(d.updatedAt)}
                  </div>
                </div>
                <div className="mt-3 flex justify-center border-t border-rule pt-2 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                  <Link
                    href={`/configurator?id=${d.id}`}
                    title="Edit"
                    aria-label={`Edit ${d.name}`}
                    className="flex h-8 w-8 items-center justify-center text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    title="Duplicate"
                    aria-label={`Duplicate ${d.name}`}
                    onClick={() => duplicate(d.id)}
                    className="flex h-8 w-8 items-center justify-center text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    title="Delete"
                    aria-label={`Delete ${d.name}`}
                    onClick={() => setToDelete(d)}
                    className="flex h-8 w-8 items-center justify-center text-neutral-500 hover:bg-neutral-100 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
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
