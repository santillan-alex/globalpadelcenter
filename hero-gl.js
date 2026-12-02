/* Global Padel Center — "Luz de cancha": la foto del hero en WebGL.
   El cursor es un reflector: ilumina, deforma como agua y separa los colores en el borde.
   Al bajar rápido la imagen se "barre" con la velocidad. Solo escritorio con mouse;
   si algo falla, queda la foto de siempre (la imagen original nunca se borra del HTML). */
(() => {
  const VERT = `
attribute vec2 p;
varying vec2 vUv;
void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

  const FRAG = `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes, uImg, uMouse, uFocus;
uniform float uTime, uHover, uVel, uIntro, uScroll, uDim;
varying vec2 vUv;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
vec2 cover(vec2 uv){
  float rs = uRes.x / uRes.y, ri = uImg.x / uImg.y;
  vec2 s = rs > ri ? vec2(1.0, ri / rs) : vec2(rs / ri, 1.0);
  return uv * s + (1.0 - s) * uFocus;
}
vec2 coverCenter(){
  float rs = uRes.x / uRes.y, ri = uImg.x / uImg.y;
  vec2 s = rs > ri ? vec2(1.0, ri / rs) : vec2(rs / ri, 1.0);
  return 0.5 * s + (1.0 - s) * uFocus;
}
void main(){
  vec2 uv = vUv;
  vec2 asp = vec2(uRes.x / uRes.y, 1.0);
  float d = length((uv - uMouse) * asp);
  float lens = smoothstep(0.38, 0.0, d) * uHover;
  float t = uTime * 0.12;
  vec2 n = vec2(noise(uv * 3.2 + t), noise(uv * 3.2 + vec2(5.2, 1.3) - t)) - 0.5;

  /* Entrada: un barrido líquido en diagonal, como cuando se prenden las luces. */
  float edge = uv.x * 0.55 + (1.0 - uv.y) * 0.45 + n.x * 0.35;
  float reveal = smoothstep(edge - 0.18, edge, uIntro * 1.5 - 0.25);

  float vel = clamp(abs(uVel), 0.0, 1.0);
  vec2 disp = n * (0.05 * lens + 0.03 * vel + 0.12 * (1.0 - reveal));
  disp -= (uv - uMouse) * lens * 0.08;
  disp.y += uVel * 0.02;

  vec2 st = cover(uv + disp);
  vec2 cc = coverCenter();
  st = (st - cc) * (1.0 - uScroll * 0.1) + cc;

  float split = 0.004 * lens + 0.014 * vel + 0.03 * (1.0 - reveal);
  vec2 dir = normalize(uv - uMouse + 0.0001);
  vec3 col;
  col.r = texture2D(uTex, st + dir * split).r;
  col.g = texture2D(uTex, st).g;
  col.b = texture2D(uTex, st - dir * split).b;

  /* Cancha de noche: base apagada, el cursor es el reflector. */
  col *= uDim;
  float spot = smoothstep(0.55, 0.0, d) * uHover;
  col += col * spot * 1.2 + vec3(0.62, 0.77, 0.24) * spot * spot * 0.08;

  /* Barrido de luz cada tanto, en el ángulo de las líneas de la cancha. */
  float sw = fract(uTime * 0.07);
  float band = uv.x + uv.y * 0.55 - sw * 2.6 + 0.4;
  col += vec3(0.82, 0.97, 0.55) * smoothstep(0.07, 0.0, abs(band)) * 0.1;

  col += (hash(uv * uRes + fract(uTime * 7.0)) - 0.5) * 0.045;
  col *= reveal;
  gl_FragColor = vec4(col, 1.0);
}`;

  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  }

  /* host: contenedor donde va el canvas. area: zona que escucha el mouse.
     opts.focus: punto de la foto que queda en el centro (0-1). */
  window.GPCHeroGL = function mount({ host, area, src, focus = [0.5, 0.5], dim = 0.8, before = null, onReady }) {
    const canvas = document.createElement('canvas');
    canvas.className = 'fx-gl';
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) return null;

    let prog;
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
    } catch (err) {
      return null;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ['uTex', 'uRes', 'uImg', 'uMouse', 'uFocus', 'uTime', 'uHover', 'uVel', 'uIntro', 'uScroll', 'uDim'].forEach(k => { U[k] = gl.getUniformLocation(prog, k); });

    const state = { mx: 0.6, my: 0.5, tx: 0.6, ty: 0.5, hover: 0, hoverTo: 0, vel: 0, intro: 1, scroll: 0, running: false, visible: true, raf: 0, t0: performance.now() };
    gl.uniform2f(U.uFocus, focus[0], focus[1]);
    gl.uniform1f(U.uDim, dim);

    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    img.onload = () => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.uniform1i(U.uTex, 0);
      gl.uniform2f(U.uImg, img.naturalWidth, img.naturalHeight);
      if (before) host.insertBefore(canvas, before); else host.appendChild(canvas);
      resize();
      start();
      requestAnimationFrame(() => { host.classList.add('fx-gl-on'); if (onReady) onReady(api); });
    };

    function resize() {
      const r = host.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
    }

    function frame(now) {
      state.raf = 0;
      if (!state.running) return;
      state.mx += (state.tx - state.mx) * 0.08;
      state.my += (state.ty - state.my) * 0.08;
      state.hover += (state.hoverTo - state.hover) * 0.06;
      state.vel *= 0.9;
      gl.uniform2f(U.uMouse, state.mx, state.my);
      gl.uniform1f(U.uHover, state.hover);
      gl.uniform1f(U.uVel, state.vel);
      gl.uniform1f(U.uIntro, state.intro);
      gl.uniform1f(U.uScroll, state.scroll);
      gl.uniform1f(U.uTime, (now - state.t0) / 1000);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      state.raf = requestAnimationFrame(frame);
    }
    function start() { if (state.running || !state.visible || document.hidden) return; state.running = true; state.raf = requestAnimationFrame(frame); }
    function stop() { state.running = false; if (state.raf) cancelAnimationFrame(state.raf); state.raf = 0; }

    const move = e => {
      const r = canvas.getBoundingClientRect();
      if (!r.width) return;
      state.tx = (e.clientX - r.left) / r.width;
      state.ty = 1 - (e.clientY - r.top) / r.height;
      state.hoverTo = 1;
    };
    const leave = () => { state.hoverTo = 0; };
    area.addEventListener('pointermove', move, { passive: true });
    area.addEventListener('pointerleave', leave);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    const io = new IntersectionObserver(([entry]) => {
      state.visible = entry.isIntersecting;
      state.visible ? start() : stop();
    });
    io.observe(host);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); host.classList.remove('fx-gl-on'); });

    const api = {
      state,
      canvas,
      setVelocity(v) { state.vel = Math.max(-1, Math.min(1, v)); },
      setScroll(p) { state.scroll = p; },
      setIntro(p) { state.intro = p; }
    };
    return api;
  };
})();
