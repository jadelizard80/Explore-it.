# AQUA

A WebGL 2 net fishing game built with Three.js, for computers, phones and tablets. Run `npm ci` and `npm run dev`, then open the local address printed by Vite. The game starts in the water. A hardware-accelerated browser is recommended.

## Field journal

There are 134 catchable species including 90 fish, three jellyfish, the Portuguese man o’ war, the bottlenose dolphin, six seabirds, a frog and its tadpole, the blue crab, emerald crab, the Atlantic horseshoe crab, the day octopus, reef crab, Caribbean spiny lobster, American lobster, scarlet skunk cleaner shrimp, Randall’s pistol shrimp, tiger pistol shrimp, peacock mantis shrimp, common prawn, common starfish, two brittle stars, two clams, blue mussel, queen scallop, acorn barnacle, purple sea urchin, common periwinkle, dog whelk and eight animals without a backbone from the deep trench. The six glowing species use IDs 60–65, preserving earlier discoveries. Press J to open a gallery of every species. The color of each frame stands for its habitat, and the colored buttons above filter by habitat or show what remains undiscovered. You can also search by common or scientific name. Select any species to examine it, then choose **Teleport to** followed by its name to visit its habitat and briefly track an individual. Previewing a species does not record a catch.

| Game zone  | Dive depth | Encounters                                                                                                        |
| ---------- | ---------- | ----------------------------------------------------------------------------------------------------------------- |
| Open water | 3.4 m      | Sailfish, dolphins, humpback whales, whale sharks, suckerfish, yellowfin tuna, wahoo, mahi-mahi and other fast swimmers                                                          |
| Reef       | 6.2 m      | Clownfish, tangs, butterflyfish, moray eels, octopuses, stonefish, stingrays, puffers, crabs, lobsters and shrimp |
| Slope      | 15 m       | Lionfish, groupers, wrasses and emperor angelfish                                                                 |
| Trench     | 30–31 m    | Electric eel, coelacanth, orange roughy, pinecone fish and oarfish                                                |
| Abyss      | 44–65 m    | Lanternfish, marine hatchetfish and viperfish                                                                     |
| Abyss      | 76–100 m   | Humpback anglerfish, gulper eel and blobfish                                                                      |
| Mud plain  | 100 m      | Pink coffinfish and Japanese spider crabs                                                                         |
| Deep trench | 100–250 m | Barreleyes, squids, fangtooths, seadevils, black dragonfish, dumbo octopuses, and tripod fish and sea pigs on the floor |

Free-swimming fish normally found deeper than 40 m can travel up to 20 m above or below their usual depth. Other fish make shorter trips of 1–2 m. Each trip has a 99% chance of returning to the usual depth and a 1% chance of settling at the new depth. Sardines follow their school leader. Bottom dwellers stay near the sand.

At night, deep-water fish swim up a level. Fish from the slope and the trench come up through the caves and trenches to the reef, 3.5–7 m deep. That includes the lionfish and the electric eel, so watch out. Fish from the abyss rise to 40% of their usual depth, for example from 86 m to 34 m. When the night ends they all swim back down the same way. Turn on Day and night cycle in Settings to let time pass on its own: the sun rises, crosses the sky and sets, then the moon and stars come out. A whole day takes 12 minutes, and picking a time of day moves the clock there. Goals show the depth where a fish lives at that time of day, and the journal's teleport takes you there. The blobfish, bottom dwellers and animals of the deep trench stay where they are.

Depths, specimen measurements, rarity and swimming styles are gameplay settings. The fictional reserve combines different oceans and compresses real depth ranges. The generated fish illustrations are intended for play, not field identification.

## Playing

