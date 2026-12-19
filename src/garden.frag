#version 300 es
precision highp float;
in vec4 plant;
in float viewDepth;
in vec3 world, albedo, shadowCoord;
uniform sampler2D shadowMap;
uniform float sunset, focus;
#ifdef CUTOUT
in vec2 brushUV;
uniform sampler2D brushes;
uniform bool coverageAA;
#endif
out vec4 pixel;

float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 v=fract((i.x+113.*i.y+vec4(0,1,113,114))*0.1031);
  v=fract(v*(v+33.33)*(v+v));
  return mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y);
}

float visibility() {
  vec2 uv = shadowCoord.xy;
  float edge = max(abs(uv.x-0.5),abs(uv.y-0.5));
  float light = 0.0;
  for (int i=-1;i<=1;i++) for (int j=-1;j<=1;j++) {
    vec2 packedDepth = texture(shadowMap, uv + vec2(i,j)*0.00125).rg;
    float depth = dot(packedDepth,vec2(1.0,1.0/255.0));
    light += smoothstep(-0.001,0.002,depth-shadowCoord.z+0.0017);
  }
  return mix(light/9.0,1.0,smoothstep(0.41,0.49,edge));
}

// Round the mortar shoulders without rounding the entire face. The
// interpolation runs half a brick per segment, including at the wrap seam.
void masonry(inout vec3 normal,inout vec3 base,inout float ao){
  bool tower=plant.w<0.44;
  vec2 radial=normalize(world.xz-(tower ? vec2(-0.62,-0.8) : vec2(0.,-0.52)));
  vec3 outward=vec3(radial.x,0.,radial.y);
  vec3 tangent=vec3(radial.y,0.,-radial.x);
  float side=sign(dot(normal,outward));
  vec2 uv=plant.xy*(127./126.);
  uv.y=tower ? world.y/0.26 : (uv.y*0.76-0.12)/0.22;
  vec2 filterWidth=min(fwidth(uv),vec2(0.45));
  uv.x+=0.5*mod(floor(uv.y),2.);
  vec2 local=fract(uv)-0.5;
  vec2 edge=0.5-abs(local);
  vec2 bevel=1.-smoothstep(vec2(0.),vec2(0.089,0.146)+filterWidth*0.45,edge);
  vec2 slope=sign(local)*bevel;
  normal=normalize(side*outward+0.49*(slope.x*tangent+slope.y*vec3(0,1,0)));
  ao*=1.-0.24*max(bevel.x,bevel.y);
  float tint=noise((world.xz-local.x*tangent.xz*(tower?0.4:0.52))*3.+floor(uv.y)*0.72);
  base*=0.96+0.08*tint;
}

void main() {
  float coverage=1.;
  vec3 base=albedo;
  vec3 normal;
  bool leaves=plant.w>0.8;
  float ao=1.;
  vec2 p=world.xz;
  float tower=length(p-vec2(-0.62,-0.8));
  float wall=abs(length(p+vec2(0.,0.52))-3.65);
  float canopy=length(p-vec2(3.03,-1.8));
  float shade=1.-smoothstep(0.25,2.2,min(canopy,length(p-vec2(-3.17,0.35))));
  float patchiness=noise(p*0.7)+0.32*noise(p*3.7)-0.66;
#ifdef CUTOUT
  vec4 brush=texture(brushes,brushUV);
  coverage=smoothstep(0.1,0.74,brush.a);
  if(coverage < (coverageAA ? 0.01 : 0.5)) discard;
  normal=normalize(plant.xyz);
  base *= 0.79+0.29*brush.r;
#elif defined(GRASS)
  normal=plant.xyz;
#else
  normal=normalize(cross(dFdx(world),dFdy(world)));
  if(plant.w>0.32 && plant.w<0.6){
    masonry(normal,base,ao);
  }else if(leaves) {
    normal=normalize(plant.xyz);
    base*=0.95;
  } else if(plant.w>0.1) {
    vec2 border=min(plant.xy,1.-plant.xy);
    ao *= mix(0.78,1.,smoothstep(0.,0.08,min(border.x,border.y)));
  }
  vec2 uv=p+world.y*vec2(0.32,0.93);
  base *= 0.92+noise(uv*7.)*0.09+noise(uv*42.)*0.07;
#endif
  if(plant.w < -0.1){
    base += patchiness * vec3(0.18,0.105,0.035);
    ao *= 1.-0.34*shade;
    ao *= 0.68+0.32*smoothstep(0.18,0.68,wall);
  }
  if(leaves) {
    // Cool undersides, warm translucent leaf tips.
    base *= mix(vec3(0.65,0.8,0.81),vec3(1.15,1.09,0.99),normal.y*0.5+0.5);
    ao *= 0.76+0.24*smoothstep(0.1,3.3,world.y);
  }
  ao *= 1.-0.43*(1.-smoothstep(1.47,2.15,tower))*(1.-smoothstep(0.,0.82,world.y));
  if(world.y<4.2 && tower<1.86){
    ao *= 1.-0.44*smoothstep(3.65,4.19,world.y);
    ao *= 1.-0.22*smoothstep(2.25,2.48,world.y)*(1.-step(2.47,world.y));
  }

  vec3 sun=normalize(vec3(-8.,12.,6.));
  float ndl=dot(normal,sun);
  float lit=visibility();
  float diffuse=max(0.,(ndl+0.13)/1.13);
  if(leaves) diffuse += 0.21*max(0.,-ndl);
  vec3 sky=mix(vec3(0.42,0.53,0.75),vec3(0.34,0.26,0.46),sunset);
  vec3 bounce=vec3(0.37,0.33,0.22)+vec3(0.04,0.09,0.01)*(1.-smoothstep(0.,2.,world.y));
  vec3 indirect=mix(bounce,sky,normal.y*0.5+0.5);
  vec3 beam=mix(vec3(0.96,0.83,0.52),vec3(1.53,0.65,0.29),sunset);
  vec3 linear=base*base*(indirect*ao + beam*lit*diffuse*sqrt(ao));
  // Soft highlight shoulder in linear light before encoding into RGBA8.
  vec3 color=sqrt(linear*1.12/(1.+0.32*linear));
  float distanceToFocus=viewDepth-focus;
  float haze=smoothstep(3.,24.,distanceToFocus);
  vec3 mist=mix(vec3(0.81,0.91,0.93),vec3(1.,0.72,0.52),sunset);
  pixel=vec4(mix(color,mist,0.02+0.96*haze),coverage);
}
