import { describe, expect, it } from "vitest";
import { reshapeGarment, type FitProfile } from "./reshapeGarment";

const OVERSIZE_TEST: FitProfile = {
  bodyWidth: 1.2,
  armpitX: 0.14,
  armpitY: -0.05,
  blendWidth: 0.04,
  sleeveAnchor: [0.15, 0.1, 0],
  sleeveAxis: [1, 0],
  sleeveLength: 2,
  sleeveWidth: 1.5,
  sleeveWidthRamp: 0.05,
};

const NEUTRAL: FitProfile = {
  bodyWidth: 1,
  armpitX: 0.14,
  armpitY: -0.05,
  blendWidth: 0.04,
  sleeveAnchor: [0.15, 0.1, 0],
  sleeveAxis: [1, 0],
  sleeveLength: 1,
  sleeveWidth: 1,
  sleeveWidthRamp: 0.05,
};

/** Assert one reshaped vertex, to float32 precision. */
function expectVertex(out: Float32Array, index: number, xyz: number[]) {
  const actual = Array.from(out.slice(index * 3, index * 3 + 3));
  expect(actual[0], `x of vertex ${index}`).toBeCloseTo(xyz[0], 5);
  expect(actual[1], `y of vertex ${index}`).toBeCloseTo(xyz[1], 5);
  expect(actual[2], `z of vertex ${index}`).toBeCloseTo(xyz[2], 5);
}

describe("reshapeGarment", () => {
  it("should_return_empty_when_there_are_no_vertices", () => {
    const input = new Float32Array([]);

    const out = reshapeGarment(input, NEUTRAL);

    expect(Array.from(out)).toEqual([]);
  });

  it("should_throw_RangeError_when_length_is_not_a_multiple_of_3", () => {
    const input = new Float32Array([0.1, 0.2]);

    const act = () => reshapeGarment(input, NEUTRAL);

    expect(act).toThrow(RangeError);
  });

  it("should_return_identical_positions_when_profile_is_neutral", () => {
    const input = new Float32Array([0.1, -0.2, 0.05, 0.25, 0.1, 0.02]);

    const out = reshapeGarment(input, NEUTRAL);

    expect(Array.from(out)).toEqual(Array.from(input));
  });

  it("should_leave_input_unchanged_and_return_a_new_array_when_reshaping", () => {
    const input = new Float32Array([0.1, -0.2, 0.05, 0.25, 0.1, 0.02]);
    const snapshot = Array.from(input);

    const out = reshapeGarment(input, OVERSIZE_TEST);

    expect(Array.from(input)).toEqual(snapshot);
    expect(out).not.toBe(input);
  });

  it("should_scale_x_by_bodyWidth_when_vertex_is_on_the_torso", () => {
    const input = new Float32Array([0.1, -0.2, 0.05]);

    const out = reshapeGarment(input, OVERSIZE_TEST);

    expectVertex(out, 0, [0.12, -0.2, 0.05]);
  });

  it("should_widen_symmetrically_when_torso_vertex_is_on_the_left", () => {
    const input = new Float32Array([-0.1, -0.2, 0.05]);

    const out = reshapeGarment(input, OVERSIZE_TEST);

    expectVertex(out, 0, [-0.12, -0.2, 0.05]);
  });

  it("should_double_distance_from_anchor_when_sleeveLength_is_2", () => {
    const profile: FitProfile = { ...NEUTRAL, sleeveLength: 2 };
    const input = new Float32Array([0.25, 0.1, 0]);

    const out = reshapeGarment(input, profile);

    expectVertex(out, 0, [0.35, 0.1, 0]);
  });

  it("should_shift_sleeve_outward_with_the_body_when_bodyWidth_is_1_2", () => {
    const profile: FitProfile = { ...NEUTRAL, bodyWidth: 1.2 };
    const input = new Float32Array([0.25, 0.1, 0]);

    const out = reshapeGarment(input, profile);

    expectVertex(out, 0, [0.28, 0.1, 0]);
  });

  it("should_scale_offset_from_sleeve_axis_when_sleeveWidth_is_1_5", () => {
    const profile: FitProfile = { ...NEUTRAL, sleeveWidth: 1.5 };
    const input = new Float32Array([0.25, 0.14, 0.02]);

    const out = reshapeGarment(input, profile);

    expectVertex(out, 0, [0.25, 0.16, 0.03]);
  });

  it("should_lengthen_mirrored_when_sleeve_vertex_is_on_the_left", () => {
    const profile: FitProfile = { ...NEUTRAL, sleeveLength: 2 };
    const input = new Float32Array([-0.25, 0.1, 0]);

    const out = reshapeGarment(input, profile);

    expectVertex(out, 0, [-0.35, 0.1, 0]);
  });

  it("should_land_halfway_between_body_and_sleeve_when_vertex_is_mid_blend", () => {
    const profile: FitProfile = { ...NEUTRAL, sleeveLength: 2 };
    const input = new Float32Array([0.16, 0.1, 0]);

    const out = reshapeGarment(input, profile);

    expectVertex(out, 0, [0.165, 0.1, 0]);
  });

  it("should_not_pull_inward_when_vertex_is_on_the_shoulder_side_of_anchor", () => {
    const profile: FitProfile = { ...NEUTRAL, sleeveLength: 2 };
    const input = new Float32Array([0.145, 0.1, 0]);

    const out = reshapeGarment(input, profile);

    expectVertex(out, 0, [0.145, 0.1, 0]);
  });

  it("should_lengthen_along_a_diagonal_when_sleeveAxis_points_down_and_out", () => {
    const profile: FitProfile = {
      ...NEUTRAL,
      sleeveAxis: [1.6, -1.2],
      sleeveLength: 2,
    };
    const input = new Float32Array([0.23, 0.04, 0]);

    const out = reshapeGarment(input, profile);

    expectVertex(out, 0, [0.31, -0.02, 0]);
  });

  it("should_not_widen_when_sleeve_vertex_is_on_the_shoulder_side_of_anchor", () => {
    const profile: FitProfile = {
      ...NEUTRAL,
      armpitX: 0.1,
      blendWidth: 0.02,
      sleeveWidth: 1.5,
    };
    const input = new Float32Array([0.13, 0.2, 0.02]);

    const out = reshapeGarment(input, profile);

    expectVertex(out, 0, [0.13, 0.2, 0.02]);
  });

  it("should_widen_halfway_when_vertex_is_halfway_down_the_width_ramp", () => {
    const profile: FitProfile = {
      ...NEUTRAL,
      armpitX: 0.1,
      blendWidth: 0.02,
      sleeveWidth: 1.5,
      sleeveWidthRamp: 0.05,
    };
    const input = new Float32Array([0.175, 0.14, 0.02]);

    const out = reshapeGarment(input, profile);

    expectVertex(out, 0, [0.175, 0.15, 0.025]);
  });

  it("should_stay_body_when_wide_vertex_is_below_armpit_height", () => {
    const profile: FitProfile = { ...NEUTRAL, sleeveLength: 2 };
    const input = new Float32Array([0.25, -0.15, 0]);

    const out = reshapeGarment(input, profile);

    expectVertex(out, 0, [0.25, -0.15, 0]);
  });

  it("should_keep_vertex_on_the_centre_line_when_x_is_zero", () => {
    const input = new Float32Array([0, 0.2, 0.03]);

    const out = reshapeGarment(input, OVERSIZE_TEST);

    expectVertex(out, 0, [0, 0.2, 0.03]);
  });
});