- Drag to aim. Swim with WASD. Hold Shift + W or the on-screen Fast swim button to reach 10 m/s. Fish appear ahead as you travel. Slow down before you get close or they will flee. E rises, C descends, and the scroll wheel changes depth. You stop above the sand at 7.25 m. Gold sonar circles mark caves and long outlines mark trenches. Swim straight ahead for 10 m to reach the first cave or 34 m to reach the first trench. Trenches run east–west for 32 m. Hold C inside either outline to descend through the shelf. The water is light blue down to 10 m, then daylight gradually fades until about 18 m. Below 13 m you can swim freely through Midnight Trench and down to 100 m. A plain of mud covers the bottom there. Deep trenches wind through it from east to west, about 30 m wide and 120 m apart, and go down to a second muddy floor at 250 m. The first one lies 25 m north of the first cave. From 50 m down, two blue lines on the radar show its edges, and Deep trench in Settings takes you there. Your lamp lights about 20 m around you. Look for the black dragonfish near 225 m. Hold E under an opening to return.
- On a phone or tablet, hold Swim, Fast swim, Up or Down with your left thumb and drag anywhere to look at the same time. Slide the thumb between the buttons to change speed. The large button on the right fires, and tapping the radar pings sonar. Morph, sound, the time of day and your story are in Settings.
- Look northwest from the starting point for the first giant boulder. Small fish hide in the cracks for 3–6 seconds. Wait until they swim out to net them.
- Psychedelic frogfish crawl along the tops of coral patches, turning around at the edges.
- Common periwinkles and dog whelks crawl on the reef floor. Both snails have 8 HP and can be caught with the 15 m starter net.
- Sailfish cruise near 3 m in schools of four or five. They follow sardine schools and take turns darting in to feed. Each sailfish has 80 HP and requires the 30 m net.
- Bottlenose dolphins pass through in pods of three to five near the surface. They circle you for a while and swim on, and another pod comes after 50 to 110 m of swimming. Each dolphin has 60 HP and requires the 30 m net.
- Dolphins and whales come up for air. Each dolphin surfaces about every 13 seconds and the whale every 26. Their backs break the water and they blow a cloud of spray, which you can also watch while afloat.
- A humpback whale glides by after your first 40 to 80 m of swimming, then every 150 to 250 m. It has 240 HP. No net holds it, but it can be shot. The journal lists it without counting it as a discovery. Select it there to visit one.
- A whale shark comes by after your first 60 to 130 m of swimming, then every 140 to 260 m. It is 9 m long and has 240 HP, the same as the whale. It is peaceful: it never attacks, not even when you shoot it. No net holds it.
- 24 species live only from 100 to 250 m, together with the black dragonfish. Each one keeps to its own depth, so swim down slowly to see them all. Some stand or crawl on the mud, such as the tripod fish, sea pig and giant isopod. No sharks patrol below 100 m. The real animals live far deeper, so their depths are scaled to fit, in about the same order.
- Nine in ten sharks and whales carry suckerfish, which hold on with the disc on their head. One to three live sharksuckers ride on either shark, and two to four whalesuckers on the humpback. They follow the moving skin and now and then slide to another spot. Aim the 20 m net at one to pull it off. A shot, a scare or the death of the host makes them swim free. Select Whalesucker in the journal to visit a whale that carries some.
- Swim forward to find more fish. Swimming unlocks additional individuals over the first 70 m, including three sardine schools of 10 to 100 fish. New encounters continue beyond that. Aim the center dot at a single sardine to catch it.
- You start with 102 HP and recover 1 HP per second of gameplay up to 102, but only after 6 seconds without taking damage. You do not heal during an attack, a sting or venom. Red sonar dots mark great barracudas, viperfish and sharks. After each bite, barracudas circle you before charging from a new angle. Sharks and viperfish back away before charging again. Sharks deal 40 damage per bite, barracudas 20 and viperfish 11. Sprint more than 11 m away to escape a viperfish. Each shark you meet has a 20% chance to want to kill you and an 80% chance to leave you alone for good. A shark that wants to kill you notices you within 8.5 m and never gives up, not even after a bite. It breaks off only while it cannot reach you, such as on land or on the other side of the rock shelf, and comes back as soon as it can. Shoot it dead, or leave it more than 60 m behind. Every bullet that hits a shark, even a peaceful one, has a 70% chance to make it attack you for good and a 30% chance to make it swim away for 6 seconds. Great barracudas do not vanish when a chase ends. After each bite, and every 4 seconds while you are more than 11 m away, they have a 30% chance to lose interest. Beyond 28 m, on land or on the other side of the rock shelf they always do. They then swim off, stay in the water and ignore you for 40 to 70 seconds, after which they may attack again. They also hunt smaller fish. Press Shift during a shot to drop the net. Fire the net at charging or retreating barracudas and viperfish to catch them and stop the attack. Sharks cannot be caught. At zero HP you respawn at the original Azure Atoll starting point, 6.2 m underwater, with 102 HP. You keep your net, guns, ammo, journal and sanctuary. If you have an active goal, you pay its penalty and receive a different goal of the same type. The sanctuary is safe.
- Yellowfin tuna occasionally chase sardines and flying fish. A flying fish can escape by gliding above the water. After eating, the tuna cruises for 30–55 seconds before looking for another meal.
- Yellowfin tuna, wahoo and other fast open-water fish can burst sideways at 9 m/s. Approach slowly and lead the shot.
- Barracudas and viperfish normally appear after 60–110 m of forward swimming. One in five dives can have an early viperfish in the deep. After a catch, or an escape from a viperfish, the same species needs another 175–255 m to reappear. A barracuda or shark stays where it is until you have left it out of sight, about 50–60 m behind, and only then can another one come. Standard sharks stay at 50 m or shallower. Below 50 m the [bluntnose sixgill shark](https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/bluntnose-sixgill-shark/) patrols instead. Both are uncatchable. Shark patrols start after 145–195 m and recur after another 245–335 m.
- Q pings sonar. Aim with the center dot. Click anywhere in the water, press Space or select Fire net to shoot straight ahead. The starting net reaches 15 m. Lead fast swimmers. The net travels at 15 m/s and retrieves the first catch automatically. A miss briefly retracts the net before you can shoot again.
- Moon and crystal jellyfish are harmless in Aqua. A rare box jellyfish appears after 500 m of swimming and stings for 40 HP plus 2 HP per second for 30 seconds. Healing pauses while the sting lasts.
- Extremely rarely, once in 20,000 m of swimming, you meet a jellyfish bloom: 48 harmless moon and crystal jellies gathered in a streak by the current. They pulse upwards, then sink with their tentacles spread to catch plankton, and come closer to the surface at night. Young fish shelter under the moon jellies, crystal jellies glow green when you touch them, and orbicular batfish come to eat a jelly now and then. The Jellyfish bloom button in Settings takes you to one.
- Jellies have their real proportions, enlarged 1.6 times. Birds and sharks leave them alone, but batfish eat them.
- Floating at the surface is not safe. Sharks and barracudas bite from below and a man o’ war can still sting you. Beaches and islands are safe.
- Touching a stonefish costs 60 HP, then 4 HP per second for 5 seconds. Healing pauses while the venom lasts.
- The Portuguese man o’ war has 20 HP and appears near the surface once per 60,000 m of swimming. Contact costs 60 HP and traps you until death, draining 10 HP each second. Journal visits bypass the distance requirement without using up a wild encounter. The 30 m net can catch it.
- The wind carries the man o’ war towards fish near the surface. It also holds up to four fish that brush its tentacles. They struggle, lose 4 HP per second and are pulled up to the float.
- Watch small rock arches from a few metres away. Peacock mantis shrimp have 18 HP and fit the 15 m starter net. On 99% of hunts they wait for a passing crab and kill it with one punch. On the other 1% they strike a random nearby non-crab animal for 10 damage. When morphed, aim at a small fish within 1.5 m and press F to punch.
- Look for small holes rimmed with shell fragments in open reef sand. Wheeler’s shrimp goby stands guard while Randall’s pistol shrimp pushes sand out. Watch from 3 m away as the shrimp pushes a heap of sand up the tunnel with its claws, shoves it against a growing pile and goes back inside for more. It leaves the heap behind when something scares it. After every 3 to 7 loads it rests for 8 to 14 seconds, halfway out of its burrow. Now and then it snaps its big claw and kills a tiny animal beside it, such as a snail, prawn or a tiny fish that came to look. It never harms its gobies. A netted pistol shrimp has a 30% chance of snapping at you for 20 HP, then 2 HP per second for 6 seconds. Approach to see the goby flick its tail and the shrimp dart into the burrow. Move away and the goby will peek out before its partner. At other burrows, a blue-spotted yellow watchman goby stands guard for a tiger pistol shrimp. Outside the two journal locations, only a quarter of potential sites can host a burrow. Each burrow has one pistol shrimp (10 HP) and one to three gobies (15 HP each). About one burrow in 1,000 has four gobies. All fit the 15 m net.
- Clams lie in clusters about every 20 m across the sand. Mussels and barnacles grow on the ledges and giant boulders and can be netted there. Each ledge has one common starfish and both brittle stars. The starfish climbs onto a mussel and takes 10 minutes to eat it. Mussels grow back after 20 minutes.
- Common prawns gather in groups of six beneath low rock ledges, where they walk on the walls and the roof. Now and then one or two walk out over the sand to feed. If one of them notices you within 3 m, it runs back in, and the group stays inside while you are that close. When a moray approaches, the group swims to a nearby rock. Watch from a few metres away and cast as one comes out to feed. The starter net can catch them.
- The spotted moray eel hides under a rock ledge, darts out to hunt reef crabs, blue crabs, emerald crabs and lobsters, then returns to the same ledge. Wait for it to emerge before casting.
- The day octopus sprays a cloud of ink when your net gets close. The ink clears after 4 seconds.
- When a reef or emerald crab notices you, it has a 30% chance to burrow, a 69% chance to run and a 1% chance to carry on as usual. A blue crab has a 40% chance to stand its ground first; otherwise it uses the same odds. It turns to face you, rears up and spreads its open claws, and backs away slowly while you follow. Come within about 0.8 m and it lunges and pinches, at most every 1.8 seconds. A pinch has a 1% chance to take 2 HP and otherwise does no damage. It lowers its claws after 8 to 14 seconds or once you leave. Pinches do not hurt on land or in the sanctuary. If it cannot dig near a ledge or cave, it runs instead. A hidden crab stays hidden until you move away.
- Look for emerald crabs, blue crabs, reef crabs and spiny lobsters walking on the sand and cleaner shrimp hovering above it. Six of each live on the reef. The crabs and lobsters walk several metres to each new destination and often rest under a rock ledge. When you or a predator comes near a lobster, it darts backwards with one to four flaps of its tail 70% of the time, runs away more slowly 28% of the time and burrows into the sand the other 2%. When nothing is close, lobsters also dig in or go under a rock to rest. A hidden lobster waits until you move 6 m away or stay still for 20 minutes of play. You can look around while waiting. Once it emerges, it ignores you until you move again. Use the journal to track an undiscovered species.
- Toggle **Morph** beside the daylight control to stay a diver or enable transformations. It starts on and remembers your choice. Morph on and Morph off are two separate accounts: each saves its own money, nets, guns, bullets, journal, sanctuary and goal, and everything is still there when you switch back. Progress from before there were two accounts belongs to the one you were using. Turning it off while transformed returns you to the diver.
- With Morph on, you can become every animal in the journal. Catch it, right-click it within 20 m, or press **Become it** in the journal, even if you have never caught it. You see through the animal’s eyes and are as small or big as it is, so a shrimp fits under rock ledges and small fish fit into the cracks of the big boulders, where predators cannot find you. Pistol shrimps and gobies can swim down into the burrows in the sand. Other animals are not afraid of you, unless you hurt them. A great barracuda never goes after you while you are an animal that it does not eat, such as a crab, a shrimp, a stinging fish or a very big fish. If you are a small or medium fish, there is a 50% chance each time you meet that it tries to eat you. Birds fly over sea and land, koi and tadpoles swim in their pond, frogs hop around it, shore crabs walk along the beach, and shells, snails, stars and urchins crawl on the bottom. The launcher and gun disappear from view until you switch back. You get its health, swimming speed and an ability on F: a bite, a sting, ink, hiding, a flash, sonar or a dart. Your net and gun still work. Press J to switch back. The animal then returns to the reef, or to the sanctuary if you saved it, and you have the health you had before. If it dies, you also turn back. Fish cannot leave the water.
- Press B to leave the sanctuary.
- J opens the journal, except while you are an animal or a goal is open. Close the goal first. Select any species and use its teleport button to travel to its habitat and track it briefly. Look for the oarfish in Midnight Trench and the blobfish at 90 m.
- Drag a catch to examine it. Both release and save record discoveries in this browser. A bird, pond animal, shell, snail or star that you release stays where you caught it. A saved one leaves the reef. Saved fish have a separate journal label. All discovered species swim in the sanctuary.
- Click the sun to change the light. Settings also offers automatic cycling, a table of every key, and short tips by topic. Sound starts muted.

