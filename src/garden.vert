#version 300 es
in vec3 position;
in vec4 tint, foliage;
uniform mat4 projectionMatrix, modelViewMatrix, lightMatrix;
uniform float time;
out vec4 plant;
out float viewDepth;
out vec3 world, albedo, shadowCoord;
void main() {
  world = position;
  plant = foliage;
  world.x += tint.a * sin(time * 2.6 + position.x * 2.8 + position.z) * 0.12;
  world.z += tint.a * sin(time * 3.8 - position.x * 4.0) * 0.18;
  albedo = tint.rgb;
  vec4 eye = modelViewMatrix * vec4(world,1.);
  viewDepth = -eye.z;
  shadowCoord = (lightMatrix * vec4(position,1.)).xyz * 0.5 + 0.5;
  gl_Position = projectionMatrix * eye;
}
