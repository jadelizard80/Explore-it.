import { createBoulders } from "./boulders.js";
import { sealSkin, roundHead } from "./fishSkin.js";
import { createShelters } from "./shelters.js";
import { newFish, STONEFISH, OCTOPUS } from "./hazards.js";
import { abyss } from "./abyss.js";
import { FIRST_ABYSS } from "./catalog.js";
import { addGlow } from "./glow.js";
import shapesData from "./fishShapes.json";
import { additions } from "./fishGuide.js";
import {
  MAX_DEPTH,
  SAND_Y,
  CEILING_Y,
  MOUTH,
  openingShader,
  createCaves,
} from "./caves.js";
import { createTerrain } from "./terrain.js";
import { createSeagrass } from "./seagrass.js";
import { HORIZON, createIslands, skyShader } from "./islandScene.js";
import * as T from "three";
export { T };
export const V = T.Vector3,
  renderer = new T.WebGLRenderer({ antialias: true }),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(58, 1, 0.025, 110);
document.body.append(renderer.domElement);
scene.add(camera);
const tex = new T.TextureLoader();
function load(name, onLoad) {
  let t = tex.load("/" + name + ".webp", onLoad);
  t.wrapS = t.wrapT = T.MirroredRepeatWrapping;
  return t;
}
const uni = (x) => ({ value: x }),
  time = uni(0),
  deep = uni(0),
  light = uni(new V(1, 1, 1)),
  scan = uni(0),
  showcase = uni(0);
