#version 300 es
precision highp float;
in vec4 plant;
in float viewDepth;
in vec3 world, albedo, shadowCoord;
uniform sampler2D shadowMap;
uniform float sunset;
out vec4 pixel;

float visibility() {
  vec2 uv = shadowCoord.xy;
  float edge = max(abs(uv.x-0.5),abs(uv.y-0.5));
  float light = 0.0;
  for (int i=-1;i<=1;i++) for (int j=-1;j<=1;j++) {
    vec2 packedDepth = texture(shadowMap, uv + vec2(i,j)/1024.0).rg;
    float depth = dot(packedDepth,vec2(1.0,1.0/255.0));
    light += smoothstep(-0.001,0.002,depth-shadowCoord.z+0.0016);
  }
  return mix(light/9.0,1.0,smoothstep(0.41,0.49,edge));
}
void main() {
  vec3 normal = normalize(cross(dFdx(world),dFdy(world)));
  if (plant.w > 0.5) {
    normal = normalize(plant.xyz);
  } else if (plant.w < -0.5) {
    // Split a single tapered tuft into blades, blending into a solid base.
    float strand = (plant.x + plant.y * 0.16) * 5.0;
    float gap = abs(fract(strand) - 0.5);
    if (gap > 0.58 - 0.41 * plant.y) discard;
    normal = normalize(vec3(plant.x * 0.25, 1.0, 0.12));
  }
  vec3 sun = normalize(vec3(-8.0,12.0,6.0));
  float diffuse = clamp(0.32+0.72*dot(normal,sun),0.0,1.0);
  vec3 ambient = mix(vec3(0.69,0.72,0.83),vec3(0.61,0.52,0.69),sunset);
  vec3 beam = mix(vec3(0.51,0.44,0.29),vec3(0.78,0.45,0.19),sunset);
  vec3 color = albedo * (ambient*(0.92+0.08*normal.y) + beam*diffuse*visibility());
  // Ground contact around the tower and a little pigment grain.
  float contact = smoothstep(1.45,2.18,length(world.xz-vec2(-0.62,-0.8)));
  color *= 1.0-0.23*(1.0-contact)*(1.0-smoothstep(0.0,0.65,world.y));

  vec3 mist = mix(vec3(1.0,0.946,0.79),vec3(1.0,0.76,0.57),sunset);
  float distanceFog = smoothstep(4.5,20.0,viewDepth);
  pixel = vec4(mix(color,mist,0.045+0.88*distanceFog),1.0);
}
