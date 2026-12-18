precision highp float;
uniform vec2 resolution;
uniform float time;

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * resolution) / min(resolution.x, resolution.y);
  float r = length(p);
  vec3 cyan = vec3(0.32, 0.93, 1.0);
  vec3 color = vec3(0.022, 0.038, 0.092) + vec3(0.03, 0.13, 0.23) * exp(-4.0*r);

  vec2 grid = p * 21.0;
  float seed = fract(sin(dot(floor(grid), vec2(12.9898, 78.233))) * 43758.5453);
  float star = length(fract(grid) - vec2(seed, fract(seed*76.0)));
  color += (1.0-smoothstep(0.0, 0.038, star)) * seed * (0.6+0.3*sin(time+seed*90.0));

  // Tilt the planet and its rings together.
  vec2 q = mat2(0.94, -0.342, 0.342, 0.94) * p;
  vec2 xy = q / 0.205;
  float z = sqrt(max(0.0, 1.0-dot(xy,xy)));
  float light = max(0.0, dot(vec3(xy,z), normalize(vec3(-0.7,0.8,0.4))));
  float bands = sin(38.0*xy.y + 2.0*sin(xy.x*3.0+time*0.4) - 7.0*z);
  vec3 planet = mix(vec3(0.09,0.08,0.29), cyan, light*(0.92+0.08*bands));
  planet += cyan * pow(1.0-z, 3.0) * 0.55;
  color += cyan * 0.18 * exp(-42.0*abs(r-0.205));
  color = mix(planet, color, smoothstep(0.204,0.206,r));

  if (q.y < 0.0 || r > 0.205) {
    float orbit = length(q * vec2(1.0, 4.0));
    color += cyan * (0.8*exp(-180.0*abs(orbit-0.37)) + 0.4*exp(-95.0*abs(orbit-0.33)));
  }
  gl_FragColor = vec4(color, 1.0);
}
