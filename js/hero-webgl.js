/* Adras silk: a hanging ikat cloth drawn in one fragment shader.
   Warp threads carry the dye, so every motif edge is feathered along the thread. */

const VERTEX = 'attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.,1.);}';

const FRAGMENT = `
precision highp float;
uniform vec2 uRes, uPull, uGrab, uDrop;
uniform float uTime, uThreads, uWipe, uFrom, uTo, uRipple;

const vec3 IVORY = vec3(.957,.941,.867);
const vec3 POMEG = vec3(.780,.075,.220);
const vec3 SAFFR = vec3(.980,.650,.110);
const vec3 LIME  = vec3(.780,.953,.420);
const vec3 EMER  = vec3(.020,.400,.280);
const vec3 INK   = vec3(.024,.130,.095);
const float ASPECT = .74;

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
vec3 dye(vec3 base, vec3 c, float d) { return mix(base, c, smoothstep(.022, -.022, d)); }

/* EN: stacked almond lozenges */
vec3 lozenge(vec2 q) {
  float U = q.x * 3., ci = floor(U);
  float x = abs(fract(U) - .5) * 2.;
  float y = abs(fract(q.y / .40 + .5 * mod(ci, 2.)) - .5) * 2.;
  float s = pow(x, 1.3) * .92 + pow(y, 1.12);
  float k = (1. - x) * .92 + (1. - y);
  vec3 c = POMEG;
  c = dye(c, INK, s - .98);
  c = dye(c, LIME, s - .88);
  c = dye(c, EMER, s - .76);
  c = dye(c, IVORY, s - .52);
  c = dye(c, INK, s - .42);
  c = dye(c, SAFFR, s - .32);
  c = dye(c, POMEG, s - .14);
  c = dye(c, INK, k - .34);
  c = dye(c, SAFFR, k - .24);
  return c;
}

/* RU: cloud bands, "abr" */
vec3 cloud(vec2 q) {
  float U = q.x * 2.5 + .25;
  float x = abs(fract(U) - .5) * 2.;
  float f = fract(q.y * 1.9 + pow(x, 1.25) * .46);
  vec3 c = IVORY;
  c = dye(c, INK, abs(f - .30) - .205);
  c = dye(c, POMEG, abs(f - .30) - .165);
  c = dye(c, SAFFR, abs(f - .30) - .055);
  c = dye(c, EMER, abs(f - .76) - .125);
  c = dye(c, LIME, abs(f - .76) - .035);
  return c;
}

/* TJ: pomegranates between comb stripes, "anor" */
vec3 anor(vec2 q) {
  float U = q.x * 2., ci = floor(U);
  float x = (fract(U) - .5) * 2.;
  float y = (fract(q.y / .39 + .5 * mod(ci, 2.)) - .5) * .39;
  vec2 p = vec2(x * ASPECT * .25, y + .012);
  float r = length(p * vec2(1., .92));
  vec3 c = SAFFR;
  float crown = max(abs(p.x) - .018 - .22 * max(0., -p.y - .118), abs(p.y + .143) - .030);
  c = dye(c, INK, (crown - .010) * 2.);
  c = dye(c, EMER, crown * 2.);
  c = dye(c, INK, (r - .134) * 2.);
  c = dye(c, POMEG, (r - .120) * 2.);
  c = dye(c, IVORY, (r - .078) * 2.);
  c = dye(c, POMEG, (r - .060) * 2.);
  c = dye(c, INK, (r - .026) * 2.);
  float edge = abs(x);
  vec3 comb = mix(INK, IVORY, smoothstep(.42, .58, abs(fract(q.y * 15.) - .5) * 2.));
  c = mix(c, EMER, step(.80, edge));
  c = mix(c, comb, step(.87, edge));
  return c;
}

vec3 motif(vec2 q, float k) {
  if (k < .5) return lozenge(q);
  if (k < 1.5) return cloud(q);
  return anor(q);
}

vec3 cloth(vec2 q) {
  float id = floor(q.x * 168.);
  float jitter = (hash(id) - .5) * .020 + (hash(floor(id / 6.) + 9.) - .5) * .030;
  vec2 w = vec2((id + .5) / 168., q.y + jitter);
  float woven = step(q.y + jitter * 1.6, uWipe * 1.1 - .02);
  vec3 c = motif(w, woven > .5 ? uTo : uFrom);
  float shuttle = smoothstep(.022, .0, abs(q.y + jitter * 1.6 - uWipe * 1.1 + .02)) * step(uWipe, .999);
  c = mix(c, IVORY, shuttle * .9);
  float s = min(q.x, 1. - q.x);
  c = mix(c, INK, step(s, .026));
  c = mix(c, LIME, step(s, .013));
  c *= .92 + .15 * hash(id + 3.);
  c *= .93 + .07 * sin(fract(q.x * 168.) * 3.1416);
  c *= .97 + .03 * sin(q.y * 1150.);
  return c;
}

float fold(vec2 p) {
  float t = uTime;
  float z = .52 * sin(p.x * 8.6 + t * .55 + 1.1 * sin(p.y * 2.2 + t * .31))
          + .27 * sin(p.x * 15. - t * .42 + p.y * 2.6)
          + .17 * sin(p.x * 3.7 + p.y * 4.6 + t * .66);
  z *= .30 + .70 * p.y;
  float w = distance(p * vec2(ASPECT, 1.), uDrop * vec2(ASPECT, 1.)) - uRipple * 1.35;
  z += 1.5 * sin(w * 34.) * exp(-w * w * 60.) * (1. - uRipple);
  vec2 d = (p - uGrab) * vec2(ASPECT, 1.);
  z += length(uPull) * 5. * exp(-dot(d, d) * 26.);
  return z;
}

void main() {
  vec2 c = gl_FragCoord.xy / uRes;
  c.y = 1. - c.y;
  vec2 p = vec2((c.x - .07) / .86, c.y / .915);
  float px = 1.4 / uRes.x;

  p.x -= .014 * p.y * p.y * sin(uTime * .45);
  vec2 d = (p - uGrab) * vec2(ASPECT, 1.);
  p -= uPull * exp(-dot(d, d) * 7.) * smoothstep(0., .4, p.y);

  const float E = .004;
  float z = fold(p);
  float zx = (fold(p + vec2(E, 0.)) - z) / E;
  float zy = (fold(p + vec2(0., E)) - z) / E;
  vec2 q = p + vec2(zx * .0016, zy * .0012);

  float tid = floor(q.x * 60.);
  q.x += uThreads * .005 * sin(q.y * 8. + hash(tid) * 6.283 + uTime * .9) * p.y;
  q.y += uThreads * (hash(tid + 40.) - .5) * .035 * p.y;

  float side = smoothstep(0., px, q.x) * smoothstep(0., px, 1. - q.x);
  float hem = smoothstep(px, 0., q.y - 1.);
  float f60 = abs(fract(q.x * 60.) - .5) * 2.;
  float len = .030 + .046 * hash(floor(q.x * 60.) + 71.);
  float fringe = step(1., q.y) * smoothstep(px, 0., q.y - 1. - len) * smoothstep(.62, .42, f60);
  float gap = mix(1., smoothstep(.60, .46, f60), uThreads);
  float alpha = side * max(hem * gap, fringe);
  if (alpha < .004) { gl_FragColor = vec4(0.); return; }

  vec3 col = cloth(vec2(clamp(q.x, 0., 1.), min(q.y, .992)));
  vec3 n = normalize(vec3(-zx * .150, -zy * .070, 1.));
  vec3 l = normalize(vec3(-.50, -.34, .80));
  float diff = max(dot(n, l), 0.);
  float sheen = pow(max(dot(n, normalize(l + vec3(0., 0., 1.))), 0.), 22.);
  col *= .26 + .92 * diff;
  col *= .90 + .12 * clamp(z, -1., 1.);
  col += (col * .7 + .09) * sheen * .42;
  col *= mix(.70, 1., smoothstep(0., .05, p.y));
  gl_FragColor = vec4(clamp(col, 0., 1.) * alpha, alpha);
}
`;

