import { fileURLToPath } from "node:url";

/**
 * Point Tailwind at this app's config by absolute path. `npm run dev` at the
 * 3dCommerce root starts Next from there, and Tailwind otherwise looks for
 * tailwind.config.* in the current working directory (and finds none).
 * @type {import('postcss-load-config').Config}
 */
const config = {
  plugins: {
    tailwindcss: {
      config: fileURLToPath(new URL("./tailwind.config.ts", import.meta.url)),
    },
  },
};

export default config;
