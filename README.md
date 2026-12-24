# AQUA

A desktop WebGL 2 net fishing game built with Three.js. Run `npm ci` and `npm run dev`, then open the local address printed by Vite. The game starts in the water. A hardware-accelerated browser is recommended.

## Field journal

There are 60 catchable species including 57 fish, the reef crab, Caribbean spiny lobster and scarlet skunk cleaner shrimp. The 48 new fish have IDs 10–57 so earlier discoveries keep their original IDs. Press J to search by common or scientific name, filter by habitat, or see what remains undiscovered. Select an undiscovered species to visit its zone and briefly track an individual. Select a discovery to examine it again.

| Game zone | Dive depth | Encounters |
| --- | --- | --- |
| Open water | 3.4 m | Yellowfin tuna, wahoo, mahi-mahi and other fast swimmers |
| Reef | 6.2 m | Clownfish, tangs, butterflyfish, puffers, crabs, lobsters and shrimp |
| Slope | 15 m | Lionfish, groupers, wrasses and emperor angelfish |
| Trench | 31 m | Coelacanth, orange roughy, pinecone fish and oarfish |

Depths, specimen measurements, rarity and swimming styles are gameplay settings. The fictional reserve combines different oceans and compresses real depth ranges. The generated fish illustrations are intended for play, not field identification.

## Playing

- Drag to aim. Swim with WASD. Hold Shift + W or the on-screen Fast swim button to reach 10 m/s. Fish appear ahead as you travel. Slow down before you get close or they will flee. E rises, C descends, and the scroll wheel changes depth.
- Swim forward to find more fish. Swimming unlocks additional individuals over the first 70 m, including three 18-fish sardine schools. New encounters continue beyond that. Aim the center dot at a single sardine to catch it.
- Sharks are rare. The first patrol can appear after 65–110 m of forward travel. After a patrol ends, the next one needs another 120–165 m. Red dots on sonar mark sharks. When the warning appears, steer away and sprint until you are over 11 m away. If a shark approaches during a shot, press Shift or Fast swim to drop the net and escape. If caught you return to the boat with your journal intact. The sanctuary is safe.
- Q pings sonar. Aim with the center dot. Click anywhere in the water, press Space or select Fire net to shoot straight ahead up to 20 m. Lead fast swimmers. The net travels at 15 m/s and retrieves the first catch automatically. A miss briefly retracts the net before you can shoot again.
- Look for crabs and spiny lobsters walking on the sand and cleaner shrimp hovering above it. Six of each live on the reef. Use the journal to track an undiscovered species.
- B switches between boat and dive. On the boat, open Net sight with Q or the action button to aim below the water.
- J opens the journal. Select an undiscovered species to travel to its habitat and track it briefly. Look for the oarfish in Midnight Trench.
- Drag a catch to examine it. Both release and save record discoveries in this browser. Saved fish have a separate journal label. All discovered species swim in the sanctuary.
- Click the sun to change the light. Settings also offers automatic cycling. Sound starts muted.

## Build and checks

`npm run build` writes the production site to dist. Serve it over HTTP at the root of a site. `npm test` starts a separate local server, runs a desktop Chrome playthrough using Playwright and writes images in screenshots. This test requires Google Chrome.

Runtime textures are included in public. assets.mjs and pack-fish.mjs are optional packing utilities for the original PNGs, which are not required to play or build.

## Scope

Distant reef and trench scenery uses generated imagery projected by viewing direction. The sand and nearby textured coral patches stay fixed in world space. The sand fades out when diving into the trench. The boat uses a separate surface view. The fish have textured, curved body meshes, shader-driven swimming, a PBR material and a thin-fin lighting approximation. Gear, foreground plants and particles use separate geometry. The scenery has no terrain collision. The atoll combines species from different habitats, including a freshwater koi. Fish sizes are adjusted for visibility. Catch statistics, behavior, light scattering and water forces are simulated for gameplay.

## Species references

Selected identification references from Fishes of Australia include the [longnose hawkfish](https://fishesofaustralia.net.au/Home/species/2428), [harlequin tuskfish](https://fishesofaustralia.net.au/Home/species/1923), [Picasso triggerfish](https://fishesofaustralia.net.au/home/species/769), [pinecone fish](https://fishesofaustralia.net.au/home/species/3730) and [humpback grouper](https://fishesofaustralia.net.au/Home/species/4661). The [FishBase field guide](https://www.fishbase.se/Fieldguide/FieldGuideSummary.php?c_code=591&genusname=Holocentrus&speciesname=adscensionis) covers the squirrelfish.
