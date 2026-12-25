/**
 * Pure mesh reshaping that turns a fitted tee into an oversized cut:
 * wider torso, dropped shoulders and longer, wider sleeves.
 */

/** Shape parameters, in model units, for the right (+x) half; mirrored for -x. */
export interface FitProfile {
  /** Horizontal scale applied to the torso. */
  bodyWidth: number;
  /** |x| where the sleeve begins to take over from the body. */
  armpitX: number;
  /** Height of the armpit; vertices below it always stay body. */
  armpitY: number;
  /** Width of the body-to-sleeve blend zone beyond armpitX / below armpitY. */
  blendWidth: number;
  /** Shoulder pivot the sleeve grows from. */
  sleeveAnchor: [number, number, number];
  /** Direction from shoulder toward the cuff, in the x/y plane. */
  sleeveAxis: [number, number];
  /** Scale along the sleeve axis (length). */
  sleeveLength: number;
  /** Scale perpendicular to the sleeve axis (opening width). */
  sleeveWidth: number;
  /** Distance down the sleeve over which widening ramps from 1 to sleeveWidth. */
  sleeveWidthRamp: number;
}

/** Hermite ease from 0 (at edge0) to 1 (at edge1), clamped. */
function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.min(Math.max((value - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

const lerp = (from: number, to: number, w: number) => from + (to - from) * w;

/**
 * Returns a reshaped copy of a flat [x, y, z, ...] position buffer. Each vertex
 * is blended between a "body" transform (horizontal widening) and a "sleeve"
 * transform (stretch along the sleeve axis, widen around it), weighted by how
 * far past the armpit line it sits. The -x half mirrors the +x half.
 */
export function reshapeGarment(
  positions: Float32Array,
  profile: FitProfile,
): Float32Array {
  if (positions.length % 3 !== 0) {
    throw new RangeError(
      `positions length ${positions.length} is not a multiple of 3`,
    );
  }

  const {
    bodyWidth,
    armpitX,
    armpitY,
    blendWidth,
    sleeveLength,
    sleeveWidth,
    sleeveWidthRamp,
  } = profile;
  const [ax, ay, az] = profile.sleeveAnchor;
  const axisLength = Math.hypot(...profile.sleeveAxis);
  const dx = profile.sleeveAxis[0] / axisLength;
  const dy = profile.sleeveAxis[1] / axisLength;
  // The sleeve's shoulder seam moves out with the widened body.
  const shiftedAx = ax * bodyWidth;

  const out = Float32Array.from(positions);
  for (let i = 0; i < out.length; i += 3) {
    const side = Math.sign(positions[i]);
    const x = Math.abs(positions[i]);
    const y = positions[i + 1];
    const z = positions[i + 2];

    const bodyX = x * bodyWidth;

    // Split the offset from the anchor into along-axis and across-axis parts.
    const relX = x - ax;
    const relY = y - ay;
    const along = relX * dx + relY * dy;
    const acrossX = relX - along * dx;
    const acrossY = relY - along * dy;
    // Only stretch toward the cuff; the shoulder side keeps its shape.
    const stretched = along > 0 ? along * sleeveLength : along;
    // Widening ramps in down the sleeve so the shoulder line stays smooth.
    const width = lerp(1, sleeveWidth, smoothstep(0, sleeveWidthRamp, along));
    const sleeveX = shiftedAx + dx * stretched + acrossX * width;
    const sleeveY = ay + dy * stretched + acrossY * width;
    const sleeveZ = az + (z - az) * width;

    // Sleeve weight: past the armpit line AND above armpit height, so the
    // lower torso (and hem corners) never get stretched like a sleeve.
    const w =
      smoothstep(armpitX, armpitX + blendWidth, x) *
      smoothstep(armpitY - blendWidth, armpitY, y);
    out[i] = side * lerp(bodyX, sleeveX, w);
    out[i + 1] = lerp(y, sleeveY, w);
    out[i + 2] = lerp(z, sleeveZ, w);
  }
  return out;
}
