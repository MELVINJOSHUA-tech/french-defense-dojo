import { Chess } from "chess.js";
import { variations } from "../src/data/variations.js";
import { families } from "../src/data/families.js";

let failed = false;
if (variations.length !== 42) {
  console.error(`Expected 42 variations, found ${variations.length}`);
  failed = true;
}

families.forEach((family) => {
  const count = variations.filter((variation) => variation.family === family.id).length;
  if (count !== 6) {
    console.error(`${family.name}: expected 6 variations, found ${count}`);
    failed = true;
  }
});

for (const variation of variations) {
  const validate = (moves, label) => {
    const chess = new Chess();
    for (const san of moves) {
      try {
        if (!chess.move(san)) throw new Error(`unaccepted: ${san}`);
      } catch (error) {
        console.error(`${variation.name} — ${label}: illegal SAN "${san}" (${error.message})`);
        failed = true;
        break;
      }
    }
  };
  validate(variation.moves, "main line");
  variation.alternatives.forEach((alternative) => validate(alternative.moves, alternative.label));
}

if (failed) process.exit(1);
console.log(`Validated ${variations.length} variations across ${families.length} families.`);
