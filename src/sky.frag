#version 300 es
precision highp float;
in vec2 screen;
uniform float sunset;
out vec4 pixel;

float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 h=fract((i.x+i.y*17.+vec4(0,1,17,18))*.1173);
  h=fract(h*(h+33.33)*(h+h));
  return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
}
void main(){
  float t=smoothstep(0.72,1.,screen.y);
  vec3 day=mix(vec3(.82,.92,.94),vec3(.38,.71,.91),t);
  vec3 dusk=mix(vec3(1.,.74,.57),vec3(.54,.46,.72),t);
  vec2 p=screen*vec2(3.4,10.);
  float clouds=noise(p)+0.48*noise(p*2.6)+0.2*noise(p*6.3);
  float coverage=smoothstep(.67,1.2,clouds)*(1.-smoothstep(.73,1.,screen.y));
  pixel=vec4(mix(mix(day,dusk,sunset),vec3(1.,.97,.89),coverage*.85),1.);
}