## Seagrass plains

Now and then the reef gives way to a seagrass plain of 100 by 100 m, without coral or giant boulders. The nearest one begins 90 m west of the start. Others lie roughly 400 m apart. The Seagrass plain button in Settings takes you to the closest one.

## Kelp forests

Kelp forests are rare. Each covers 400 by 400 m, with stalks that reach the surface and trail along it, and winding lanes between them. The nearest one begins 330 m due south of the start. Neighboring forest centers are 2,000 m apart. Choose Kelp forest in Dive settings to visit the nearest one. A forest shows as a green area on the sonar. Barracudas, viperfish and sharks have a 30% chance per approach to enter the kelp or follow you inside. Otherwise they turn away at the edge. Barracudas then lose interest, but a shark that wants to kill you tries again. Each sailfish and mahi-mahi also has a 30% chance to enter, even while hunting prey.

Each forest has 30–100 purple sea urchins clinging to kelp stalks. They have 10 HP and fit the 15 m starter net. Press J and select Purple Sea Urchin before your first catch to track one.

## Surface and islands

Hold E to rise to the surface. To dive again, hold C, scroll down, or look down and swim forward. Small islands with one or two palm trees stand about 1000 m apart. The first is about 80 m southeast of the start. The arrow under the compass points to the nearest one, and Settings has a button that takes you there. Drive up the beach to go ashore. Sea animals can still attack you while you float, but not on land.

