// Generated from the approved Warranties board (C279, C288): drawings, gradients and the film shader. Do not edit by hand.
import { ART } from "./film-art";

var FILM_VS = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }';
var FILM_FS = [
  'precision highp float;',
  'uniform vec2 uOff, uN; uniform vec4 uRect; uniform vec3 uTint;',
  'uniform float uScale, uH, uRad, uT, uR, uF, uShine, uPeel, uSeed, uPale;',
  'float sd(vec2 p){ vec2 q = abs(p - uRect.xy) - uRect.zw + uRad; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRad; }',
  'float cover(vec2 p){ return clamp(0.5 - sd(p) * uScale, 0.0, 1.0); }',
  'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
  'float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
  '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }',
  'float crease(vec2 q){ vec2 r = vec2(q.x * 0.80 + q.y * 0.60, q.y * 0.80 - q.x * 0.60) + uSeed * 37.0;',
  '  return noise(r * vec2(0.035, 0.16)) + 0.45 * noise(r * vec2(0.09, 0.34)); }',
  'vec4 over(vec4 s, vec4 d){ return s + d * (1.0 - s.a); }',
  // one layer of film: q = where this bit of film sat on the item, N = which way it faces now
  'vec4 film(vec2 q, vec3 N, float back){',
  '  float a = cover(q); if (a <= 0.0) return vec4(0.0);',
  '  float h = crease(q); vec2 g = vec2(crease(q + vec2(0.7, 0.0)) - h, crease(q + vec2(0.0, 0.7)) - h);',
  '  vec3 n = normalize(N + vec3(g * 0.28, 0.0));',
  '  vec3 L = normalize(vec3(-0.45, -0.62, 0.64)), H = normalize(L + vec3(0.0, 0.0, 1.0));',
  '  float diff = max(dot(n, L), 0.0), spec = pow(max(dot(n, H), 0.0), 70.0), sheen = pow(max(dot(n, H), 0.0), 9.0);',
  '  float fres = pow(1.0 - clamp(abs(n.z), 0.0, 1.0), 1.6);',
  '  float band = dot(q - uRect.xy, vec2(0.040, 0.026)) + (N.x + N.y) * mix(5.0, 2.2, back) - uShine;',
  '  float refl = smoothstep(0.45, 1.0, sin(band)) * 0.55 + smoothstep(0.975, 1.0, sin(band * 1.7 + 1.3)) * 0.45 * (1.0 - back);',
  '  float soft = clamp(0.5 - dot((q - uRect.xy) / uRect.zw, vec2(0.28, 0.34)), 0.0, 1.0);',
  '  float rim = 1.0 - smoothstep(0.0, 1.1, -sd(q));',
  '  vec3 base = mix(uTint, mix(uTint, vec3(0.93), 0.72), back * uPale);',
  '  vec3 col = base * (0.36 + 0.66 * diff + 0.22 * soft) + vec3(1.0) * (spec * (1.1 - 0.5 * back) + sheen * 0.10 * back + refl * 0.34 + rim * 0.55);',
  '  float alpha = mix(0.34, 0.72, back) + fres * 0.45 + spec * 0.55 + refl * 0.20 + rim * 0.40;',
  '  col += fres * 0.35;',
  '  alpha = clamp(alpha, 0.0, 0.96);',
  '  return vec4(min(col, vec3(1.0)) * alpha, alpha) * a; }',
  // is any curled-back film above point p? (used for the shadow it throws)
  'float above(vec2 p){ float x = dot(p, uN) - uT; if (x > uR || x < -uF) return 0.0;',
  '  float s = x >= 0.0 ? uR * (3.14159 - asin(clamp(x / uR, 0.0, 1.0))) : 3.14159 * uR - uF * log(max(1.0 + x / uF, 0.02));',
  '  return cover(p + (s - x) * uN); }',
  // trapped air: a few small bubbles under the stuck film
  'vec4 bubbles(vec2 p){ vec4 c = vec4(0.0);',
  '  for (int i = 0; i < 4; i++) { float k = float(i) + uSeed * 9.0;',
  '    vec2 at = uRect.xy + (vec2(hash(vec2(k, 1.0)), hash(vec2(k, 2.0))) * 1.6 - 0.8) * uRect.zw;',
  '    float r = 0.9 + 2.2 * hash(vec2(k, 3.0)); vec2 d = (p - at) / r; float l = length(d); if (l > 1.25) continue;',
  '    float ring = smoothstep(0.55, 1.0, l) * (1.0 - smoothstep(1.0, 1.25, l)); float side = dot(d, vec2(0.6, 0.8));',
  '    c = over(vec4(vec3(1.0), 1.0) * ring * clamp(side, 0.0, 1.0) * 0.55, c);',
  '    c = over(vec4(0.0, 0.0, 0.0, ring * clamp(-side, 0.0, 1.0) * 0.45), c);',
  '    c = over(vec4(1.0) * (1.0 - smoothstep(0.0, 0.3, length(d + vec2(0.3, 0.4)))) * 0.8, c); }',
  '  return c; }',
  'void main(){',
  '  vec2 p = (vec2(gl_FragCoord.x, uH - gl_FragCoord.y) - uOff) / uScale;',
  '  float x = dot(p, uN) - uT; vec4 col = vec4(0.0);',
  '  if (x < 0.0 || uPeel < 0.5) { col = film(p, vec3(0.0, 0.0, 1.0), 0.0); col = over(bubbles(p) * cover(p), col); }',
  '  else col = vec4(0.0, 0.0, 0.0, 0.42 * exp(-x / (uR * 0.55)) * cover(p));',
  '  if (uPeel > 0.5) {',
  '    vec2 lp = p - vec2(0.55, 0.75) * uR * 1.15; float sh = above(lp) * 2.0;',
  '    for (int i = 0; i < 10; i++) { float a = float(i) * 0.628; float rr = uR * (i < 5 ? 0.45 : 0.95); sh += above(lp + vec2(cos(a * 2.0), sin(a * 2.0)) * rr); }',
  '    col = over(vec4(0.0, 0.0, 0.0, 0.55 * sh / 12.0), col);',
  '    if (x >= 0.0 && x <= uR) { float th = asin(clamp(x / uR, 0.0, 1.0)), s = uR * th;',
  '      col = over(film(p + (s - x) * uN, vec3(-sin(th) * uN, cos(th)), 0.0), col); }',
  '    if (x <= uR && x > -uF) { float s; vec3 N;',
  '      if (x >= 0.0) { float th = 3.14159 - asin(clamp(x / uR, 0.0, 1.0)); s = uR * th; N = vec3(sin(th) * uN, -cos(th)); }',
  '      else { float u = max(1.0 + x / uF, 0.02); s = 3.14159 * uR - uF * log(u);',
  '        vec2 along = vec2(-uN.y, uN.x); float w = sin(dot(p, along) * 0.11 + uSeed * 5.0 + x * 0.05);',
  '        N = normalize(vec3(uN * (-x / uF) * 0.9 + along * w * 0.09 * clamp(-x / uR, 0.0, 1.0), 1.0)); }',
  '      col = over(film(p + (s - x) * uN, N, 1.0), col); }',
  '  }',
  '  gl_FragColor = col; }'
].join('\n');

