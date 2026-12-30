import { describe, expect, it } from "vitest";
import { createGuestBag, type BagStorage } from "./guestBag";
import { mergeGuestBag, type BagSyncClient } from "./mergeGuestBag";

function memoryStorage(): BagStorage {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  };
}

/** Records every call; fails for design ids listed in `failFor`. */
function fakeClient(failFor: string[] = []) {
  const calls: string[] = [];
  const client: BagSyncClient = {
    async addToAccountBag(designId, size, qty) {
      calls.push(`${designId}/${size}x${qty}`);
      if (failFor.includes(designId)) throw new Error("Upload expired");
    },
  };
  return { client, calls };
}

const TEE = { designId: "d1", name: "Sunset tee", size: "M", color: "#1c1c1e" };

describe("mergeGuestBag", () => {
  it("should_move_every_line_and_empty_the_guest_bag_when_all_succeed", async () => {
    const bag = createGuestBag(memoryStorage());
    bag.add(TEE);
    bag.add(TEE);
    bag.add({ ...TEE, designId: "d2" });
    const { client, calls } = fakeClient();

    await mergeGuestBag(bag, client);

    expect({ calls, left: bag.lines() }).toEqual({
      calls: ["d1/Mx2", "d2/Mx1"],
      left: [],
    });
  });

  it("should_keep_and_report_a_line_when_moving_it_fails", async () => {
    const bag = createGuestBag(memoryStorage());
    bag.add(TEE);
    bag.add({ ...TEE, designId: "d2" });
    const { client } = fakeClient(["d1"]);

    const result = await mergeGuestBag(bag, client);

    expect({ result, left: bag.lines() }).toEqual({
      result: {
        moved: 1,
        failed: [{ line: { ...TEE, qty: 1 }, message: "Upload expired" }],
      },
      left: [{ ...TEE, qty: 1 }],
    });
  });
});