Each island has a 40% chance of a pond with golden koi, green frogs and tadpoles. The first island always has one. Koi no longer live in the ocean. Rocks stand along the shore, except on the south beach where you land. Blue crabs and reef crabs walk from rock to rock and rest under them for 25 to 50 seconds. When you come within 3 m, they use the same odds as underwater crabs. Those that run head for the nearest rock. Atlantic horseshoe crabs crawl in the shallow water around the beach. The 15 m net holds all of these.

Tropical flyingfish swim just below the surface with their wings folded. When mahi-mahi (dolphinfish) chase them, they leap out, open their wings and glide. Red-footed boobies and a great frigatebird fly ahead of the chase and eat flyingfish and other small fish. A chase starts every 25 to 45 seconds while you are near the surface.

Each island has brown noddies and ruddy turnstones (Common), white terns, red-footed boobies and red-tailed tropicbirds (Rare) and a great frigatebird (Legendary). Birds can be caught, shot and picked as goals. They fly off when you come within 3.4 m, circle the island and land again.

## Goals, money and the shop

You pilot a small submarine that can also go on land, and you are trying to survive. Select Story or press I to read the introduction.

- Select Net goal for a random fish, crustacean or mollusk to catch, or Gun goal for one to shoot. Only one goal is active, and only its own method completes it. A net goal pays $1 (Common), $3 (Rare), $4 (Precious) or $5 (Legendary). A gun goal pays half, including $2.50 for a shark. Dying with an active goal, switching goals or selecting Close goal costs $1, $3, $4 or $6. Your balance never goes below zero.
- The 15 m net holds Common and Rare species up to 30 cm. The 20 m net holds every Common and Rare species except the great barracuda and bottlenose dolphin, which require the 30 m net. Both smaller nets hold all three tangs, all three angelfish, the mandarinfish, golden koi and cleaner shrimp. The 30 m net holds everything except sharks and whales. Net goals only ask for what your net can hold, including crabs, lobsters, shrimp, barnacles, clams, mussels, scallops, snails and the octopus. Gun goals need a gun and can be any fish, any bird, a dolphin, a whale or either shark.
- Press P for the shop. Pick a net, gun or bullet on its shelves to see a larger picture and its numbers, then buy it at the counter. 20 m and 30 m nets replace the net in your first slot. The second slot holds one gun. Guns you own can be swapped in the shop, and bullets are sold separately.
- Press 1 for the net and 2 for the gun. A click fires one pistol or rifle bullet. For the machine gun, a click starts firing and another click stops.
- Animals have health and recover 1 HP every 2 seconds. Sharks and whales can be shot but not caught. The journal shows the blacktip reef shark and the bluntnose sixgill shark first, without counting them as discoveries. Select one there to read about it, visit it or become it. A shot animal returns later and is not added to the journal.
- Every price, reward, range, damage and health number is in `src/config/balance.js`.

