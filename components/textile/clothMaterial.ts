import { DoubleSide, ShaderMaterial, Texture } from 'three'

// Le même maillage projette son ombre sur le bois. Un coin soulevé donne une ombre plus douce.
export function makeShadow() {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    vertexShader: `
      varying vec2 tex;
      varying float lift;
      void main() {
        tex = uv;
        lift = position.z;
        vec2 shift = vec2(0.52, -0.78) * (lift + 0.008);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * 1.036 + shift, -0.2, 1.);
      }
    `,
    fragmentShader: `
      varying vec2 tex;
      varying float lift;
      void main() {
        vec2 edge = min(tex, 1.0 - tex) * vec2(1., 1.25);
        float coverage = smoothstep(0., .028 + lift * .55, min(edge.x, edge.y));
        gl_FragColor = vec4(.19, .085, .06, coverage * .30 / (1. + 7. * lift));
      }
    `,
  })
}

export function makeFabric(print: Texture, satin: Texture) {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: { print: { value: print }, satin: { value: satin }, progress: { value: 0 } },
    vertexShader: `
      varying vec2 tex;
      varying vec3 surface;
      void main() {
        tex = uv;
        surface = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec2 tex;
      varying vec3 surface;
      uniform sampler2D print;
      uniform sampler2D satin;
      uniform float progress;
      void main() {
        vec2 p = tex * vec2(1., 1.25);
        vec2 edge = min(tex, 1. - tex) * vec2(1., 1.25);
        float hem = min(edge.x, edge.y);
        float thread = edge.x < edge.y ? p.y : p.x;
        float fibre = fract(sin(floor(thread * 425.) * 71.8) * 1674.5);
        if (hem < .0036 * fibre) discard;

        vec3 n = normalize(surface);
        vec3 light = normalize(vec3(-.72 + progress * .45, .57, 1.0));
        float shade = dot(n, light) - light.z;
        vec3 color = texture2D(print, tex).rgb;
        float folds = texture2D(satin, tex).r;
        color *= .94 + .067 * folds;
        // La trame s'efface avant de produire un moiré sur les petits écrans.
        vec2 weave = sin(p * 880.);
        float detail = 1. - smoothstep(.002, .004, fwidth(p.x));
        color += detail * (.020 * weave.x + .017 * weave.y + .016 * weave.x * weave.y);
        float stitch = (1. - smoothstep(.0012, .0031, abs(hem - .019)))
          * smoothstep(.1, .2, fract(thread * 32.)) * (1. - smoothstep(.69, .79, fract(thread * 32.)));
        color = mix(color, vec3(.34, .15, .16), .56 * stitch);
        float glint = exp(-24. * pow(abs(tex.x + .26 * tex.y - progress * 1.7 + .25), 2.));
        float sheen = pow(max(dot(n, normalize(light + vec3(0.,0.,1.))), 0.), 14.);
        color *= clamp(1. + .57 * shade, .59, 1.15);
        color += (.025 + .095 * glint) * sheen * vec3(1.,.945,.89);
        if (!gl_FrontFacing) color = mix(color, vec3(.86,.76,.72), .68);
        gl_FragColor = vec4(color, 1.);
      }
    `,
  })
}
