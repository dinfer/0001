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
  // Tangent frame anchored to the crown, never to the camera.
  vec3 n=normalize(normalHeight.xyz);
  vec3 axis=abs(n.y)>0.98 ? vec3(0,0,1) : vec3(0,1,0);
  vec3 right=normalize(cross(axis,n));
  vec3 up=cross(n,right);
  vec2 corner=(position-0.5)*vec2(centerWidth.w,normalHeight.w);
  world=centerWidth.xyz + right*corner.x + up*corner.y;
  // Continuous wind field moves adjacent leaves together.
  world.x+=0.009*position.y*sin(time*1.65+world.y*1.7+world.z);
  plant=vec4(n,1.);
  brushUV=(mix(vec2(0.015),vec2(0.985),position)+vec2(pigment.w,0.))/vec2(4.,1.);
  albedo=pigment.rgb;
  shadowCoord=(lightMatrix*vec4(world,1.)).xyz*0.5+0.5;
  vec4 eye=modelViewMatrix*vec4(world,1.);
  viewDepth=-eye.z;
  gl_Position=projectionMatrix*eye;
}
