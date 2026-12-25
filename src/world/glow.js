import * as T from "three";

// A camera-facing glow follows each light organ as the body bends.
export function addGlow(root, fish, phase, time) {
  const [center, , , end] = fish.shape;
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      fish.lights.flatMap(([u, v]) => [
        u - 0.5,
        (1 - v - center) * fish.aspect,
        0,
      ]),
      3,
    ),
  );
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      phase,
      time,
      tint: { value: new T.Color(fish.color) },
      opacity: { value: 1 },
    },
    vertexShader: `
      uniform float phase;
      void main(){
        float u=position.x+.5;
        vec3 p=position;
        p.z+=sin(phase-u*${end === 1 ? "13." : "5.4"})*(.005+u*u*.127);
        p.y+=sin(u*${end === 1 ? "16." : "6."}-phase)*(${end === 1 ? ".029" : ".008"}*u);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        // Bias depth toward the visible skin without shifting the halo on screen.
        float radius=${fish.shape[2].toFixed(3)}*length(modelMatrix[0].xyz);
        mv.xyz*=max(.5,1.-radius*1.1/max(.1,-mv.z));
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(${fish.lights.length === 1 ? "240." : "140."}*length(modelMatrix[0].xyz)/max(.1,-mv.z),4.,180.);
      }`,
    fragmentShader: `
      uniform float time,phase,opacity;
      uniform vec3 tint;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float pulse=.77+.23*sin(time*1.6+phase*.17);
        float halo=pow(max(0.,1.-r),3.);
        gl_FragColor=vec4(tint+vec3(.7)*exp(-220.*r*r),halo*pulse*opacity);
      }`,
  });
  const lights = new T.Points(geometry, material);
  lights.renderOrder = 1;
  lights.onBeforeRender = () => {
    material.uniforms.opacity.value = root.userData.mat.opacity;
  };
  root.add(lights);
}
