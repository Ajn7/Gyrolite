import { describe, expect, it } from "vitest";
import { CLASSIC_TEE, getProduct } from "./products";
import { reshapeGarment } from "../geometry/reshapeGarment";

// Outermost cuff vertex of the bundled shirt.glb (fitted short sleeve).
const CUFF_TIP = new Float32Array([0.274, 0.01, -0.005]);

describe("oversized tee fit", () => {
  it("should_reach_elbow_length_when_fit_is_applied_to_the_cuff_tip", () => {
    const fit = getProduct("classic-tee").fit;

    const out = reshapeGarment(CUFF_TIP, fit!);

    expect(Math.abs(out[0]), "cuff reach |x|").toBeGreaterThanOrEqual(0.34);
    expect(out[1], "cuff height y").toBeLessThan(0);
  });
});

describe("getProduct", () => {
  it("should_fall_back_to_the_default_tee_when_id_is_unknown", () => {
    const product = getProduct("does-not-exist");

    expect(product).toBe(CLASSIC_TEE);
  });
});
