/** Design fonts available in the text tool. Extensible for custom fonts later. */
export const DESIGN_FONTS = [
  "Inter",
  "Montserrat",
  "Poppins",
  "Oswald",
  "Bebas Neue",
  "Playfair Display",
  "Lobster",
  "Roboto Mono",
  "Geist",
] as const;

export type DesignFont = (typeof DESIGN_FONTS)[number];

/**
 * Ensure a web font is fully loaded before Fabric rasterizes text with it,
 * then run the callback (typically a canvas re-render / object update).
 */
export async function ensureFontLoaded(family: string, sizePx = 72) {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  try {
    await document.fonts.load(`${sizePx}px "${family}"`);
    await document.fonts.ready;
  } catch {
    /* fall back to default rendering */
  }
}
