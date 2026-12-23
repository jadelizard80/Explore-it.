import * as T from "three";

// Fixed grid in world space. Recycle the outer rows only beyond the fog.
const spacing = 6,
  radius = 4;
function hash(x, z, seed) {
  const n = Math.sin(x * 153.48 + z * 71.17 + seed * 93.6) * 43758.5453;
  return n - Math.floor(n);
}
export function patchAt(x, z) {
  const width = 1.6 + hash(x, z, 1) * 1.76;
  return {
    x: spacing * (x + 0.4 + 0.2 * hash(x, z, 2)),
    z: spacing * (z + 0.32 + 0.36 * hash(x, z, 3)),
    width,
    angle: (hash(x, z, 4) - 0.5) * 0.76,
    atlas: Math.floor(hash(x, z, 5) * 4),
  };
}
export function createTerrain(scene, atlas, common, water) {
  const group = new T.Group();
  scene.add(group);
  const patches = [];
  const mat = new T.ShaderMaterial({
    uniforms: { ...common, atlas: { value: atlas } },
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 lookup;varying vec3 world;
  void main(){
    lookup=uv;
    world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`,
    fragmentShader:
      water +
      `
  uniform sampler2D atlas; varying vec2 lookup;varying vec3 world;
  void main(){
    vec4 texel=texture2D(atlas,lookup);
    if(texel.a<.22) discard;
    float d=distance(world,cameraPosition);
    float visibility=(1.-smoothstep(11.,20.,d))*smoothstep(1.2,3.5,d)*smoothstep(-8.06,-7.94,world.y);
    float haze=1.-exp(-.004*d*d);
    vec3 color=texel.rgb*(.89+.38*caustic(world.xz+world.y*.42));
    color=mix(color,vec3(.015,.39,.61),haze)*light;
    gl_FragColor=vec4(color,visibility*texel.a*smoothstep(-8.,-7.2,cameraPosition.y));
  }`,
  });
  const geometries = Array.from({ length: 4 }, (_, i) => {
    const g = new T.PlaneGeometry(1, 0.665, 38, 22);
    const { position, uv } = g.attributes;
    for (let j = 0; j < position.count; j++) {
      const u = uv.getX(j),
        v = uv.getY(j);
      position.setZ(
        j,
        0.13 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) + 0.06 * (1 - v),
      );
      uv.setXY(j, ((i % 2) + u) * 0.5, (1 - Math.floor(i / 2) + v) * 0.5);
    }
    return g;
  });
  for (let j = 0; j < (radius * 2 + 1) ** 2; j++) {
    const patch = new T.Mesh(geometries[0], mat);
    patch.renderOrder = -4;
    const flank = new T.Mesh(geometries[1], mat);
    flank.rotation.y = Math.PI * 0.5;
    flank.position.set(0.07, -0.072, -0.065);
    flank.scale.setScalar(0.72);
    flank.renderOrder = -4;
    patch.add(flank);
    group.add(patch);
    patches.push(patch);
  }
  let prevX, prevZ;
  return (camera, hide) => {
    group.visible = !hide && camera.position.y > -8;
    if (!group.visible) return;
    const cx = Math.floor(camera.position.x / spacing),
      cz = Math.floor(camera.position.z / spacing);
    if (prevX === cx && prevZ === cz) return;
    prevX = cx;
    prevZ = cz;
    let j = 0;
    for (let x = cx - radius; x <= cx + radius; x++)
      for (let z = cz - radius; z <= cz + radius; z++) {
        const p = patchAt(x, z),
          mesh = patches[j++];
        mesh.geometry = geometries[p.atlas];
        mesh.children[0].geometry = geometries[(p.atlas + 1) % 4];
        mesh.scale.setScalar(p.width);
        mesh.rotation.y = p.angle;
        mesh.position.set(p.x, -8.04 + p.width * 0.242, p.z);
      }
  };
}
