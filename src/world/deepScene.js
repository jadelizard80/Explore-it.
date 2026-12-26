import * as T from "three";
import {
  FLOOR_Y,
  MUD_Y,
  floorHeight,
  followTrench,
  lipAt,
  plainHeight,
  trenchMiddle,
  wallAt,
} from "./deepTrench.js";

// The mud plain, the walls and the floor of the deep trenches. No daylight gets
// here, so only the submarine's lamp lights them, and only nearby.
export const LAMP = 23; // Nothing is lit beyond this many metres.
const ALONG = 0.8, // Metres between two columns, and between two rows.
  UP = 0.75,
  AWAY = 1.2,
  ACROSS = 24;
const columns = 2 * Math.ceil(LAMP / ALONG) + 1;
const { floor, max, min, round } = Math;

// A sheet of rows and columns whose corners are moved around with the diver.
function sheet(rows, material) {
  const geometry = new T.BufferGeometry();
  const position = new T.BufferAttribute(new Float32Array(rows * columns * 3), 3);
  position.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("position", position);
  const index = [];
  for (let i = 1; i < rows; i++)
    for (let j = 1; j < columns; j++) {
      const k = i * columns + j;
      index.push(k - columns - 1, k - 1, k, k - columns - 1, k, k - columns);
    }
  geometry.setIndex(index);
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -900;
  return {
    mesh,
    // Corners keep their places in the world, so the ground never shimmers.
    fill(x, point) {
      const first = (round(x / ALONG) - (columns - 1) / 2) * ALONG;
      let n = 0;
      for (let i = 0; i < rows; i++)
        for (let j = 0; j < columns; j++) {
          point(i, first + j * ALONG, position.array, n);
          n += 3;
        }
      position.needsUpdate = true;
    },
  };
}

