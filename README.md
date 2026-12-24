# AQUA

A desktop WebGL 2 net fishing game built with Three.js. Run `npm ci` and `npm run dev`, then open the local address printed by Vite. The game starts in the water. A hardware-accelerated browser is recommended.

## Field journal

There are 78 catchable species including 67 fish, the day octopus, reef crab, Caribbean spiny lobster, scarlet skunk cleaner shrimp, common starfish, two brittle stars, two clams, blue mussel and queen scallop. The six glowing species use IDs 60–65, preserving earlier discoveries. Press J to search by common or scientific name, filter by habitat, or see what remains undiscovered. Select an undiscovered species to visit its zone and briefly track an individual. Select a discovery to examine it again.

| Game zone | Dive depth | Encounters |
| --- | --- | --- |
| Open water | 3.4 m | Yellowfin tuna, wahoo, mahi-mahi and other fast swimmers |
| Reef | 6.2 m | Clownfish, tangs, butterflyfish, moray eels, octopuses, stonefish, stingrays, puffers, crabs, lobsters and shrimp |
| Slope | 15 m | Lionfish, groupers, wrasses and emperor angelfish |
| Trench | 30–31 m | Electric eel, coelacanth, orange roughy, pinecone fish and oarfish |
| Abyss | 44–65 m | Lanternfish, marine hatchetfish and viperfish |
| Abyss | 76–100 m | Humpback anglerfish, gulper eel and black dragonfish |

Free-swimming fish normally found deeper than 40 m can travel up to 20 m above or below their usual depth. Other fish make shorter trips of 1–2 m. Each trip has a 99% chance of returning to the usual depth and a 1% chance of settling at the new depth. Sardines follow their school leader. Bottom dwellers stay near the sand.

Depths, specimen measurements, rarity and swimming styles are gameplay settings. The fictional reserve combines different oceans and compresses real depth ranges. The generated fish illustrations are intended for play, not field identification.

## Playing

- Drag to aim. Swim with WASD. Hold Shift + W or the on-screen Fast swim button to reach 10 m/s. Fish appear ahead as you travel. Slow down before you get close or they will flee. E rises, C descends, and the scroll wheel changes depth. You stop above the sand at 7.25 m. Gold sonar circles mark caves and long outlines mark trenches. Swim straight ahead for 10 m to reach the first cave or 34 m to reach the first trench. Trenches run east–west for 32 m. Hold C inside either outline to descend through the shelf. Daylight gradually fades from the entrance to about 18 m. Below 13 m you can swim freely through Midnight Trench and down to 100 m. Look for the black dragonfish near 97 m. Hold E under an opening to return.
- Look northwest from the starting point for the first giant boulder. Small fish hide in the cracks for 3–6 seconds. Wait until they swim out to net them.
- Swim forward to find more fish. Swimming unlocks additional individuals over the first 70 m, including three 18-fish sardine schools. New encounters continue beyond that. Aim the center dot at a single sardine to catch it.
- You start with 100 HP and recover 1 HP per second of gameplay up to 100, even during attacks. Red sonar dots mark great barracudas, viperfish and sharks. After each bite, barracudas circle you before charging from a new angle. Sharks and viperfish back away before charging again. Sharks deal 40 damage per bite, barracudas 20 and viperfish 11. Sprint more than 11 m away to escape. Press Shift during a shot to drop the net. Fire the net at charging or retreating barracudas and viperfish to catch them and stop the attack. Sharks cannot be caught. Returning to the boat restores full health. At zero HP you return automatically with your journal intact. The sanctuary is safe.
- Yellowfin tuna, wahoo and other fast open-water fish can burst sideways at 9 m/s. Approach slowly and lead the shot.
- Barracudas and viperfish normally appear after 60–110 m of forward swimming. One in five dives can have an early viperfish in the deep. After an escape or catch, the same species needs another 175–255 m to reappear. Standard sharks stay at 50 m or shallower. Below 50 m the [bluntnose sixgill shark](https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/bluntnose-sixgill-shark/) patrols instead. Both are uncatchable. Shark patrols start after 145–195 m and recur after another 245–335 m.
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
