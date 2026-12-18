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
  vec2 right = normalize(vec2(modelViewMatrix[0].x,modelViewMatrix[2].x));
  viewDepth = dot(position.xz,vec2(right.y,-right.x));
  if (foliage.w < -0.5) world.xz += right * (foliage.x*0.155+foliage.y*0.035);
  float wave = sin(time * 2.6 + position.x * 2.8 + position.z);
  world.x += tint.a * wave * 0.12;
  world.z += tint.a * sin(time * 3.8 - position.x * 4.0) * 0.18;
  albedo = tint.rgb;
  if (foliage.w < -0.5) albedo *= mix(vec3(0.62,0.74,0.55),vec3(1.28,1.17,0.94),foliage.y);
  shadowCoord = (lightMatrix * vec4(position, 1.0)).xyz * 0.5 + 0.5;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(world, 1.0);
}