export const common = { time, deep, light, scan, showcase };
export const water = `
uniform float time,deep,scan,showcase;
uniform vec3 light;
// Open water is light blue down to 10 m, then returns to its deeper colour.
float shallows(){return 1.-smoothstep(10.,14.,-cameraPosition.y);}
// Sunset and golden hour only hint at their colour in the water. Night stays dark.
vec3 waterLight(){return mix(light,mix(vec3(1.),light,.22),smoothstep(.4,.52,light.b));}
// Every caller multiplies by light afterwards, so divide it out here.
vec3 waterHaze(vec3 deeper){return mix(deeper,vec3(.50,.80,.95)*waterLight()/light,shallows());}
float caustic(vec2 p){
 p*=7.;
 p+=vec2(sin(p.y*1.3+time),cos(p.x-time*.87))*.48;
 float a=sin(p.x+time*.85)+sin(p.y-time*.7)+sin(p.x+p.y+time*.33);
 return pow(max(0.,1.-abs(a)*.76),4.);
}`;
const terrain = createTerrain(scene, load("outcrops"), common, water);
const seagrass = createSeagrass(scene, common, water);
export const sand = load("sand");
renderer.localClippingEnabled = true;
export const boulders = createBoulders(scene, sand, common, water);
const shelters = createShelters(scene, sand);
sand.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const openings = uni([new V(), new V(), new V()]);
const skyColors = {
  skyTop: uni(new T.Color()),
  skyLow: uni(new T.Color()),
  sunDir: uni(new V()),
};
const islands = createIslands(scene, sand, common, water, skyColors);
// Colour overhead, colour at the horizon and the sun, for each time of day.
const skies = [
  [0x5b93cc, 0xffdcae, [-0.5, 0.24, -0.83]],
  [0x2b84d8, 0xc6eafb, [-0.44, 0.78, -0.44]],
  [0x4b4f93, 0xff9d6b, [0.55, 0.11, -0.83]],
  [0x050a1c, 0x14284a, [0.42, 0.5, -0.75]],
].map(([top, low, sun]) => ({
  top: new T.Color().setHex(top, T.LinearSRGBColorSpace),
  low: new T.Color().setHex(low, T.LinearSRGBColorSpace),
  haze: low,
  sun: new V(...sun).normalize(),
}));
const updateCaves = createCaves(scene, common, water, sand, openings);
const sky = new T.ShaderMaterial({
  uniforms: {
    ...common,
    ...skyColors,
    above: uni(0),
    boat: uni(load("boat")),

    surface: uni(0),
    descent: uni(0),
    sand: uni(sand),
    openings,
    basis: uni(new T.Matrix3()),
    aspect: uni(1),
  },
  depthTest: false,
  depthWrite: false,
  vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
  fragmentShader:
    water +
    skyShader +
    `
uniform float above;
varying vec2 v;
uniform sampler2D boat,sand;
uniform float surface,aspect,descent;
uniform mat3 basis;
${openingShader}
void main(){
 // Look along the same direction as the fish are drawn.
 vec2 screen=(v-.5)*vec2(aspect,1.);
 vec3 ray=normalize(basis*vec3(screen*1.108618,-1.));
 if(above>.5){
   vec3 c=openSky(ray);
   float up=max(.0,ray.y),night=1.-smoothstep(.2,.6,light.b);
   vec2 wind=ray.xz/(up+.16)*1.6+time*.012;
   float cloud=.5*skyNoise(wind)+.27*skyNoise(wind*2.1+7.)+.15*skyNoise(wind*4.3)+.08*skyNoise(wind*9.);
   cloud=smoothstep(.5,.78,cloud)*smoothstep(.02,.2,ray.y);
   vec2 star=ray.xz/(up+.4)*90.;
   c+=night*step(.988,skyHash(floor(star)))*(1.-smoothstep(.1,.45,length(fract(star)-.5)))*smoothstep(.05,.3,ray.y);
   float toSun=max(0.,dot(ray,sunDir));
   c+=light*(.3*pow(toSun,24.)+.9*smoothstep(.9992,.9996,toSun));
   c=mix(c,mix(vec3(1.),skyLow,.35)*mix(vec3(1.),light,.8),cloud*.8);
   gl_FragColor=vec4(c,1.);
   return;
 }
 float az=atan(ray.x,-ray.z);
 float sector=mod(az+1.04719755,2.0943951)-1.04719755;
 vec2 p=.5+vec2(sector*.505,ray.y/max(.001,length(ray.xz)*cos(sector*.68))*.844);
 float edge=1.-smoothstep(.335,.49,abs(p.x-.5));
 float horizon=1.-smoothstep(.44,.51,abs(p.y-.5));
 float waves=sin(p.x*68.+time*1.5+sin(p.y*57.+time))+sin(p.y*120.-time);
 p.y+=.0018*waves*smoothstep(.79,1.,p.y);
 vec3 waterColor=mix(vec3(.012,.23,.5),vec3(.03,.73,.83),smoothstep(-.35,.55,ray.y));
 waterColor=mix(waterColor,mix(vec3(.42,.74,.93),vec3(.66,.90,.99),smoothstep(-.35,.55,ray.y)),shallows());
 float reefLight=1.-smoothstep(7.3,11.,-cameraPosition.y);
 // Only open water and sunbeams lie behind the reef.
 vec3 c=waterColor;
 float open=shallows();
 float beam=(p.x-.29)/(1.22-p.y);
 float r=.5+.22*sin(beam*61.+time)+.18*sin(beam*95.-time*.72)+.1*cos(beam*183.-time);
 c+=vec3(.64,.95,1.)*r*r*.2*reefLight*smoothstep(.1,1.,p.y)*edge*horizon;
 // Depth controls the remaining light.
 vec3 blue=mix(vec3(.004,.065,.20),vec3(.016,.22,.43),.5+.5*ray.y);
 vec3 abyss=mix(vec3(.001,.006,.022),vec3(.003,.023,.061),.5+.5*ray.y);
 c=mix(c,mix(blue,abyss,descent),deep);
 // Look down through the sand or up through the rocky underside.
 if(showcase<.5 && surface<.5 && abs(ray.y)>.001){
   bool down=ray.y<0.;
   float plane=down ? ${SAND_Y} : ${CEILING_Y.toFixed(2)};
   float d=(plane-cameraPosition.y)/ray.y;
   if(d>0. && d<15.){
     vec2 hit=cameraPosition.xz+ray.xz*d;
     float radial=openingDistance(hit);
     vec3 grain=texture2D(sand,hit*.22).rgb;
     float rock=smoothstep(${MOUTH.toFixed(2)}-.04,${MOUTH.toFixed(2)},radial);
     if(down){
       float shimmer=caustic(hit*.96)+.44*caustic(hit*1.19);
       vec3 shelf=grain*vec3(.63,.96,1.12)*(.9+shimmer*.46);
       shelf*=.54+.46*smoothstep(4.,5.6,radial);
       shelf=mix(shelf,waterHaze(vec3(.01,.46,.64)),1.-exp(-.004*d*d));
       float cover=rock*(1.-smoothstep(5.,15.,d));
       c=mix(c,shelf,cover);
       open*=1.-cover;
     } else {
       // Only shade the ceiling when looking up. The modeled rim
       // already silhouettes the exit at shallow viewing angles.
       float coverage=smoothstep(.6,.95,ray.y)*(1.-smoothstep(5.,15.,d));
       vec3 underside=grain*vec3(.02,.07,.15);
       c=mix(c,underside,rock*coverage);
     }
   }
 }
 if(surface>.5){
   vec2 deck=(v-.5)*min(vec2(1.),vec2(aspect/1.777,1.777/aspect))*.97+.5;
   deck.y+=.0018*waves*smoothstep(.15,.25,deck.y)*(1.-smoothstep(.59,.68,deck.y));
   c=texture2D(boat,deck).rgb;
   open=0.;
 }
 c=mix(c,vec3(.01,.12,.22)+vec3(.01,.25,.25)*max(0.,1.-length((v-vec2(.7,.62))*1.75)),showcase);
 vec3 glow=smoothstep(.41,.93,c.g)*vec3(.0,.52,.56)*max(0.,1.-light.b*1.35)*(1.-open);
 c*=mix(mix(light,waterLight(),open),vec3(1.),showcase);
 c+=glow*(1.-showcase)*(1.-surface);
 c+=scan*.08*vec3(.1,.9,1.);
 gl_FragColor=vec4(c*(1.-.56*dot(v-.5,v-.5)),1.);
 }`,
});
const bg = new T.Mesh(new T.PlaneGeometry(2, 2), sky);
bg.frustumCulled = false;
bg.renderOrder = -999;
scene.add(bg);
scene.fog = new T.FogExp2(0x80ccf2, 0.068);
const caveFog = new T.Color(0x02234e),
  abyssFog = new T.Color(0x00040c);
