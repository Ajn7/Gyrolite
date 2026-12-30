import type { Config } from "tailwindcss";

const config: Config = {
  // Resolve relative to this file, not the cwd: `npm run dev` at the
  // 3dCommerce root starts Next from there.
  content: { relative: true, files: ["./src/**/*.{js,ts,jsx,tsx,mdx}"] },
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        rule: "var(--rule)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Helvetica Neue", "Arial", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
