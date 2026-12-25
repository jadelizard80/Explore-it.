export const shellTexture = `

float hashShell(vec3 p){
 p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
float mottling(vec3 p){
 vec3 f=fract(p);p=floor(p);f=f*f*(3.-2.*f);
 vec3 e=vec3(0,1,0);
 return mix(mix(mix(hashShell(p),hashShell(p+e.yxx),f.x),mix(hashShell(p+e),hashShell(p+e.yyx),f.x),f.y),
 mix(mix(hashShell(p+e.xxy),hashShell(p+e.yxy),f.x),mix(hashShell(p+e.xyy),hashShell(p+1.),f.x),f.y),f.z);
}`;
