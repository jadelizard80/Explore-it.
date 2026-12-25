import { defineConfig } from "vite";

const sdk = "https://sdk.crazygames.com/crazygames-sdk-v3.js";

// Both sites serve the game from a subfolder, so every path is relative.
export default defineConfig(({ mode }) => {
  const crazyGames = mode === "crazygames";
  return {
    base: "./",
    build: {
      outDir: crazyGames ? "dist-crazygames" : "dist",
      // Three.js alone is larger than the default limit of 500 kB.
      chunkSizeWarningLimit: 1000,
    },
    plugins: crazyGames
      ? [
          {
            name: "crazygames-sdk",
            transformIndexHtml: () => [
              { tag: "script", attrs: { src: sdk }, injectTo: "head-prepend" },
            ],
          },
        ]
      : [],
  };
});
