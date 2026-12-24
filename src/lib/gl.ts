/**
 * Draws a scene on a canvas and keeps it sharp: while something moves a few samples a frame,
 * at rest up to SAMPLES slightly shifted ones on top of each other, then nothing more until the next change.
 */

export interface View {
  /** size of the canvas on the page */
  width: number;
  height: number;
  /** drawn pixels for one pixel of the page */
  scale: number;
}

export interface Scene {
  /** Moves the scene on. True as long as something still moves. */
  step(now: number, view: View): boolean;
  /** Draws once, shifted by a part of a pixel. */
  paint(view: View, shift: [number, number]): void;
}

export interface Stage {
  /** something changed: draw again */
  wake(): void;
  stop(): void;
}

const SAMPLES = 20;
const QUAD = `#version 300 es
in vec2 a;out vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0,1);}`;
const COPY = `#version 300 es
precision highp float;in vec2 uv;uniform sampler2D t;uniform float k;out vec4 o;void main(){o=texture(t,uv)*k;}`;

export function program(gl: WebGL2RenderingContext, vertex: string, fragment: string): WebGLProgram {
  const p = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost())
      throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
    throw new Error(gl.getProgramInfoLog(p) ?? "program");
  return p;
}

const uniforms = new WeakMap<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
export function uniform(gl: WebGL2RenderingContext, p: WebGLProgram, name: string) {
  let known = uniforms.get(p);
  if (!known) uniforms.set(p, (known = new Map()));
  if (!known.has(name)) known.set(name, gl.getUniformLocation(p, name));
  return known.get(name)!;
}

const halton = (i: number, base: number) => {
  let f = 1;
  let r = 0;
  for (let n = i + 1; n > 0; n = Math.floor(n / base)) r += (f /= base) * (n % base);
  return r;
};

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function mount(canvas: HTMLCanvasElement, build: (gl: WebGL2RenderingContext) => Scene): Stage | null {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false });
  if (!gl) return null;

  let scene: Scene;
  let copy: WebGLProgram;
  let quad: WebGLVertexArrayObject;
  let one: { frame: WebGLFramebuffer; texture: WebGLTexture };
  let sum: { frame: WebGLFramebuffer; texture: WebGLTexture };
  let depth: WebGLRenderbuffer;
  let deep = false;
  let width = 0;
  let height = 0;

  const target = () => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { frame, texture };
  };

  const init = () => {
    deep = !!gl.getExtension("EXT_color_buffer_float");
    copy = program(gl, QUAD, COPY);
    quad = gl.createVertexArray();
    gl.bindVertexArray(quad);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(copy, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    one = target();
    depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    sum = target();
    width = height = 0;
    scene = build(gl);
  };

  const size = (w: number, h: number) => {
    if (w === width && h === height) return false;
    width = w;
    height = h;
    for (const t of [one, sum]) {
      gl.bindTexture(gl.TEXTURE_2D, t.texture);
      if (deep) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    return true;
  };

  const blit = (texture: WebGLTexture, to: WebGLFramebuffer | null, w: number, h: number, k: number) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to);
    gl.viewport(0, 0, w, h);
    gl.useProgram(copy);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(uniform(gl, copy, "t"), 0);
    gl.uniform1f(uniform(gl, copy, "k"), k);
    gl.bindVertexArray(quad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  };

  let raf = 0;
  let count = 0;
  let dirty = true;
  let seen = true;
  let last = 0;
  // a slow graphics chip gets fewer samples while something moves, then fewer pixels
  let each = 4;
  let share = 1;
  let slow = 0;

  const frame = (now: number) => {
    raf = 0;
    if (gl.isContextLost()) return;
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const full = Math.min(devicePixelRatio || 1, 2);
    const view: View = { width: box.width, height: box.height, scale: full };
    const busy = scene.step(now, view);
    if (busy) {
      const took = now - last;
      if (last && took < 200) slow = Math.max(0, slow + (took > 25 ? 1 : -0.5));
      last = now;
      if (slow > 6) {
        slow = 0;
        if (each > 1) each = Math.floor(each / 2);
        else share = 0.6;
      }
    } else last = 0;
    view.scale = busy ? full * share : full;
    const w = Math.max(1, Math.round(box.width * full));
    const h = Math.max(1, Math.round(box.height * full));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const fresh = size(Math.max(1, Math.round(box.width * view.scale)), Math.max(1, Math.round(box.height * view.scale)));
    if (busy || dirty || fresh) {
      count = 0;
      dirty = false;
      gl.bindFramebuffer(gl.FRAMEBUFFER, sum.frame);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    const most = deep ? SAMPLES : 1;
    for (let i = busy ? each : 2; i > 0 && count < most; i--) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, one.frame);
      gl.viewport(0, 0, width, height);
      gl.disable(gl.BLEND);
      scene.paint(view, [halton(count, 2) - 0.5, halton(count, 3) - 0.5]);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      blit(one.texture, sum.frame, width, height, 1);
      gl.disable(gl.BLEND);
      count++;
    }
    blit(sum.texture, null, w, h, 1 / Math.max(1, count));
    if (busy || count < most) wake();
  };

  const wake = () => {
    if (!raf && seen) raf = requestAnimationFrame(frame);
  };
  const change = () => {
    dirty = true;
    wake();
  };

  const lost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    raf = 0;
  };
  const back = () => {
    init();
    change();
  };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", back);
  const sized = new ResizeObserver(change);
  sized.observe(canvas);
  const visible = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (seen) wake();
  });
  visible.observe(canvas);

  init();
  change();
  return {
    wake: change,
    stop() {
      cancelAnimationFrame(raf);
      raf = -1;
      sized.disconnect();
      visible.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", back);
    },
  };
}