const env = load("reef");
env.colorSpace = T.SRGBColorSpace;
env.mapping = T.EquirectangularReflectionMapping;
scene.environment = env;
scene.environmentIntensity = 0.55;
const sun = new T.DirectionalLight(0xfff6dc, 2.15),
  fill = new T.HemisphereLight(0xeaffff, 0x529abd, 1.5);
sun.position.set(-4, 7, 4);
scene.add(sun, fill);
const profiles = [
  // center height, body half height, half thickness, peduncle
  [0.49, 0.259, 0.11, 0.77],
  [0.49, 0.26, 0.092, 0.85],
  [0.51, 0.411, 0.079, 0.73],
  [0.47, 0.359, 0.18, 0.79],
  [0.49, 0.37, 0.108, 0.81],
  [0.43, 0.205, 0.031, 1],
  [0.5, 0.39, 0.069, 0.75],
  [0.49, 0.123, 0.018, 1],
  [0.47, 0.32, 0.067, 0.85],
  [0.43, 0.235, 0.088, 0.83],
];
for (const [index, [center, ratio]] of shapesData.entries()) {
  const style = additions[index][6];
  const thickness =
    style === "hover" ? 0.112 : style === "glide" ? 0.066 : 0.086;
  profiles.push([
    center,
    ratio > 0.72 ? 0.32 : 0.365,
    Math.min(thickness, ratio * 0.24),
    style === "chase" ? 0.84 : 0.8,
  ]);
}
abyss.forEach((f, index) => {
  profiles[FIRST_ABYSS + index] = f.shape;
});
newFish.forEach((f, i) => {
  profiles[STONEFISH + i] = f.shape;
});
const shapes = new Map();
const mask = document.createElement("canvas");
const ctx = mask.getContext("2d", { willReadFrequently: true });
function fitSkin(geo, image, id) {
  const w = (mask.width = geo.parameters.widthSegments * 4);
  const h = (mask.height = geo.parameters.heightSegments * 4);
  ctx.drawImage(image, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h).data;
  sealSkin(geo, pixels, w, h);
  if (id !== OCTOPUS) roundHead(geo, pixels, w, h);
}
const maps = profiles.map((_, i) => {
  const m = load(i, (texture) => {
    const geo = shapes.get(i);
    if (geo) fitSkin(geo, texture.image, i);
  });
  m.colorSpace = T.SRGBColorSpace;
  return m;
});
export function fish(i) {
  const luminous = abyss[i - FIRST_ABYSS];
  const [cy, h, w, end] = profiles[i],
    long = end === 1;
  const root = new T.Group(),
    mat = new T.MeshPhysicalMaterial({
      map: maps[i],
      emissive: luminous ? 0xffffff : 0x000000,
      emissiveMap: luminous ? maps[i] : null,
      emissiveIntensity: luminous ? 0.55 : 0,
      // Cut out the texture background, but write solid depth on either face.
      alphaTest: 0.32,
      side: T.DoubleSide,
      roughness: 0.39,
      metalness:
        i === 1 || i === 7 || i === 8 || (i >= 22 && i < 34) ? 0.46 : 0.1,
      clearcoat: 0.22,
      iridescence: 0.25,
      bumpMap: maps[i],
      bumpScale: 0.002,
    });
  const speed = uni(1),
    phase = uni(Math.random() * 6);
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, common, { speed, phase });
    s.vertexShader =
      "uniform float time,speed,phase; varying float tissue;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
 vec3 transformed=position;
 tissue=max(smoothstep(.002,.025,abs(position.z)),(1.-smoothstep(.21,.36,uv.x))*(1.-smoothstep(.5,.97,abs(normal.z))));
 float f=phase;
 ${
   i === OCTOPUS
     ? `
 float arm=(1.-smoothstep(.2,.79,uv.x))*(1.-smoothstep(.45,.82,uv.y));
 transformed.z+=sign(determinant(mat3(modelMatrix)))*.052*arm*sin(f-uv.x*12.+uv.y*5.);
 transformed.y+=.019*arm*sin(f*1.5-uv.x*14.+uv.y*6.)+.004*sin(f);
 `
     : `transformed.z+=sign( determinant(mat3(modelMatrix)) )*sin(f-uv.x*${long ? "13." : "5.4"})*(.005+pow(uv.x,2.)*.127);
 transformed.y+=sin(uv.x*${long ? "16." : "6."}-f)*(${long ? ".029" : ".008"}*uv.x)+.006*sin(f*1.5-uv.x*8.)*(1.-tissue);`
 }`,
      );
    s.fragmentShader =
      water +
      "varying float tissue;\n" +
      s.fragmentShader
        .replace(
          "#include <alphatest_fragment>",
          `// Mipmaps can mix background alpha into the body at grazing angles.
         // Only the joined, flat outline needs the cutout.
         if(tissue>0. && vMapUv.x>.34)diffuseColor.a=opacity;
         #include <alphatest_fragment>
         diffuseColor.a=opacity;`,
        )
        .replace(
          "#include <opaque_fragment>",
          `
 float glint=caustic(vViewPosition.xy*1.3+vViewPosition.z*.44);
 outgoingLight*=1.24+glint*.64; outgoingLight+=diffuseColor.rgb*(.15+.17*showcase);
 outgoingLight+=diffuseColor.rgb*(1.-tissue)*(.24+.35*max(0.,-normal.y));
 outgoingLight+=vec3(.04,.65,.64)*scan*(.25+pow(1.-abs(normal.z),2.))+${i === 7 ? "vec3(.04,.1,.14)" : "vec3(0.)"};
 #include <opaque_fragment>`,
        );
  };
  mat.customProgramCacheKey = () =>
    i === OCTOPUS ? "octopus" : i === 7 ? "oarfish" : long ? "eel" : "fish";
  const ratio =
    newFish[i - STONEFISH]?.aspect ??
    (luminous
      ? luminous.aspect
      : i >= 10
        ? shapesData[i - 10][1]
        : [0.506, 0.494, 0.51, 0.538, 0.444, 0.276, 0.56, 0.472, 0.253, 0.329][
            i
          ] * (long ? 0.48 : 1));
  for (const side of [1, -1]) {
    let geo = shapes.get(i);
    if (!geo) {
      geo = new T.PlaneGeometry(1, ratio, i === 8 ? 22 : 56, i === 8 ? 14 : 36);
      const { position: p, uv } = geo.attributes;
      for (let j = 0; j < p.count; j++) {
        const x = uv.getX(j),
          y = uv.getY(j),
          u = x / end;
        const width = long
          ? Math.max(0.01, 1 - u ** 4)
          : Math.max(0, Math.sin(Math.PI * u)) ** 0.53 * (1.27 - 0.59 * u);
        const thickness =
          w *
          width *
          Math.sqrt(
            Math.max(0, 1 - ((y - cy) / (h * (0.36 + 0.64 * width))) ** 2),
          );
        p.setXYZ(j, x - 0.5, (y - cy) * ratio, thickness);
      }
      if (maps[i].image) fitSkin(geo, maps[i].image, i);
      else geo.computeVertexNormals();
      shapes.set(i, geo);
    }
    const mesh = new T.Mesh(geo, mat);
    mesh.scale.z = side;
    root.add(mesh);
  }
  if (i === STONEFISH) phase.value = 0;
  root.userData = { speed, phase, mat };
  if (luminous) addGlow(root, luminous, phase, time);
  scene.add(root);
  return root;
}
const snowGeo = new T.BufferGeometry(),
  part = [];
