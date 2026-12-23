# AQUA

A desktop WebGL 2 angling game built with Three.js. Run `npm ci` and `npm run dev`, then open the local address printed by Vite. The game starts in the water. A hardware-accelerated browser is recommended.

## Playing

- Drag to aim. Swim with WASD. E rises, C descends, and the scroll wheel changes depth.
- Q pings sonar. Aim near a fish and click once to cast. The lure attracts a nearby fish automatically. Click again before the bite to retrieve.
- Once hooked, hold the mouse button or Space to reel. Release when strain turns red. Adjust reel drag in settings to trade retrieval speed for line strain.
- B switches between boat and dive. A boat cast follows the lure underwater.
- J opens the journal. Select an undiscovered species to travel to its habitat and track it briefly. Look for the oarfish in Midnight Trench.
- Drag a catch to examine it. Both release and save record discoveries in this browser. Saved fish have a separate journal label. All discovered species swim in the sanctuary.
- Click the sun to change the light. Settings also offers automatic cycling. Sound starts muted.

## Build and checks

`npm run build` writes the production site to dist. Serve it over HTTP at the root of a site. `npm test` starts a separate local server, runs a desktop Chrome playthrough using Playwright and writes images in screenshots. This test requires Google Chrome.

Runtime textures are included in public. assets.mjs is an optional packing utility for the original PNGs, which are not required to play or build.

## Scope

The reef, boat and trench are generated panoramic artwork with animated shader effects and limited parallax. The fish have textured, curved body meshes, shader-driven swimming, a PBR material and a thin-fin lighting approximation. Gear, foreground plants and particles use separate geometry. The scenery has no terrain collision. The atoll combines species from different habitats, including a freshwater koi. Fish sizes are adjusted for visibility. Catch statistics, behavior, light scattering and water forces are simulated for gameplay.
