#version 300 es
in vec2 position;
in vec4 centerWidth, normalHeight, pigment;
uniform mat4 projectionMatrix, modelViewMatrix, lightMatrix;
uniform float time;
out vec4 plant;
out vec2 brushUV;
out float viewDepth;
out vec3 world, albedo, shadowCoord;
void main(){
  vec3 anchor = centerWidth.xyz;
  bool leaf = pigment.w >= 4.;
  float tip = position.y;
  vec2 corner = (position - vec2(0.5,leaf ? 0.5 : 0.0))*vec2(centerWidth.w,normalHeight.w);
  float wind = sin(time*1.9 + dot(anchor.xz,vec2(1.7,0.7))) + 0.4*sin(3.1*time+anchor.z*4.);
  vec3 right = vec3(modelViewMatrix[0].x,modelViewMatrix[1].x,modelViewMatrix[2].x);
  vec3 up = vec3(modelViewMatrix[0].y,modelViewMatrix[1].y,modelViewMatrix[2].y);
  world = anchor + right * corner.x + (leaf ? up : mix(vec3(0,1,0),up,0.35))*corner.y;
  world.x += (leaf ? 0.014 : 0.065*tip*tip) * wind;
  plant = vec4(normalHeight.xyz,leaf ? 1. : -1.);
  brushUV = (mix(vec2(0.015),vec2(0.985),position)+vec2(mod(pigment.w,4.),floor(pigment.w/4.)))/vec2(4.,2.);
  albedo = pigment.rgb;
  if (!leaf) albedo *= mix(vec3(0.52,0.65,0.5),vec3(1.33,1.2,1.04),tip);
  shadowCoord = (lightMatrix*vec4(world,1.)).xyz*0.5+0.5;
  vec4 eye = modelViewMatrix*vec4(world,1.);
  viewDepth = -eye.z;
  gl_Position = projectionMatrix*eye;
}
