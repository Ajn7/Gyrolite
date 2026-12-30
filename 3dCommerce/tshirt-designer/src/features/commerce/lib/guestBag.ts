/** Minimal storage contract (localStorage in the app, a Map in tests). */
export interface BagStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** One line in the guest bag: a saved design in one size. */
export interface BagLine {
  designId: string;
  name: string;
  size: string;
  color: string;
  qty: number;
}

const KEY = "gyrolite:bag:v1";
export const MAX_QTY = 10;
const ACCOUNT_KEY = "gyrolite:bag:account-count";

const isLine = (l: BagLine, designId: string, size: string) =>
  l.designId === designId && l.size === size;

const clampQty = (qty: number) =>
  Math.min(Math.max(Math.round(qty), 1), MAX_QTY);

export function createGuestBag(storage: BagStorage) {
  const read = (): BagLine[] => {
    try {
      return JSON.parse(storage.getItem(KEY) ?? "[]");
    } catch {
      return [];
    }
  };
  const write = (lines: BagLine[]) =>
    storage.setItem(KEY, JSON.stringify(lines));
  return {
    lines(): BagLine[] {
      return read();
    },
    add(item: Omit<BagLine, "qty">): void {
      const lines = read();
      const same = lines.find((l) => isLine(l, item.designId, item.size));
      if (same) same.qty = clampQty(same.qty + 1);
      else lines.push({ ...item, qty: 1 });
      write(lines);
    },
    setQty(designId: string, size: string, qty: number): void {
      write(
        read().map((l) =>
          isLine(l, designId, size) ? { ...l, qty: clampQty(qty) } : l,
        ),
      );
    },
    remove(designId: string, size: string): void {
      write(read().filter((l) => !isLine(l, designId, size)));
    },
    /** Items in the signed-in account's bag, cached for the header badge. */
    accountCount(): number {
      return Number(storage.getItem(ACCOUNT_KEY)) || 0;
    },
    setAccountCount(count: number): void {
      storage.setItem(ACCOUNT_KEY, String(count));
    },
  };
}