export function filmEngine(scope) {
  var surface = document.createElement('canvas'), gl = surface.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  var loc = {}, faces = {}, raf = 0, last = 0, clock = performance.now();
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!gl) return { stop: function () {} };
  function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; }
  var prog = gl.createProgram(); gl.attachShader(prog, shader(gl.VERTEX_SHADER, FILM_VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FILM_FS)); gl.linkProgram(prog); gl.useProgram(prog);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  ['uOff', 'uN', 'uRect', 'uTint', 'uScale', 'uH', 'uRad', 'uT', 'uR', 'uF', 'uShine', 'uPeel', 'uSeed', 'uPale'].forEach(function (n) { loc[n] = gl.getUniformLocation(prog, n); });

  function face(k) {                       // the flat surface of each kind, measured once
    if (faces[k]) return faces[k];
    var v = ART[k].face, f = { cx: v[0] + v[2] / 2, cy: v[1] + v[3] / 2, hw: v[2] / 2, hh: v[3] / 2, r: v[4] };
    var ang = v[5] * Math.PI / 180, x, y; f.n = [Math.cos(ang), Math.sin(ang)]; f.d = [];
    for (x = v[0]; x <= v[0] + v[2]; x += 1.5) for (y = v[1]; y <= v[1] + v[3]; y += 1.5) f.d.push(x * f.n[0] + y * f.n[1]);
    f.d.sort(function (p, q) { return p - q; });
    f.R = Math.max(3.6, Math.min(v[2], v[3]) * 0.085); f.diag = Math.hypot(f.hw, f.hh);
    return (faces[k] = f);
  }

  function make(el, i) {
    var d = el.dataset, from = d.from !== undefined ? +d.from : +d.goal;
    var t = { s: from, born: performance.now() + (+(d.delay || 0)) * 1000, hover: 0, want: 0, i: i, key: '' };
    var host = el.closest('[data-tile]');
    if (host) { host.addEventListener('pointerenter', function () { t.want = 1; }); host.addEventListener('pointerleave', function () { t.want = 0; }); }
    return (el._film = t);
  }

  function draw(el, t, f, soon, fold, lift, shine, peel) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), W = Math.round(el.clientWidth * dpr), H = Math.round(el.clientHeight * dpr);
    if (!W || !H) return false;
    if (el.width !== W || el.height !== H) { el.width = W; el.height = H; }
    if (surface.width < W || surface.height < H) { surface.width = Math.max(surface.width, W); surface.height = Math.max(surface.height, H); }
    var scale = Math.min(W / 200, H / 150);
    gl.viewport(0, surface.height - H, W, H);
    gl.uniform2f(loc.uOff, (W - 200 * scale) / 2, (H - 150 * scale) / 2);
    gl.uniform1f(loc.uH, surface.height); gl.uniform1f(loc.uScale, scale);
    gl.uniform2f(loc.uN, f.n[0], f.n[1]); gl.uniform4f(loc.uRect, f.cx, f.cy, f.hw, f.hh);
    gl.uniform1f(loc.uRad, f.r); gl.uniform1f(loc.uT, fold); gl.uniform1f(loc.uR, f.R * lift);
    gl.uniform1f(loc.uF, f.diag * (soon ? 0.26 : 0.40)); gl.uniform1f(loc.uShine, shine); gl.uniform1f(loc.uPeel, peel ? 1 : 0);
    gl.uniform1f(loc.uSeed, (t.i * 0.173) % 1); gl.uniform1f(loc.uPale, soon ? 0.16 : 0.55);
    if (soon) gl.uniform3f(loc.uTint, 1.0, 0.50, 0.10); else gl.uniform3f(loc.uTint, 0.22, 0.52, 1.0);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    var ctx = el.getContext('2d'); ctx.clearRect(0, 0, W, H); ctx.drawImage(surface, 0, 0, W, H, 0, 0, W, H);
    return true;
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - last < 30) return;
    var dt = Math.min((now - last) / 1000, 0.1); last = now;
    var root = scope(); if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll('canvas[data-k]'), function (el, i) {
      var t = el._film || make(el, i), goal = +el.dataset.goal, soon = el.dataset.soon === '1', f = face(el.dataset.k);
      var before = t.s;
      if (now >= t.born) t.s = still ? goal : t.s + (goal - t.s) * (1 - Math.exp(-dt * 4.2));
      if (Math.abs(goal - t.s) < 0.003) t.s = goal;
      t.hover += (t.want - t.hover) * 0.18;
      var peel = t.s < 0.999, period = soon ? 2.6 : 6.5, ph = ((now - clock) / 1000 + t.i * 1.1) % period;
      var tug = !still && peel && goal > 0 && ph < 1.1 ? Math.sin(ph / 1.1 * Math.PI) : 0;
      var key = el.clientWidth + ':' + el.clientHeight + ':' + soon + ':' + goal + ':' + el.dataset.k;
      if (before === t.s && !tug && Math.abs(t.want - t.hover) < 0.01 && !t.dirty && t.key === key) return;
      el.style.opacity = goal === 0 && t.s < 0.1 ? t.s / 0.1 : 1;
      var n = f.d.length, fold = peel ? f.d[Math.floor(Math.max(0, t.s) * (n - 1))] - tug * 2.6 - t.hover * 9 : f.d[n - 1] + 2;
      if (draw(el, t, f, soon, fold, 1 + tug * 0.18 + t.hover * 0.12, 1.2 + tug * 2.2 + t.hover * 4.5, peel)) { t.key = key; t.dirty = before !== t.s || tug > 0; }
    });
  }
  raf = requestAnimationFrame(frame);
  return { stop: function () { cancelAnimationFrame(raf); var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); } };
}
