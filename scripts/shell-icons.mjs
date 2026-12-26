// Render journal thumbnails from the same models as the dive.
// Pass journal IDs to update only those images: node scripts/shell-icons.mjs 74 sixgill
import { createServer } from "vite";
import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";
const args = process.argv.slice(2);
const only = args.filter((a) => a !== "sixgill").map(Number);
const sixgill = !args.length || args.includes("sixgill");
// "sixgill" on its own must not redraw every numbered image.
if (sixgill && args.length && !only.length) only.push(-1);
const server = await createServer({
  server: { host: "127.0.0.1", port: 5181 },
});
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0]);
  const images = await page.evaluate(
    async ([only, sixgill]) => {
      const { makeJelly } = await import("/src/models/jellies.js");
      const { jellies } = await import("/src/animals/jellies.js");
      const { makeCrab } = await import("/src/models/crabModel.js");
      const { MANTIS, PISTOL, WATCHMAN, TIGER_PISTOL, YELLOW_WATCHMAN, isPistolShrimp } = await import("/src/config/balance.js");
      const { makeMantis, makePistol, makeWatchman } = await import("/src/models/burrowModels.js");
      const { makeSnail } = await import("/src/models/snailModel.js");
      const { DOLPHIN, HUMPBACK, HORSESHOE_CRAB, SAILFISH, PERIWINKLE, DOG_WHELK } = await import("/src/config/balance.js");
      const { makeSailfish } = await import("/src/models/sailfishModel.js");
      const { makeDolphin, makeHumpback } = await import("/src/models/cetaceanModels.js");
      const { SHARKSUCKER, WHALESUCKER } = await import("/src/config/balance.js");
      const { makeSucker } = await import("/src/models/suckerModel.js");
      const { WHALE_SHARK, FIRST_DEEP } = await import("/src/config/balance.js");
      const { makeDeep, makeWhaleShark, pictureTurn } = await import("/src/models/deepModels.js");
      const { deepLife } = await import("/src/data/deepLife.js");
      const { crustacean } = await import("/src/models/crustaceans.js");
      const {
        LOBSTER,
        SHRIMP,
        PRAWN,
        AMERICAN_LOBSTER,
        FIRST_BIRD,
        FROG,
        TADPOLE,
        BLOBFISH,
        FLYINGFISH,
        BLUE_CRAB,
        EMERALD_CRAB,
        CRAB,
        isCrab,
      } = await import("/src/data/catalog.js");
      const { HARD_CLAM, MANILA, MUSSEL, SCALLOP, BARNACLE } =
        await import("/src/data/bivalves.js");
      const { makeShell } = await import("/src/models/shellModel.js");
      const { makeBarnacle } = await import("/src/models/barnacleModel.js");
      const { T } = await import("/src/world/ocean.js");
      const wanted = (i) => !only.length || only.includes(i);

      const view = new T.OrthographicCamera(-0.75, 0.75, 0.42, -0.42, 0.01, 8);
      view.position.set(-0.1, 0, 2);
      // The game's own canvas is opaque, so use a separate one with a
      // transparent background.
      const cutout = new T.WebGLRenderer({ alpha: true, antialias: true });
      cutout.setSize(480, 270);
      const scene = new T.Scene();
      const sun = new T.DirectionalLight(0xfff4df, 2.4);
      sun.position.set(-2, 3, 3);
      scene.add(sun, new T.HemisphereLight(0xffffff, 0x8fb5fa, 1.65));
      const crustaceans = [LOBSTER, SHRIMP, AMERICAN_LOBSTER, PRAWN]
        .filter(wanted)
        .map((i) => {
          const model = crustacean(i, 1);
          model.rotation.set(i === PRAWN ? 1.32 : i === AMERICAN_LOBSTER ? 1.1 : i === SHRIMP ? 0.34 : 0.7,0,0.08);
          model.position.x = i === SHRIMP ? 0.08 : 0.036;
          scene.add(model);
          cutout.render(scene, view);
          const url = cutout.domElement.toDataURL("image/webp", 0.96);
          scene.remove(model);
          return [i, url.split(",")[1]];
        });

      // Bivalves are square cutouts, like the starfish.
      cutout.setSize(320, 320);
      const square = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 8);
      const shells = [HARD_CLAM, MANILA, MUSSEL, SCALLOP, BARNACLE]
        .filter(wanted)
        .map((i) => {
          const model = i === BARNACLE ? makeBarnacle() : makeShell(i);
          model.userData.setFine?.(true);
          model.rotation.set(
            i === BARNACLE ? 0.6 : i === SCALLOP ? 1.43 : 1.1,
            0,
            i === MUSSEL ? -0.6 : i === SCALLOP ? 0 : 0.12,
          );
          scene.add(model);
          const box = new T.Box3().setFromObject(model, true);
          const center = box.getCenter(new T.Vector3()),
            size = box.getSize(new T.Vector3());
          const half = Math.max(size.x, size.y) * 0.55;
          square.left = square.bottom = -half;
          square.right = square.top = half;
          square.updateProjectionMatrix();
          square.position.set(center.x, center.y, center.z + 3);
          cutout.render(scene, square);
          const url = cutout.domElement.toDataURL("image/webp", 0.96);
          scene.remove(model);
          return [i, url.split(",")[1]];
        });
      // Birds stand in profile, with their wings folded.
      const { birds } = await import("/src/animals/birds.js");
      const { makeBird } = await import("/src/models/birdModel.js");
      birds.forEach((_, n) => {
        if (!wanted(FIRST_BIRD + n)) return;
        const model = makeBird(n);
        model.rotation.set(0.2, 0.35, 0);
        scene.add(model);
        model.updateMatrixWorld();
        // The spread wings are hidden, so leave them out of the frame.
        const box = new T.Box3().setFromObject(model.children[0], true);
        const center = box.getCenter(new T.Vector3()),
          size = box.getSize(new T.Vector3());
        square.right = square.top = Math.max(size.x, size.y) * 0.54;
        square.left = square.bottom = -square.right;
        square.updateProjectionMatrix();
        square.position.set(center.x, center.y, center.z + 3);
        cutout.render(scene, square);
        const url = cutout.domElement.toDataURL("image/webp", 0.96);
        scene.remove(model);
        shells.push([FIRST_BIRD + n, url.split(",")[1]]);
      });
      const {
        makeFrog,
        makeTadpole,
        makeBlobfish,
        makeFlyingfish,
        makeHorseshoeCrab,
      } = await import("/src/models/softModels.js");
      for (const [i, make, turn, tilt] of [
        ...jellies.map(({id}) => [id, () => makeJelly(id), 0.28]),
        [MANTIS, makeMantis, 0.36],
        [PISTOL, makePistol, 0.16],
        [WATCHMAN, makeWatchman, 0.22],
        [TIGER_PISTOL, () => makePistol(true), 0.16],
        [YELLOW_WATCHMAN, () => makeWatchman(true), 0.22],
        [SAILFISH, makeSailfish, 0.14],
        [DOLPHIN, makeDolphin, 0.35],
        [HUMPBACK, makeHumpback, 0.45],
        [WHALE_SHARK, makeWhaleShark, ...pictureTurn(WHALE_SHARK)],
        ...deepLife.map((_, k) => [FIRST_DEEP + k, () => makeDeep(FIRST_DEEP + k), ...pictureTurn(FIRST_DEEP + k)]),
        [SHARKSUCKER, () => makeSucker(SHARKSUCKER), 0.3],
        [WHALESUCKER, () => makeSucker(WHALESUCKER), 0.3],
        [PERIWINKLE, () => makeSnail(PERIWINKLE), -0.4],
        [DOG_WHELK, () => makeSnail(DOG_WHELK), -0.4],
        [FROG, makeFrog, 0.55],
        [TADPOLE, makeTadpole, 0.4],
        [BLOBFISH, makeBlobfish, 0.75],
        [FLYINGFISH, makeFlyingfish, 0.5],
        ...[BLUE_CRAB, EMERALD_CRAB, CRAB].map(id => [id, () => makeCrab(id), 1.22]),
        [HORSESHOE_CRAB, makeHorseshoeCrab, 0.55],
      ]) {
        if (!wanted(i)) continue;
        const model = make(0);
        model.userData.setWings?.(1);
        if (tilt !== undefined) model.userData.phase.value = 0;
        if(isPistolShrimp(i)) model.userData.animate(0, {});
        model.rotation.set(
          tilt ?? (isCrab(i) || i === HORSESHOE_CRAB || isPistolShrimp(i) ? 0.8 : 0.25),
          turn,
          0,
        );
        scene.add(model);
        const box = new T.Box3().setFromObject(model, true);
        const center = box.getCenter(new T.Vector3()),
          size = box.getSize(new T.Vector3());
        square.right = square.top = Math.max(size.x, size.y) * (tilt === undefined ? 0.54 : 0.57);
        square.left = square.bottom = -square.right;
        square.updateProjectionMatrix();
        square.position.set(center.x, center.y, center.z + 3);
        cutout.render(scene, square);
        const url = cutout.domElement.toDataURL("image/webp", 0.96);
        scene.remove(model);
        shells.push([i, url.split(",")[1]]);
      }
      // The deep shark is the only animal without a texture for its goal card.
      if (sixgill) {
        const { sixgillModel } = await import("/src/models/sixgill.js");
        const model = sixgillModel();
        model.visible = true;
        model.rotation.y = 0.3;
        scene.add(model);
        cutout.setSize(480, 200);
        const wide = new T.OrthographicCamera(
          -0.52,
          0.52,
          0.217,
          -0.217,
          0.01,
          8,
        );
        wide.position.set(0, 0.02, 3);
        cutout.render(scene, wide);
        const url = cutout.domElement.toDataURL("image/webp", 0.96);
        shells.push(["sixgill", url.split(",")[1]]);
      }
      return [...crustaceans, ...shells].map(([i,data]) => [i === CRAB ? "crab" : i, data]);
    },
    [only, sixgill],
  );
  for (const [i, data] of images)
    await writeFile("public/" + i + ".webp", Buffer.from(data, "base64"));
} finally {
  await browser.close();
  await server.close();
}