## Project layout

The root `index.html` loads `src/main.js` and `src/style.css`.

| Folder | Contents |
| --- | --- |
| `src/animals/` | Movement, schooling, feeding and other animal behaviors |
| `src/models/` | Animal meshes and skins |
| `src/world/` | Ocean, terrain, islands and habitats |
| `src/gameplay/` | Encounters, hunting, hazards and goals |
| `src/equipment/` | Fishing gear and guns |
| `src/economy/` | Wallet and purchases |
| `src/config/` | Balance settings and journal IDs |
| `src/platform/` | Saves, mute and events for the site that hosts the game, and play statistics |
| `src/data/` | Species catalog, field guide and fish shapes |
| `src/ui/` | Pages that open over the game |
| `public/` | Runtime textures, journal images and shop pictures |
| `tests/` | Unit tests and browser playthroughs |
| `scripts/` | Asset preparation utilities |

## Build and checks

Run commands from the project root.

- `npm run build` writes the website to `dist/`. Serve it over HTTP from any folder of a site.
- `npm run build:crazygames` writes the CrazyGames version to `dist-crazygames/`. `npm run dev:crazygames` runs it locally with the SDK in test mode.
- `npm run test:sites` opens both builds in Google Chrome from a subfolder. Build them first.
- `npm run test:unit` runs the unit tests without a browser.
- `npm test` runs the unit tests and Playwright playthroughs using a local server and Google Chrome. It writes images to `screenshots/`.

