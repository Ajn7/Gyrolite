import type { BagLine, createGuestBag } from "./guestBag";

/** Moves one guest line into the signed-in customer's server bag. */
export interface BagSyncClient {
  addToAccountBag(designId: string, size: string, qty: number): Promise<void>;
}

export interface MergeResult {
  moved: number;
  failed: { line: BagLine; message: string }[];
}

export async function mergeGuestBag(
  bag: ReturnType<typeof createGuestBag>,
  client: BagSyncClient,
): Promise<MergeResult> {
  const result: MergeResult = { moved: 0, failed: [] };
  // Sequential on purpose: each move uploads artwork and changes the cart.
  for (const line of bag.lines()) {
    try {
      await client.addToAccountBag(line.designId, line.size, line.qty);
      bag.remove(line.designId, line.size);
      result.moved += 1;
    } catch (error) {
      result.failed.push({ line, message: (error as Error).message });
    }
  }
  return result;
}
