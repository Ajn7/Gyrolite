import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

const APP_DIR = fileURLToPath(new URL("../../", import.meta.url));
const WORKSPACE_ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const requireFromApp = createRequire(APP_DIR + "package.json");
/** The `.flex` utility rule: present only when Tailwind scanned our sources. */
const FLEX_UTILITY = /\.flex\s*\{[^}]*display:\s*flex/;

/**
 * Build globals.css the way Next does: the app's real postcss.config.mjs,
 * with Next started from `cwd` (the root `npm run dev` starts it from 3dCommerce).
 */
async function buildCss(cwd: string): Promise<string> {
  const previous = process.cwd();
  process.chdir(cwd);
  try {
    const postcss = requireFromApp("postcss");
    const { default: config } = await import(APP_DIR + "postcss.config.mjs?t=" + Date.now());
    const plugins = Object.entries(config.plugins).map(([name, options]) =>
      requireFromApp(name)(options),
    );
    const css = await readFile(APP_DIR + "src/app/globals.css", "utf8");
    return (await postcss(plugins).process(css, { from: undefined })).css;
  } finally {
    process.chdir(previous);
  }
}

describe("Tailwind CSS build", () => {
  it("should_generate_layout_utilities_when_built_from_the_workspace_root", async () => {
    const css = await buildCss(WORKSPACE_ROOT);

    expect(css).toMatch(FLEX_UTILITY);
  });

  it("should_generate_layout_utilities_when_built_from_the_app_folder", async () => {
    const css = await buildCss(APP_DIR);

    expect(css).toMatch(FLEX_UTILITY);
  });

  it("should_include_the_theme_colours_when_the_app_config_is_loaded", async () => {
    const css = await buildCss(WORKSPACE_ROOT);

    expect(css).toContain(".border-rule");
  });
});
