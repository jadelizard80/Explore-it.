// Animals of the deep trenches, from the mud plain at 100 m to the floor at
// 250 m. The real ocean goes far deeper, so their depths are scaled to fit,
// in roughly the same order as in nature. Append only: journal saves use the order.
//
// "size" is the length in the water and "count" how many live near the diver.
// "movement" is cruising speed, turn speed, home range and burst strength.
// "ground" says how an animal lives on the bottom, and "plain" that it lives
// on the mud beside the trench. "stand" is the height of its middle above the
// mud, for a size of 1. Animals with "light" can flash.
const fish = "fish", mollusk = "mollusk", crustacean = "crustacean", soft = "soft";

export const whaleShark = {
  entry: [
    "Whale Shark",
    "Rhincodon typus",
    "Legendary",
    "Warm, open oceans near the surface. The biggest fish in the world swims slowly with its wide mouth open and filters tiny plankton. It is gentle and never attacks. It is far too big for any net.",
    1000,
    19000000,
  ],
};

export const deepLife = [
  {
    entry: ["Barreleye", "Macropinna microstoma", "Precious",
      "The dim water of the North Pacific. Its head is a clear dome, and the green eyes inside it look straight up to spot prey against the faint light above.", 15, 90],
    depth: 150, size: 0.85, movement: [0.08, 1.2, 0.7, 0.8], kind: fish, count: 4,
  },
  {
    entry: ["Dumbo Octopus", "Grimpoteuthis", "Legendary",
      "Close to the floor of the deepest trenches. It flaps two fins that look like big ears and glides on the web between its arms.", 25, 600],
    depth: 235, size: 1, movement: [0.14, 1.1, 1.1, 0.6], kind: mollusk, count: 3, girth: 0.26,
  },
  {
    entry: ["Fangtooth", "Anoplogaster cornuta", "Rare",
      "Deep water in every ocean. For its size it has the longest teeth of any fish. Two sockets beside its brain make room for the lower fangs.", 15, 110],
    depth: 190, size: 0.8, movement: [0.24, 2.2, 1.6, 1.1], kind: fish, count: 4,
  },
  {
    entry: ["Stoplight Loosejaw", "Malacosteus niger", "Precious",
      "Dark water around the world. It hunts with a red light under each eye that most other deep animals cannot see.", 25, 95],
    depth: 180, size: 1.15, movement: [0.3, 2, 1.8, 1.2], kind: fish, count: 3, light: true,
  },
  {
    entry: ["Tripod Fish", "Bathypterois grallator", "Precious",
      "The muddy floor of the deep sea. It stands on three long, stiff fin rays and faces the current, waiting for food to drift by.", 37, 240],
    depth: 250, size: 1.2, movement: [0.16, 1.2, 1, 1], kind: fish, count: 4, ground: "stand", stand: 0.47,
  },
  {
    entry: ["Abyssal Grenadier", "Coryphaenoides armatus", "Common",
      "Just above the deep-sea floor in all oceans. Look for a big head and a body that thins out into a long, rat-like tail.", 90, 3200],
    depth: 240, size: 1.8, movement: [0.28, 1.4, 2.4, 0.9], kind: fish, count: 5,
  },
  {
    entry: ["Slender Snipe Eel", "Nemichthys scolopaceus", "Rare",
      "Open water far below the light. The tips of its thin jaws bend apart like the beak of a bird and never close.", 130, 190],
    depth: 160, size: 2.4, movement: [0.24, 1.3, 2.2, 1], kind: fish, count: 3,
  },
  {
    entry: ["Telescopefish", "Gigantura chuni", "Precious",
      "Deep tropical seas. Its silver body ends in one very long tail ray, and its eyes point forward like a pair of binoculars.", 22, 55],
    depth: 175, size: 1.1, movement: [0.22, 1.5, 1.4, 1], kind: fish, count: 3,
  },
  {
    entry: ["Black Swallower", "Chiasmodon niger", "Rare",
      "Dark water of warm oceans. Its stomach stretches like a balloon, so it can swallow a fish bigger than itself.", 25, 120],
    depth: 195, size: 1.1, movement: [0.2, 1.6, 1.4, 1], kind: fish, count: 3,
  },
  {
    entry: ["Triplewart Seadevil", "Cryptopsaras couesii", "Rare",
      "Open water of the deep. It hangs still and waves a glowing lure. Three wart-like glands on its back give it its name.", 30, 420],
    depth: 205, size: 0.95, movement: [0.07, 1.2, 0.6, 0.6], kind: fish, count: 3, light: true,
  },
  {
    entry: ["Fanfin Seadevil", "Caulophryne jordani", "Legendary",
      "Very deep, still water. Dozens of long rays spread around its body like a web and feel anything that moves nearby.", 20, 350],
    depth: 215, size: 1.1, movement: [0.05, 0.9, 0.5, 0.6], kind: fish, count: 2, light: true, girth: 0.24,
  },
  {
    entry: ["Veiled Bristlemouth", "Cyclothone microdon", "Common",
      "Dark water in all oceans. Bristlemouths are the most common animals with a backbone on Earth. Look for small groups at the top of the trench.", 7, 3],
    depth: 115, size: 0.42, movement: [0.3, 3, 1.8, 0.7], kind: fish, count: 12, light: true,
  },
  {
    entry: ["Giant Cusk-eel", "Spectrunculus grandis", "Rare",
      "Slow and pale, close to the deep sea floor. It swims with its long, soft fins and picks animals out of the mud.", 125, 11000],
    depth: 232, size: 2.1, movement: [0.22, 1.1, 2.2, 0.8], kind: fish, count: 2,
  },
  {
    entry: ["Mariana Snailfish", "Pseudoliparis swirei", "Legendary",
      "The deepest known home of any fish, in the Mariana Trench. Its body is soft and pink, without scales, because hard parts would not survive the pressure.", 24, 160],
    depth: 246, size: 0.9, movement: [0.18, 1.8, 1.4, 0.7], kind: fish, count: 4,
  },
  {
    entry: ["Deep-sea Lizardfish", "Bathysaurus ferox", "Rare",
      "It rests on the mud of the deep sea floor with its head up. When prey swims past, it shoots forward with a mouth full of curved teeth.", 64, 1900],
    depth: 250, size: 1.6, movement: [0.12, 1.3, 1, 1.3], kind: fish, count: 3, ground: "rest", stand: 0.1,
  },
  {
    entry: ["Pink Coffinfish", "Chaunax pictus", "Rare",
      "The mud plain at the edge of the trench. It walks on its fins and blows itself up with water when something scares it.", 40, 1300],
    depth: 100, size: 0.75, movement: [0.07, 1.6, 0.8, 0.5], kind: fish, count: 4, ground: "walk", plain: true, stand: 0.26,
  },
  {
    entry: ["Pointy-nosed Blue Chimaera", "Hydrolagus trolli", "Precious",
      "Deep slopes and trenches of the Pacific. This relative of sharks flies through the water with wide, wing-like fins.", 120, 5200],
    depth: 200, size: 2, movement: [0.36, 1.3, 2.6, 1.1], kind: fish, count: 2,
  },
  {
    entry: ["Vampire Squid", "Vampyroteuthis infernalis", "Legendary",
      "Water with almost no oxygen, where few hunters can follow. It is neither a squid nor a vampire. It eats falling scraps and turns its dark cloak inside out when it is scared.", 30, 450],
    depth: 170, size: 1, movement: [0.16, 1.2, 1.1, 0.8], kind: mollusk, count: 3, light: true, girth: 0.2,
  },
  {
    entry: ["Strawberry Squid", "Histioteuthis heteropsis", "Precious",
      "The twilight water near the top of the trench. Its big eye looks up for shadows, and its small eye looks down for glowing animals.", 25, 400],
    depth: 135, size: 1, movement: [0.24, 1.6, 1.4, 1.2], kind: mollusk, count: 3, light: true, girth: 0.17,
  },
  {
    entry: ["Bloody-belly Comb Jelly", "Lampocteis cruentiventer", "Rare",
      "Deep water off the coasts of the Pacific. Rows of tiny beating combs shimmer in every color. Its dark red belly hides the glow of its meals.", 16, 130],
    depth: 145, size: 0.7, movement: [0.07, 0.8, 0.8, 0.3], kind: soft, count: 4, light: true, girth: 0.28,
  },
  {
    entry: ["Crown Jelly", "Atolla wyvillei", "Rare",
      "Dark water in every ocean. When something attacks it, rings of blue light race around its bell and call bigger hunters to the scene.", 15, 200],
    depth: 185, size: 0.9, movement: [0.08, 0.8, 0.9, 0.3], kind: soft, count: 4, light: true, girth: 0.26,
  },
  {
    entry: ["Giant Isopod", "Bathynomus giganteus", "Rare",
      "It crawls over deep mud and eats whatever sinks down from above. This giant cousin of the woodlouse can live for years without a meal.", 35, 1500],
    depth: 250, size: 0.85, movement: [0.12, 1.2, 1.4, 0.5], kind: crustacean, count: 5, ground: "crawl", stand: 0.12,
  },
  {
    entry: ["Sea Pig", "Scotoplanes globosa", "Common",
      "A sea cucumber that walks over the deep mud on water-filled feet. Herds of them graze together and often all face into the current.", 12, 130],
    depth: 250, size: 0.6, movement: [0.04, 0.8, 0.8, 0.1], kind: soft, count: 9, ground: "crawl", stand: 0.32,
  },
  {
    entry: ["Japanese Spider Crab", "Macrocheira kaempferi", "Legendary",
      "Holes and mud beside the trench. No other crab or insect has longer legs. A big one could hold on to both sides of a car.", 370, 18000],
    depth: 100, size: 2.6, movement: [0.16, 0.9, 2, 0.4], kind: crustacean, count: 2, ground: "sideways", plain: true, stand: 0.17, girth: 0.3,
  },
];
