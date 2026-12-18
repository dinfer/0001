#version 300 es
in vec3 position;
in vec4 tint;
uniform mat4 projectionMatrix, modelViewMatrix, lightMatrix;
uniform float time;
out vec3 world, albedo, shadowCoord;
void main() {
  world = position;
  float wave = sin(time * 2.6 + position.x * 2.8 + position.z);
  world.x += tint.a * wave * 0.12;
  world.z += tint.a * sin(time * 3.8 - position.x * 4.0) * 0.18;
  albedo = tint.rgb;
  shadowCoord = (lightMatrix * vec4(position, 1.0)).xyz * 0.5 + 0.5;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(world, 1.0);
}
