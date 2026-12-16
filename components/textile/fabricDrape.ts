// La position dépend du temps écoulé, même si le téléphone saute une image.
export const fabricDrape = `
vec3 drape(vec3 point, vec2 coord) {
  float x = coord.x, y = coord.y;
  float t = fall;
  float gravity = t*t*(2. - t*t);
  float gather = smoothstep(0., .83, t);
  float sway = sin(3.141593*t);
  float bias = pin.x - .5;
  // Le bord le plus proche du doigt se libère en dernier.
  float slack = .12 + .49*abs(x-pin.x) + .11*cos(5.4*x + .85);
  float descent = gravity + sway*slack*(.47 - .31*y);
  float grain = 14.*x + 2.6*y + 1.4*sin(5.*y + 3.*t + x);
  float ripple = sin(grain) + .28*sin(2.2*grain + y);
  float bend = .046*ripple + .023*cos(9.*x - 3.*t + 4.*y);
  float v = point.y/ratio + descent + gather*bend*(1.-y);

  // Une fois au sol, la longueur qui arrive s'enroule en plis successifs
  // devant les premiers. La profondeur masque les portions repliées.
  float hem = 1. - .255*gravity - gather*(.055 + bend + .022*sin(7.*x + 2.*y));
  // Le poids des derniers plis maintient le bas du coupon posé.
  hem += .044*smoothstep(.62, 1., t);
  float excess = max(0., v - hem);
  float phase = excess * (22. + 2.3*sin(6.*x + .4));
  float pleats = smoothstep(0., .13, excess);
  float folded = hem + .115*excess + .043*sin(phase);
  float height = mix(v, folded, smoothstep(0., .045, excess));
  float depth = .14*excess + .054*(1.-cos(phase));

  float taper = gather*(.24 - .12*y + .05*sin(6.*y + t));
  float u = mix(point.x, .5 + .42*bias, taper);
  u += sway*(.048*sin(5.*y + 1.2*t) - .042*bias);
  u += gather*(.016*ripple + .022*pleats*sin(phase + 2.*x));
  float curl = (.056 - .024*pleats)*cos(grain) + .017*sin(2.*grain + t);
  return vec3(u, height*ratio, point.z + depth + gather*curl);
}
`
