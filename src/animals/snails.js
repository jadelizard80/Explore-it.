import { PERIWINKLE, DOG_WHELK } from "../config/balance.js";
import { SAND_Y } from "../world/caves.js";

export const snails = [
  {
    entry: [
      "Common Periwinkle",
      "Littorina littorea",
      "Common",
      "Look for a dark, banded snail on the reef floor. Periwinkles scrape algae off rocks with a ribbon of tiny teeth.",
      3,
      6,
    ],
    spawn: [-4, SAND_Y + 0.04, -5, 0.4],
    movement: [0.032, 0.5, 0.45, 1],
  },
  {
    entry: [
      "Dog Whelk",
      "Nucella lapillus",
      "Common",
      "This pale sea snail has a pointed spiral shell. Wild dog whelks drill into mussels and barnacles to feed.",
      5,
      12,
    ],
    spawn: [4, SAND_Y + 0.04, -4, 0.44],
    movement: [0.023, 0.5, 0.42, 1],
  },
];
export function isSnail(id) {
  return id === PERIWINKLE || id === DOG_WHELK;
}