for (let j = 0; j < 2500; j++)
  part.push(
    Math.random() * 32 - 16,
    Math.random() * 22 - 11,
    Math.random() * 32 - 16,
  );
snowGeo.setAttribute("position", new T.Float32BufferAttribute(part, 3));
const snow = new T.Points(
  snowGeo,
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: common,
    vertexShader:
      water +
      `
varying float alpha,bubble;
void main(){
 bubble=step(.91,fract(position.x*7.));
 vec3 p=position;p.y+=time*mix(-.065,.42,bubble);p.x+=sin(time*.45+p.y)*.28;
 p=mod(p-cameraPosition+vec3(16.,11.,16.),vec3(32.,22.,32.))-vec3(16.,11.,16.);
 vec4 mv=viewMatrix*vec4(p+cameraPosition,1.);
 gl_Position=projectionMatrix*mv;gl_PointSize=clamp((18.+bubble*19.)/-mv.z,1.,12.);
 alpha=(1.-smoothstep(3.,15.,length(p)))*(.18+.28*abs(sin(position.z*4.+time)))+.04;
}`,
    fragmentShader: `varying float alpha,bubble;void main(){
 float d=length(gl_PointCoord-.5);
 gl_FragColor=vec4(.52,.96,1.,alpha*mix(1.-smoothstep(.08,.5,d),1.-smoothstep(.02,.12,abs(d-.36)),bubble));}`,
  }),
);
snow.frustumCulled = false;
scene.add(snow);
let diveShade = 0;
export function ocean(
  t,
  depth,
  day,
  yaw,
  pitch,
  surface,
  inspect,
  ping,
  angling,
  above,
) {
  const dt = Math.max(0, t - time.value);
  time.value = t;
  scan.value = inspect ? 0 : ping;
  showcase.value = +inspect;
  const waterDepth = inspect || surface ? 0 : Math.max(0, depth);
  // See islands far away from the surface, but keep the short view below it.
  const far = above ? HORIZON : 110;
  if (camera.far !== far) {
    camera.far = far;
    camera.updateProjectionMatrix();
  }
  // Daylight holds to 10 m, then takes a few seconds to fade on the way down.
  // Ease large wheel steps too, without carrying darkness back to the boat.
  const shade = T.MathUtils.smoothstep(waterDepth, 10, 18);
  if (!inspect)
    diveShade =
      waterDepth <= 10 ? 0 : T.MathUtils.damp(diveShade, shade, 3, dt);
  deep.value = inspect ? 0 : diveShade;
  const descent = T.MathUtils.clamp(
    (waterDepth + SAND_Y) / (MAX_DEPTH + SAND_Y),
    0,
    1,
  );
  const u = sky.uniforms;
  u.surface.value = +surface;
  u.descent.value = descent;
  u.aspect.value = camera.aspect;
  u.basis.value.setFromMatrix4(camera.matrixWorld);
  // The reef cannot be seen through the waves, so skip it from above.
  const hideReef = surface || inspect || above;
  updateCaves(camera.position, hideReef);
  terrain(camera, hideReef);
  seagrass(camera, hideReef);
  shelters(camera, hideReef);
  boulders.update(camera, hideReef);
  islands(camera, surface || inspect, above);
  const { top, low, haze, sun: sunDir } = skies[day];
  u.above.value = +above;
  skyColors.skyTop.value.copy(top);
  skyColors.skyLow.value.copy(low);
  skyColors.sunDir.value.copy(sunDir);
  if (above) sun.position.copy(sunDir).multiplyScalar(9);
  else sun.position.set(-4, 7, 4);
  light.value.fromArray(
    [
      [1.23, 0.89, 0.68],
      [1, 1, 1],
      [1.18, 0.63, 0.53],
      [0.09, 0.22, 0.39],
    ][day],
  );
  const night = day === 3 && !inspect;
  sun.intensity = inspect ? 2.4 : night ? 0.15 : 2.1 - deep.value;
  sun.color.setRGB(...light.value.toArray().map((a) => (inspect ? 1 : a)));
  fill.intensity = inspect ? 1.6 : night ? 0.28 : 1.55;
  scene.environmentIntensity = inspect ? 0.7 : night ? 0.1 : 0.45;
  if (deep.value) {
    sun.intensity *= (1 - 0.44 * deep.value) * (1 - 0.91 * descent);
    fill.intensity *= (1 - 0.49 * deep.value) * (1 - 0.78 * descent);
    scene.environmentIntensity *=
      (1 - 0.65 * deep.value) * (1 - 0.84 * descent);
  }
  scene.fog.color
    .set(night ? 0x00162e : 0x80ccf2)
    .lerp(caveFog, deep.value)
    .lerp(abyssFog, descent);
  scene.fog.density = inspect ? 0 : ping || angling ? 0.033 : 0.061;
  if (above) {
    scene.fog.color.setHex(haze);
    scene.fog.density = 0.0019;
  }
  snow.visible = !surface && !above;
}
