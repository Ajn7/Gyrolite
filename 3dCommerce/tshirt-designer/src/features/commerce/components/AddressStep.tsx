"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import type { AddressClient, SavedAddress } from "../client";
import { NewAddressForm } from "./NewAddressForm";
import { formatAddress, type AddressForm } from "../lib/address";

export interface AddressStepProps {
  client: AddressClient;
  /** Called with the chosen address, or null when none is left. */
  onSelect: (address: SavedAddress | null) => void;
}

export function AddressStep({ client, onSelect }: AddressStepProps) {
  const [saved, setSaved] = useState<SavedAddress[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const choose = (address: SavedAddress) => {
    setSelectedId(address.id);
    onSelect(address);
  };

  useEffect(() => {
    void client.addresses().then((list) => {
      setSaved(list);
      const preferred = list.find((a) => a.is_default) ?? list[0];
      if (preferred) choose(preferred);
    });
    // Load once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const remove = async (address: SavedAddress) => {
    setProblem(null);
    setRemovingId(address.id);
    try {
      await client.removeAddress(address.id);
    } catch (error) {
      setProblem(`Couldn't remove this address. ${(error as Error).message}`);
      setRemovingId(null);
      return;
    }
    setRemovingId(null);
    const rest = saved.filter((a) => a.id !== address.id);
    setSaved(rest);
    if (address.id !== selectedId) return;
    const next = rest.find((a) => a.is_default) ?? rest[0] ?? null;
    setSelectedId(next?.id ?? null);
    onSelect(next);
  };

  const saveNew = async (form: AddressForm, isDefault: boolean) => {
    const created = await client.saveAddress({
      label: form.tag,
      address: formatAddress(form),
      isDefault,
    });
    setSaved((list) => [...list, created]);
    setAdding(false);
    choose(created);
  };

  return (
    <section>
      <h2 className="text-lg font-bold tracking-tight">Delivery address</h2>
      {problem && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {problem}
        </p>
      )}
      <ul className="mt-4 space-y-3">
        {saved.map((a) => (
          <li key={a.id} className="relative">
            <button
              type="button"
              onClick={() => void remove(a)}
              disabled={removingId === a.id}
              aria-busy={removingId === a.id || undefined}
              aria-label={`Remove ${a.label} address`}
              className="meta absolute right-4 top-4 z-10 inline-flex items-center gap-1 text-neutral-500 underline-offset-4 hover:text-neutral-900 hover:underline disabled:opacity-50"
            >
              {removingId === a.id && (
                <Loader2 aria-hidden className="h-3 w-3 animate-spin" />
              )}
              Remove
            </button>
            <label
              className={`flex cursor-pointer gap-3 border p-4 ${
                a.id === selectedId
                  ? "border-neutral-900"
                  : "border-neutral-200"
              }`}
            >
              <input
                type="radio"
                name="address"
                checked={a.id === selectedId}
                onChange={() => choose(a)}
                aria-label={`${a.label}: ${a.address.split("\n")[0]}`}
                className="mt-1 accent-neutral-900"
              />
              <span className="min-w-0 pr-16">
                <span className="meta text-neutral-500">{a.label}</span>
                <span className="mt-1 block whitespace-pre-line text-sm">
                  {a.address}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      {adding ? (
        <NewAddressForm onSave={saveNew} />
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="mt-4 h-11 w-full border border-dashed border-neutral-400 text-sm font-semibold hover:border-neutral-900"
        >
          Add a new address
        </button>
      )}
    </section>
  );
}