const PATTERNS = { en: 0, ru: 1, tj: 2 };
const UNIFORMS = ['uRes', 'uPull', 'uGrab', 'uDrop', 'uTime', 'uThreads', 'uWipe', 'uFrom', 'uTo', 'uRipple'];

export function createSilk(canvas) {
  const options = { alpha: true, antialias: false, premultipliedAlpha: true };
  const gl = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options);
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const at = Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]));

  return {
    draw(state) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(at.uRes, canvas.width, canvas.height);
      gl.uniform2f(at.uPull, state.pullX, state.pullY);
      gl.uniform2f(at.uGrab, state.grabX, state.grabY);
      gl.uniform2f(at.uDrop, state.dropX, state.dropY);
      gl.uniform1f(at.uTime, state.time);
      gl.uniform1f(at.uThreads, state.threads);
      gl.uniform1f(at.uWipe, state.wipe);
      gl.uniform1f(at.uFrom, state.from);
      gl.uniform1f(at.uTo, state.to);
      gl.uniform1f(at.uRipple, state.ripple);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

export function restingState(lang = 'en') {
  const pattern = PATTERNS[lang] ?? 0;
  return {
    time: 0, pullX: 0, pullY: 0, grabX: 0.5, grabY: 0.6, dropX: 0.5, dropY: 0.4,
    threads: 0, wipe: 1, from: pattern, to: pattern, ripple: 1,
  };
}

export function mountHeroSilk({ container, canvas, poster, lang = 'en' }) {
  const silk = container && canvas ? createSilk(canvas) : null;
  if (!silk) return null;

  /* The poster is this exact frame in English, so the swap is invisible. */
  const state = restingState('en');
  let threadsTarget = 0;
  let paused = false;
  let velX = 0;
  let velY = 0;
  let targetX = 0;
  let targetY = 0;
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let visible = true;
  let rafId = 0;
  let last = 0;
  let slowFrames = 0;
  let quality = Math.min(window.devicePixelRatio || 1, 1.75);
  let containerBounds = null;

  const setBounds = (rect) => {
    if (rect && rect.width > 0 && rect.height > 0) containerBounds = rect;
  };

  const updateBounds = () => {
    setBounds(container.getBoundingClientRect());
    return containerBounds;
  };

  const resize = () => {
    const width = Math.max(1, Math.round(container.clientWidth * quality));
    const height = Math.max(1, Math.round(container.clientHeight * quality));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  };

  const toCloth = (event) => {
    const rect = containerBounds || updateBounds();
    if (!rect) return [0.5, 0.5];
    return [
      ((event.clientX - rect.left) / rect.width - 0.07) / 0.86,
      (event.clientY - rect.top) / rect.height / 0.915,
    ];
  };

  const ripple = (x = 0.5, y = 0.35) => {
    state.dropX = x;
    state.dropY = y;
    state.ripple = 0;
    schedule();
  };

  const weave = (nextLang) => {
    const next = PATTERNS[nextLang] ?? 0;
    if (next === state.to) return;
    state.from = state.to;
    state.to = next;
    state.wipe = 0;
    schedule();
  };

  const frame = (now) => {
    rafId = 0;
    if (!visible || document.hidden) {
      last = 0;
      return;
    }
    const delta = last ? now - last : 16;
    last = now;
    const dt = Math.min(delta, 50) / 1000;

    /* If the GPU cannot keep up, drop resolution instead of frames. */
    slowFrames = delta > 34 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames > 24 && quality > 0.7) {
      quality = Math.max(0.7, quality * 0.75);
      slowFrames = 0;
      resize();
    }

    if (!paused) state.time += dt;
    velX = (velX + ((dragging ? targetX : 0) - state.pullX) * 95 * dt) * Math.exp(-5.2 * dt);
    velY = (velY + ((dragging ? targetY : 0) - state.pullY) * 95 * dt) * Math.exp(-5.2 * dt);
    state.pullX += velX * dt;
    state.pullY += velY * dt;
    state.threads += (threadsTarget - state.threads) * Math.min(1, dt * 7);
    state.wipe = Math.min(1, state.wipe + dt / 1.5);
    state.ripple = Math.min(1, state.ripple + dt / 1.9);

    silk.draw(state);
    if (!canvas.classList.contains('is-ready')) {
      canvas.classList.add('is-ready');
      poster?.classList.add('is-hidden');
      weave(lang);
    }
    /* Paused means no wind. What the visitor starts still plays to its end. */
    const busy = dragging || state.wipe < 1 || state.ripple < 1
      || Math.abs(threadsTarget - state.threads) > 0.004
      || Math.abs(velX) + Math.abs(velY) + Math.abs(state.pullX) + Math.abs(state.pullY) > 0.002;
    if (!paused || busy) schedule();
    else last = 0;
  };

  const schedule = () => {
    if (!rafId && visible && !document.hidden) rafId = window.requestAnimationFrame(frame);
  };
  const cancel = () => {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    last = 0;
  };
  const wake = () => {
    last = 0;
    schedule();
  };

  container.addEventListener('pointerenter', updateBounds, { passive: true });
  container.addEventListener('pointerdown', (event) => {
    if (event.button) return;
    updateBounds();
    [startX, startY] = toCloth(event);
    state.grabX = startX;
    state.grabY = startY;
    targetX = 0;
    targetY = 0;
    dragging = true;
    schedule();
    container.classList.add('is-dragging');
    container.setPointerCapture?.(event.pointerId);
  });
  container.addEventListener('pointermove', (event) => {
    const [x, y] = toCloth(event);
    if (dragging) {
      targetX = Math.max(-0.42, Math.min(0.42, x - startX));
      targetY = Math.max(-0.3, Math.min(0.3, y - startY));
    } else if (event.pointerType === 'mouse') {
      velX += Math.max(-0.02, Math.min(0.02, (event.movementX || 0) * 0.0011));
      state.grabX += (x - state.grabX) * 0.2;
      state.grabY += (y - state.grabY) * 0.2;
      schedule();
    }
  }, { passive: true });
  const release = () => {
    dragging = false;
    container.classList.remove('is-dragging');
  };
  container.addEventListener('pointerup', release);
  container.addEventListener('pointercancel', release);

  window.addEventListener('scroll', () => {
    containerBounds = null;
  }, { passive: true });

  new ResizeObserver(() => {
    resize();
    if (visible) updateBounds();
    else containerBounds = null;
    schedule();
  }).observe(container);
  new IntersectionObserver((entries) => {
    const entry = entries[entries.length - 1];
    visible = entry.isIntersecting;
    if (visible) {
      setBounds(entry.boundingClientRect);
      wake();
    } else {
      containerBounds = null;
      cancel();
    }
  }).observe(container);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancel();
    else wake();
  });

  resize();
  schedule();

  return {
    weave,
    ripple,
    setThreads(on) {
      threadsTarget = on ? 1 : 0;
      schedule();
    },
    setPaused(on) {
      paused = on;
      schedule();
    },
    reset() {
      threadsTarget = 0;
      velX = 0;
      velY = 0;
      ripple(0.5, 0);
    },
  };
}
