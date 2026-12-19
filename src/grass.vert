#version 300 es
in vec2 position;
in vec4 rootHeight, widthLean, pigment;
uniform mat4 projectionMatrix, modelViewMatrix, lightMatrix;
uniform float time;
out vec4 plant;
out float viewDepth;
out vec3 world, albedo, shadowCoord;
void main(){
  float tip=position.y;
  vec3 root=rootHeight.xyz;
  float gust=sin(time*1.8+dot(root.xz,vec2(1.4,0.85)))+0.34*sin(time*3.3-root.z*3.);
  vec2 bend=widthLean.zw+vec2(0.045+0.046*gust,0.014*gust);
  world=root;
  world.xz+=widthLean.xy*position.x+bend*tip;
  world.y+=rootHeight.w*tip;
  plant=vec4(normalize(vec3(bend.x*1.6,1.,bend.y*1.6)),-1.);
  albedo=pigment.rgb*mix(vec3(0.53,0.67,0.49),vec3(1.26,1.21,1.03),tip)*(0.95+0.1*pigment.a);
  shadowCoord=(lightMatrix*vec4(world,1.)).xyz*0.5+0.5;
  vec4 eye=modelViewMatrix*vec4(world,1.);
  viewDepth=-eye.z;
  gl_Position=projectionMatrix*eye;
}
