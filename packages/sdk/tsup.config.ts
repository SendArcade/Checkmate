import type { Options } from "tsup";

const config: Options = {
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  target: ["es6"],
  platform: "neutral",
  splitting: true,
  sourcemap: true,
  minify: false,
  clean: true,
  skipNodeModulesBundle: true,

  dts: {
    resolve: true,
    entry: ["src/index.ts"],
    only: false,
  },

  external: [
    // Solana dependencies (should be peer deps)
    "@coral-xyz/anchor",
    "@solana/spl-token",
    "@solana/web3.js",
    "react",
    "react-native",
  ],

  esbuildOptions(options) {
    // Ensure proper handling of CommonJS modules
    options.mainFields = ["module", "main"];
    options.conditions = ["import", "require", "default"];
  },
};

export default config;
