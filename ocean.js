import shapesData from "./fishShapes.json";
import { additions } from "./fishGuide.js";
import { createTerrain } from "./terrain.js";
import * as T from "three";
export { T };
export const V = T.Vector3,
  renderer = new T.WebGLRenderer({ antialias: true }),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(58, 1, 0.025, 110);
document.body.append(renderer.domElement);
scene.add(camera);
const tex = new T.TextureLoader();
function load(name) {
  let t = tex.load("/" + name + ".webp");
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
float caustic(vec2 p){
 p*=7.;
 p+=vec2(sin(p.y*1.3+time),cos(p.x-time*.87))*.48;
 float a=sin(p.x+time*.85)+sin(p.y-time*.7)+sin(p.x+p.y+time*.33);
 return pow(max(0.,1.-abs(a)*.76),4.);
}`;
const terrain = createTerrain(scene, load("outcrops"), common, water);
const sand = load("sand");
sand.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const sky = new T.ShaderMaterial({
  uniforms: {
    ...common,
    reef: uni(load("reef")),
    boat: uni(load("boat")),
    trench: uni(load("deep")),
    surface: uni(0),
    sand: uni(sand),
    basis: uni(new T.Matrix3()),
    aspect: uni(1),
  },
  depthTest: false,
  depthWrite: false,
  vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
  fragmentShader:
    water +
    `
varying vec2 v;
uniform sampler2D reef,boat,trench,sand;
uniform float surface,aspect;
uniform mat3 basis;
void main(){
 // Project distant scenery with the same orientation as the fish.
 vec2 screen=(v-.5)*vec2(aspect,1.);
 vec3 ray=normalize(basis*vec3(screen*1.108618,-1.));
 float az=atan(ray.x,-ray.z);
 float sector=mod(az+1.04719755,2.0943951)-1.04719755;
 vec2 p=.5+vec2(sector*.505,ray.y/max(.001,length(ray.xz)*cos(sector*.68))*.844);
 float edge=1.-smoothstep(.335,.49,abs(p.x-.5));
 float horizon=1.-smoothstep(.44,.51,abs(p.y-.5));
 float waves=sin(p.x*68.+time*1.5+sin(p.y*57.+time))+sin(p.y*120.-time);
 p.y+=.0018*waves*smoothstep(.79,1.,p.y);
 p=clamp(p,.002,.998);
 vec3 c=mix(texture2D(reef,p).rgb,texture2D(trench,p).rgb,deep);
 vec3 waterColor=mix(vec3(.012,.23,.5),vec3(.03,.73,.83),smoothstep(-.35,.55,ray.y));
 waterColor=mix(waterColor,vec3(.008,.09,.19),deep);
 c=mix(waterColor,c,edge*horizon);
 float beam=(p.x-.29)/(1.22-p.y);
 float r=.5+.22*sin(beam*61.+time)+.18*sin(beam*95.-time*.72)+.1*cos(beam*183.-time);
 c+=vec3(.64,.95,1.)*r*r*.2*(1.-deep)*smoothstep(.1,1.,p.y)*edge*horizon;
 // Intersect the sand plane. Only the refracted light moves.
 if(ray.y<-.001 && cameraPosition.y>-8.05 && showcase<.5 && surface<.5){
   float distanceToFloor=(-8.05-cameraPosition.y)/ray.y;
   vec2 bottom=cameraPosition.xz+ray.xz*distanceToFloor;
   vec3 grain=texture2D(sand,bottom*.22).rgb;
   float shimmer=caustic(bottom*.96)+.44*caustic(bottom*1.19);
   vec3 floorColor=grain*vec3(.63,.96,1.12)*(.9+shimmer*.46);
   floorColor=mix(floorColor,vec3(.01,.46,.64),1.-exp(-.004*distanceToFloor*distanceToFloor));
   c=mix(c,floorColor,(1.-smoothstep(5.,15.,distanceToFloor))*smoothstep(-8.05,-7.25,cameraPosition.y));
 }
 if(surface>.5){
   vec2 deck=(v-.5)*min(vec2(1.),vec2(aspect/1.777,1.777/aspect))*.97+.5;
   deck.y+=.0018*waves*smoothstep(.15,.25,deck.y)*(1.-smoothstep(.59,.68,deck.y));
   c=texture2D(boat,deck).rgb;
 }
 c=mix(c,vec3(.01,.12,.22)+vec3(.01,.25,.25)*max(0.,1.-length((v-vec2(.7,.62))*1.75)),showcase);
 vec3 glow=smoothstep(.41,.93,c.g)*vec3(.0,.52,.56)*max(0.,1.-light.b*1.35);
 c*=mix(light,vec3(1.),showcase);
 c+=glow*(1.-showcase)*(1.-surface);
 c+=scan*.08*vec3(.1,.9,1.);
 gl_FragColor=vec4(c*(1.-.56*dot(v-.5,v-.5)),1.);
 }`,
});
const bg = new T.Mesh(new T.PlaneGeometry(2, 2), sky);
bg.frustumCulled = false;
bg.renderOrder = -999;
scene.add(bg);
scene.fog = new T.FogExp2(0x0364a4, 0.068);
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
const maps = profiles.map((_, i) => {
  const m = load(i);
  m.colorSpace = T.SRGBColorSpace;
  return m;
});
const shapes = new Map();
export function fish(i) {
  const [cy, h, w, end] = profiles[i],
    long = end === 1;
  const root = new T.Group(),
    mat = new T.MeshPhysicalMaterial({
      map: maps[i],
      alphaTest: 0.32,
      transparent: true,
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
 tissue=smoothstep(.002,.025,abs(position.z));
 float f=phase;
 transformed.z+=sign( determinant(mat3(modelMatrix)) )*sin(f-uv.x*${long ? "13." : "5.4"})*(.005+pow(uv.x,2.)*.127);
 transformed.y+=sin(uv.x*${long ? "16." : "6."}-f)*(${long ? ".029" : ".008"}*uv.x)+.006*sin(f*1.5-uv.x*8.)*(1.-tissue);`,
      );
    s.fragmentShader =
      water +
      "varying float tissue;\n" +
      s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
 float glint=caustic(vViewPosition.xy*1.3+vViewPosition.z*.44);
 outgoingLight*=1.24+glint*.64; outgoingLight+=diffuseColor.rgb*(.15+.17*showcase);
 outgoingLight+=diffuseColor.rgb*(1.-tissue)*(.24+.35*max(0.,-normal.y));
 diffuseColor.a*=mix(.72,1.,tissue);
 outgoingLight+=vec3(.04,.65,.64)*scan*(.25+pow(1.-abs(normal.z),2.))+${i === 7 ? "vec3(.04,.1,.14)" : "vec3(0.)"};
 #include <opaque_fragment>`,
      );
  };
  mat.customProgramCacheKey = () =>
    i === 7 ? "oarfish" : long ? "eel" : "fish";
  const ratio =
    i >= 10
      ? shapesData[i - 10][1]
      : [0.506, 0.494, 0.51, 0.538, 0.444, 0.276, 0.56, 0.472, 0.253, 0.329][
          i
        ] * (long ? 0.48 : 1);
  for (const side of [1, -1]) {
    let geo = shapes.get(i);
    if (!geo) {
      geo = new T.PlaneGeometry(1, ratio, i === 8 ? 22 : 48, i === 8 ? 10 : 24);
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
      geo.computeVertexNormals();
      shapes.set(i, geo);
    }
    const mesh = new T.Mesh(geo, mat);
    mesh.scale.z = side;
    root.add(mesh);
  }
  root.userData = { speed, phase, mat };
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
) {
  time.value = t;
  scan.value = inspect ? 0 : ping;
  showcase.value = +inspect;
  deep.value = T.MathUtils.smoothstep(depth, 11, 29);
  const u = sky.uniforms;
  u.surface.value = +surface;
  u.aspect.value = camera.aspect;
  u.basis.value.setFromMatrix4(camera.matrixWorld);
  terrain(camera, surface || inspect);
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
  scene.fog.color
    .set(night ? 0x00162e : 0x0364a4)
    .lerp(new T.Color(0x001832), deep.value);
  scene.fog.density = inspect ? 0 : ping || angling ? 0.033 : 0.061;
  snow.visible = !surface;
}