`scripts/shell-icons.mjs` and `scripts/shop-icons.mjs` redraw journal and shop pictures from the 3D models. `scripts/assets.mjs` and `scripts/pack-fish.mjs` are optional packing utilities for the original PNGs, which are not required to play or build. The fish packer writes profiles to `src/data/fishShapes.json`.

## Deployment

Both sites use the same code. Only the CrazyGames build loads the CrazyGames SDK, which stores saves in the player's account, reports when play starts and stops, and mutes the game when the site asks.

`.github/workflows/deploy.yml` tests and builds both versions on every pull request and push to `main`.

- **GitHub Pages:** pushes to `main` go live at <https://jadelizard80.github.io/Explore-it./>. This needs one setting, once: in the repository, open Settings → Pages and set Source to GitHub Actions.
- **CrazyGames:** open the finished run under Actions, download `aqua-crazygames` and upload that zip in the [developer portal](https://developer.crazygames.com). Choose HTML5 and turn on Progress Save through the SDK's Data module. If it is off, saves stay in the browser.

## Play statistics

The GitHub Pages site reports play to [PostHog](https://us.posthog.com/project/846541). Development, tests and the CrazyGames build report nothing. PostHog loads 3 seconds after the game, and a browser that sends Do Not Track or Global Privacy Control is left alone. Players are known only by a random ID kept in the browser.

| Event | Sent when |
| --- | --- |
| `game_started` | The game opens |
| `goal_started`, `goal_completed`, `goal_dropped` | A goal begins, pays out, or is closed or switched |
| `animal_caught`, `animal_shot` | An animal is netted and released or saved, or killed with a gun |
| `player_died` | Health runs out, as the diver or as an animal |
| `shop_opened`, `item_bought` | The shop opens, or a net, gun or bullets are bought |
| `became_animal`, `morph_switched` | The player turns into an animal, or changes account |
| `performance` | Every minute of play, with the frame rate and frame lengths |
| `$exception` | The game has an error, at most 10 per visit |

Every event except errors also carries the depth, the money and whether Morph is on. To add one, call `log("event_name", { details })` in `src/main.js`, but never on every frame. CrazyGames requires a privacy notice in the game before `src/platform/analytics.js` may be turned on there.

## Scope

The water stays light blue down to 10 m. Sunbeams, reflections and the moving light patterns on the reef follow the sun’s compass bearing as you swim and turn. The sand and nearby textured coral patches stay fixed in world space. The sand fades out when diving into the trench. The fish have textured, curved body meshes, shader-driven swimming, a PBR material and a thin-fin lighting approximation. Gear, foreground plants and particles use separate geometry. The atoll combines species from different habitats, including freshwater koi in the island ponds. Fish sizes are adjusted for visibility. Catch statistics, behavior, light scattering and water forces are simulated for gameplay.

## Species references

Selected identification references from Fishes of Australia include the [longnose hawkfish](https://fishesofaustralia.net.au/Home/species/2428), [harlequin tuskfish](https://fishesofaustralia.net.au/Home/species/1923), [Picasso triggerfish](https://fishesofaustralia.net.au/home/species/769), [pinecone fish](https://fishesofaustralia.net.au/home/species/3730) and [humpback grouper](https://fishesofaustralia.net.au/Home/species/4661). The [FishBase field guide](https://www.fishbase.se/Fieldguide/FieldGuideSummary.php?c_code=591&genusname=Holocentrus&speciesname=adscensionis) covers the squirrelfish.

## License

Copyright (c) 2026 jadelizard80. All rights reserved. See [LICENSE](LICENSE). Third-party software keeps its own licenses, listed in [THIRD_PARTY_LICENSES.txt](public/THIRD_PARTY_LICENSES.txt).
