/*
 * hero-gl.js - animated WebGL background for the page headers
 * Author: Minmuthu Wickramarathne
 *
 * Draws a slowly flowing field in the site's teal and coral colours behind
 * each .page-hero, using a fragment shader (domain-warped fractal noise, the
 * technique from Inigo Quilez's "warp" article). A soft coral glow follows
 * the cursor, and a faint band sweeps down the hero like a scanner.
 *
 * Kept light on purpose:
 *   - renders at half resolution (the field is soft, so nobody can tell)
 *   - measures its own frame rate: on a slow device it lowers the resolution,
 *     and if that still isn't enough it settles on a single still frame
 *   - stops when the hero is off-screen or the tab is in the background
 *   - draws a single still frame if the visitor prefers reduced motion
 *   - if WebGL is missing, nothing happens and the CSS gradient shows instead
 */
{
  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FRAG = `
precision mediump float;
uniform vec2 r;      // canvas size in pixels
uniform float t;     // time in seconds
uniform vec2 m;      // pointer position, 0-1
uniform float mi;    // pointer glow strength, 0-1
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int k=0;k<4;k++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/r;
  vec2 p=uv*vec2(r.x/r.y,1.)*2.2;
  float tt=t*.04;
  // Domain warping: feed noise into itself so the shapes flow like ink
  vec2 q=vec2(fbm(p+tt),fbm(p+vec2(5.2,1.3)-tt));
  float f=fbm(p+2.2*q+vec2(tt*2.,0.));
  vec3 deep=vec3(.051,.173,.180),teal=vec3(.122,.384,.4),mint=vec3(.66,.84,.82),cor=vec3(1.,.353,.306);
  vec3 c=mix(deep,teal*1.3,smoothstep(.28,.88,f));
  c=mix(c,mint*.55,smoothstep(.78,1.05,f)*.35);
  c+=cor*smoothstep(.6,.95,q.y*f*1.5)*.22;               // coral "hot spots"
  // Contour lines of the field, like a topographic map. Stronger on the right,
  // away from the text, so the heading always stays easy to read.
  float cl=smoothstep(.43,.5,abs(fract(f*7.)-.5));
  c+=mint*cl*.09*(.35+.65*smoothstep(.2,.85,uv.x));
  vec2 d=(uv-m)*vec2(r.x/r.y,1.);
  c+=cor*.16*mi*exp(-dot(d,d)*7.);                      // glow under the pointer
  c+=mint*.05*mi*cl*exp(-dot(d,d)*4.);                   // contours light up near the pointer
  float s=1.-fract(t*.05);
  c+=mint*.035*exp(-pow((uv.y-s)*9.,2.));                 // slow scanning band
  c*=1.-.38*length(uv-vec2(.62,.6));                      // vignette
  gl_FragColor=vec4(c,1.);
}`;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('.page-hero').forEach(hero => {
    const cv = document.createElement('canvas');
    cv.className = 'hero-gl';
    cv.setAttribute('aria-hidden', 'true');
    const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return; // no WebGL: keep the CSS background

    const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    // One triangle that covers the whole canvas (cheaper than two for a quad)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = name => gl.getUniformLocation(prog, name);
    const uR = U('r'), uT = U('t'), uM = U('m'), uMi = U('mi');

    hero.prepend(cv);

    // Size the drawing buffer to a fraction of the displayed size (capped DPR of 2).
    // "quality" starts at 0.5 and is lowered by the frame-rate check below.
    let quality = innerWidth < 700 ? 0.38 : 0.5;
    const resize = () => {
      const k = Math.min(devicePixelRatio || 1, 2) * quality;
      cv.width = Math.max(1, Math.round(hero.clientWidth * k));
      cv.height = Math.max(1, Math.round(hero.clientHeight * k));
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(uR, cv.width, cv.height);
    };
    // Resizing clears a canvas. When the background is a still frame (reduced motion
    // or a slow device) nothing else would redraw it, so draw one new frame.
    new ResizeObserver(() => { resize(); if (still) start(); }).observe(hero);
    resize();

    // Pointer glow eases towards the pointer instead of snapping to it.
    const target = { x: .7, y: .5, i: 0 }, cur = { x: .7, y: .5, i: 0 };
    hero.addEventListener('pointermove', e => {
      const b = hero.getBoundingClientRect();
      target.x = (e.clientX - b.left) / b.width;
      target.y = 1 - (e.clientY - b.top) / b.height; // WebGL's y axis points up
      target.i = 1;
    });
    hero.addEventListener('pointerleave', () => { target.i = 0; });

    const t0 = performance.now() - 20000; // start part-way in, so the first frame isn't flat
    let raf = 0, visible = true, still = reduce;
    // Frame-rate check: average the time between frames over 40 frames.
    // Slower than ~30 fps -> drop the resolution; at the lowest level, stop animating.
    let samples = 0, sum = 0, last = 0;
    const checkSpeed = now => {
      if (last) { sum += now - last; samples++; }
      last = now;
      if (samples < 40) return;
      const avg = sum / samples;
      samples = sum = last = 0;
      if (avg < 34) return;
      if (quality > 0.2) { quality = Math.max(0.2, quality * 0.6); resize(); }
      else still = true;
    };
    const frame = now => {
      checkSpeed(now);
      cur.x += (target.x - cur.x) * .06;
      cur.y += (target.y - cur.y) * .06;
      cur.i += (target.i - cur.i) * .05;
      gl.uniform1f(uT, (now - t0) / 1000);
      gl.uniform2f(uM, cur.x, cur.y);
      gl.uniform1f(uMi, cur.i);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = still ? 0 : requestAnimationFrame(frame);
    };
    const start = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); };
    // Reset the timer on every pause, so time spent off-screen isn't counted as a slow frame.
    const stop = () => { cancelAnimationFrame(raf); raf = 0; last = 0; };

    new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(hero);
    document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
    cv.addEventListener('webglcontextlost', () => { stop(); cv.remove(); });

    start();
    requestAnimationFrame(() => cv.classList.add('on')); // fade in over the CSS gradient
  });
}
