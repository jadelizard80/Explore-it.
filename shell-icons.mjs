// Render journal thumbnails from the same models as the dive.
import { createServer } from "vite";
import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";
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
  const images = await page.evaluate(async () => {
    const { crustacean } = await import("/crustaceans.js");
    const { LOBSTER, SHRIMP } = await import("/catalog.js");
    const { renderer, T } = await import("/ocean.js");

    const view = new T.OrthographicCamera(-0.75, 0.75, 0.42, -0.42, 0.01, 8);
    view.position.set(-0.1, 0, 2);
    renderer.setSize(480, 270);
    renderer.setClearColor(0x00131f, 1);
    const scene = new T.Scene();
    const sun = new T.DirectionalLight(0xfff4df, 2.4);
    sun.position.set(-2, 3, 3);
    scene.add(sun, new T.HemisphereLight(0xffffff, 0x8fb5fa, 1.65));
    return [LOBSTER, SHRIMP].map((i) => {
      const model = crustacean(i, 1);
      model.rotation.x = 0.47;
      scene.add(model);
      renderer.render(scene, view);
      const url = renderer.domElement.toDataURL("image/webp", 0.96);
      scene.remove(model);
      return [i, url.split(",")[1]];
    });
  });
  for (const [i, data] of images)
    await writeFile("public/" + i + ".webp", Buffer.from(data, "base64"));
} finally {
  await browser.close();
  await server.close();
}
