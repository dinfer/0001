#version 300 es
precision highp float;
in vec2 screen;
uniform sampler2D source;
out vec4 pixel;
#ifdef COMPOSITE
uniform sampler2D soft;
void main(){
  vec4 center=texture(source,screen);
  float amount=abs(center.a*2.-1.);
  vec3 color=mix(center.rgb,texture(soft,screen).rgb,amount);
  vec2 p=screen-0.5;
  color*=1.035-0.25*dot(p,p);
  pixel=vec4(color,1.);
}
#else
void main(){
  // Half-resolution disk gather. Reject samples across the focus plane.
  vec4 center=texture(source,screen);
  float coc=center.a*2.-1.;
  vec2 size=vec2(textureSize(source,0));
  vec2 radius=vec2(1.,size.x/size.y)*0.012*abs(coc);
  vec3 sum=center.rgb;
  float total=1.;
  for(int i=0;i<12;i++){
    float a=float(i)*2.39996;
    vec2 offset=vec2(cos(a),sin(a))*sqrt((float(i)+0.5)/12.);
    vec4 tap=texture(source,screen+offset*radius);
    float w=1.-smoothstep(0.04,0.32,abs(center.a-tap.a));
    sum+=tap.rgb*w;
    total+=w;
  }
  pixel=vec4(sum/total,1.);
}
#endif
