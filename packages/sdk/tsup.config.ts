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

  // DTS configuration
  dts: {
    resolve: true,
    // Add entry point for better DTS generation
    entry: ["src/index.ts"],
    // Only generate declarations, don't emit JS during DTS phase
    only: false,
  },

  // Properly externalize peer dependencies that should not be bundled
  external: [
    // Solana dependencies (should be peer deps)
    "@coral-xyz/anchor",
    "@solana/spl-token",
    "@solana/wallet-adapter-react",
    "@solana/web3.js",
    // React dependencies for React Native compatibility
    "react",
    "react-native",
  ],

  // Bundler-specific configurations
  esbuildOptions(options) {
    // Ensure proper handling of CommonJS modules
    options.mainFields = ["module", "main"];
    options.conditions = ["import", "require", "default"];
  },
};

export default config;
