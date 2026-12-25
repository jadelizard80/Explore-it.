// Render the shop's product pictures from the models that the player holds.
import { createServer } from "vite";
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
const server = await createServer({ server: { host: "127.0.0.1", port: 5182 } });
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0]);
  const images = await page.evaluate(async () => {
    const { T } = await import("/src/world/ocean.js");
    const { launcher } = await import("/src/equipment/gear.js");
    const { models } = await import("/src/equipment/guns.js");
    const canvas = new T.WebGLRenderer({ alpha: true, antialias: true });
    canvas.setSize(480, 360);
    const scene = new T.Scene();
    const sun = new T.DirectionalLight(0xfff1d8, 3.4);
    sun.position.set(-2, 4, 3);
    const rim = new T.DirectionalLight(0x7fe9ff, 2);
    rim.position.set(3, 1, -2);
    scene.add(sun, rim, new T.HemisphereLight(0xffffff, 0x7f9ab8, 2.2));
    const view = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
    function shoot(model, margin = 1.08) {
      scene.add(model);
      model.updateMatrixWorld(true);
      const box = new T.Box3();
      // Leave out the muzzle flash and anything else that is switched off.
      model.traverseVisible((o) => {
        if (o.geometry) box.expandByObject(o, true);
      });
      const center = box.getCenter(new T.Vector3()),
        size = box.getSize(new T.Vector3());
      const half = (Math.max(size.x, (size.y * 4) / 3) / 2) * margin;
      Object.assign(view, { left: -half, right: half, top: half * 0.75, bottom: -half * 0.75 });
      view.updateProjectionMatrix();
      view.position.set(center.x, center.y, center.z + 8);
      canvas.render(scene, view);
      scene.remove(model);
      return canvas.domElement.toDataURL("image/webp", 0.92).split(",")[1];
    }
    const finish = (color, metalness, roughness) =>
      new T.MeshStandardMaterial({ color, metalness, roughness });
    // A copy in profile, so the game's own model stays in the player's hands.
    function held(model) {
      const copy = model.clone();
      copy.visible = true;
      copy.position.set(0, 0, 0);
      copy.scale.setScalar(1);
      copy.rotation.set(0, 0, 0);
      const group = new T.Group();
      group.add(copy);
      group.rotation.set(0.24, 1.12, 0.1, "XYZ");
      return group;
    }
    // Better nets open wider and have a finer mesh.
    function net(radius, rings, spokes, color) {
      const group = held(launcher);
      const open = new T.Group();
      const cord = finish(0xf2ead2, 0, 0.8);
      const at = (u, a) =>
        new T.Vector3(
          radius * u * Math.cos(a),
          radius * u * Math.sin(a),
          -0.72 - 0.5 * radius - 0.75 * radius * Math.sqrt(1 - 0.92 * u * u) + 0.6 * radius,
        );
      const line = (points, closed, r, mat) =>
        open.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points, closed), 48, r, 6, closed), mat));
      for (let i = 1; i <= rings; i++)
        line(
          Array.from({ length: 24 }, (_, k) => at(i / rings, (k * Math.PI) / 12)),
          true,
          i === rings ? 0.016 : 0.006,
          i === rings ? finish(color, 0.5, 0.35) : cord,
        );
      for (let k = 0; k < spokes; k++)
        line(
          Array.from({ length: 9 }, (_, i) => at(i / 8, (2 * Math.PI * k) / spokes)),
          false,
          0.006,
          cord,
        );
      for (let k = 0; k < 8; k++) {
        const weight = new T.Mesh(new T.SphereGeometry(0.032, 16, 12), finish(color, 0.6, 0.3));
        weight.position.copy(at(1, (k * Math.PI) / 4));
        open.add(weight);
      }
      group.add(open);
      return group;
    }
    const brass = finish(0xe0a63a, 0.55, 0.3),
      copper = finish(0xb8602e, 0.5, 0.35),
      steel = finish(0xbacdda, 0.6, 0.25);
    function bullet(r, length, tip) {
      const shape = [
        [0, 0], [r * 1.12, 0], [r * 1.12, r * 0.25], [r * 0.9, r * 0.35],
        [r, r * 0.6], [r, length], [r * 0.86, length + r * 0.3],
      ].map(([x, y]) => new T.Vector2(x, y));
      const nose = Array.from({ length: 13 }, (_, i) => {
        const u = i / 12;
        return new T.Vector2(r * 0.84 * Math.sqrt(1 - u * u), length + r * 0.3 + tip * u);
      });
      const group = new T.Group();
      group.add(
        new T.Mesh(new T.LatheGeometry(shape, 40), brass),
        new T.Mesh(new T.LatheGeometry(nose, 40), copper),
      );
      return group;
    }
    const pistolRound = bullet(0.2, 0.42, 0.3);
    pistolRound.rotation.set(0.35, 0, -0.5);
    const rifleRound = bullet(0.15, 0.85, 0.5);
    rifleRound.rotation.set(0.35, 0, -0.5);
    // A curved belt for the machine gun.
    const belt = new T.Group();
    for (let i = 0; i < 9; i++) {
      const round = bullet(0.1, 0.62, 0.3);
      const a = (i - 4) * 0.13;
      round.position.set(1.9 * Math.sin(a), 1.9 * Math.cos(a), 0.03 * i);
      round.rotation.z = -a;
      belt.add(round);
      for (const y of [0.16, 0.42]) {
        const link = new T.Mesh(new T.CylinderGeometry(0.115, 0.115, 0.07, 24), steel);
        link.position.y = y;
        round.add(link);
      }
    }
    const beltGroup = new T.Group();
    beltGroup.add(belt);
    beltGroup.rotation.x = 0.3;
    return {
      "net-0": shoot(net(0.34, 4, 12, 0xff7518)),
      "net-1": shoot(net(0.46, 6, 16, 0x35d8c0)),
      "net-2": shoot(net(0.6, 8, 24, 0xffc83d)),
      "gun-pistol": shoot(held(models.pistol), 1.5),
      "gun-rifle": shoot(held(models.rifle)),
      "gun-machineGun": shoot(held(models.machineGun)),
      "ammo-pistol": shoot(pistolRound, 1.5),
      "ammo-rifle": shoot(rifleRound, 1.2),
      "ammo-machineGun": shoot(beltGroup, 1.12),
    };
  });
  await mkdir("public/shop", { recursive: true });
  for (const [name, data] of Object.entries(images))
    await writeFile(`public/shop/${name}.webp`, Buffer.from(data, "base64"));
} finally {
  await browser.close();
  await server.close();
}