export function createDeep(scene, common, water, sand) {
  const make = (mud) =>
    new T.ShaderMaterial({
      uniforms: { ...common, sand: { value: sand } },
      side: T.DoubleSide,
      transparent: true,
      forceSinglePass: true,
      vertexShader: `
        varying vec3 world;
        void main(){
          world=position;
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        }`,
      fragmentShader:
        water +
        `
        uniform sampler2D sand;
        varying vec3 world;
        float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}
        float noise(vec2 p){
          vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
        }
        ${
          mud
            ? `
        // Mounds with a hole on top, dug by worms, on soft lumpy mud.
        float height(vec2 p){
          float h=.16*noise(p*.55)+.07*noise(p*1.9)+.018*noise(p*7.);
          vec2 cell=floor(p/2.3);
          vec2 at=(cell+.25+.5*vec2(hash(cell),hash(cell+7.)))*2.3;
          float r=length(p-at)/(.22+.3*hash(cell+3.));
          if(hash(cell+11.)>.45) h+=.13*exp(-r*r*2.2)-.15*exp(-r*r*34.);
          return h;
        }`
            : ""
        }
        void main(){
          vec3 toLamp=cameraPosition-world;
          float d=length(toLamp);
          if(d>${LAMP}.) discard;
          toLamp/=d;
          vec3 n=normalize(cross(dFdx(world),dFdy(world)));
          if(dot(n,toLamp)<0.) n=-n;
          vec3 color;
          ${
            mud
              ? `
          vec2 p=world.xz;
          float e=.03,h=height(p);
          vec3 lumps=normalize(vec3(h-height(p+vec2(e,0)),e,h-height(p+vec2(0,e))));
          // The edge of the plain curves down into the trench.
          n=normalize(lumps+(n-vec3(0,1,0))*.6);
          float silt=noise(p*3.1)*.5+noise(p*11.)*.3+noise(p*37.)*.2;
          color=mix(vec3(.105,.078,.055),vec3(.25,.20,.145),silt);
          color*=.72+1.6*clamp(h,0.,.4);`
              : `
          vec2 uv=world.xz*.2+world.y*vec2(.13,.31);
          vec3 grain=texture2D(sand,uv).rgb;
          float band=noise(vec2(world.y*1.1+noise(world.xz*.3)*2.,3.));
          float rough=noise(uv*9.)*.6+noise(uv*31.)*.4;
          color=mix(vec3(.07,.085,.11),vec3(.27,.27,.28),grain.r*.45+.25*band+.3*rough);
          // Layers of stone, with thin broken cracks between them.
          float layer=world.y*1.7+1.6*noise(world.xz*.35)+.5*noise(uv*6.);
          color*=.8+.3*noise(vec2(floor(layer)*7.3,dot(world.xz,vec2(.21,.13))));
          color*=1.-.45*(1.-smoothstep(.0,.09,abs(fract(layer)-.5)))*smoothstep(.35,.7,noise(world.xz*.8+floor(layer)*3.));
          // Pale mud settles on every ledge.
          float silt=noise(world.xz*3.1)*.5+noise(world.xz*11.)*.5;
          color=mix(color,mix(vec3(.12,.09,.065),vec3(.27,.215,.155),silt),smoothstep(.35,.8,n.y)*.9);`
          }
          float reach=1./(1.+d*d*.007);
          float facing=.28+.72*max(0.,dot(n,toLamp));
          color*=vec3(1.,1.,.96)*facing*reach*3.6;
          color+=scan*.05*vec3(.1,.9,1.);
          gl_FragColor=vec4(color,1.-smoothstep(${LAMP - 11}.,${LAMP}.,d));
        }`,
    });
  const mud = make(true),
    rock = make(false);
  const group = new T.Group();
  const wallRows = 2 * Math.ceil(LAMP / UP) + 1,
    mudRows = 2 * Math.ceil(LAMP / AWAY) + 1;
  const walls = [-1, 1].map(() => sheet(wallRows, rock)),
    plains = [-1, 1].map(() => sheet(mudRows, mud)),
    bottom = sheet(ACROSS + 1, mud);
  for (const { mesh } of [...walls, ...plains, bottom]) group.add(mesh);
  scene.add(group);

  let last = "";
  const update = ({ position: { x, y, z } }, hide) => {
    group.visible = !hide && y < MUD_Y + LAMP;
    if (!group.visible) return;
    const middle = trenchMiddle(x, z);
    const place = [x / ALONG, y / UP, z / AWAY, middle / 60].map(round).join();
    if (place === last) return;
    last = place;
    const nearPlain = y > MUD_Y - LAMP,
      nearFloor = y < FLOOR_Y + LAMP;
    const lowest = (round(y / UP) - (wallRows - 1) / 2) * UP;
    [-1, 1].forEach((side, s) => {
      walls[s].fill(x, (i, a, out, n) => {
        const h = min(MUD_Y, max(FLOOR_Y, lowest + i * UP));
        out[n] = a;
        out[n + 1] = h;
        out[n + 2] = followTrench(x, z, a) + side * wallAt(a, h, side);
      });
      plains[s].mesh.visible = nearPlain;
      if (!nearPlain) return;
      const from = max(0, floor((side * (z - middle) - lipAt(x, side)) / AWAY) - (mudRows - 1) / 2);
      plains[s].fill(x, (i, a, out, n) => {
        const c = followTrench(x, z, a) + side * (lipAt(a, side) + (from + i) * AWAY);
        out[n] = a;
        out[n + 1] = from + i ? plainHeight(a, c) : MUD_Y;
        out[n + 2] = c;
      });
    });
    bottom.mesh.visible = nearFloor;
    if (nearFloor)
      bottom.fill(x, (i, a, out, n) => {
        const c = followTrench(x, z, a),
          north = c - wallAt(a, FLOOR_Y, -1),
          south = c + wallAt(a, FLOOR_Y, 1);
        out[n] = a;
        out[n + 2] = north + ((south - north) * i) / ACROSS;
        out[n + 1] = i % ACROSS ? floorHeight(a, out[n + 2]) : FLOOR_Y;
      });
  };
  return { update, group };
}
