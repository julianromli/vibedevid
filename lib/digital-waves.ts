/**
 * DigitalWaves: dependency-free, two-pass WebGL character water.
 * TypeScript port of waves.js from https://github.com/traddmccorkle/claude-code-water
 *
 * Copyright (c) 2026 Tradd McCorkle
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 *
 * A visual reconstruction from a reference clip, not Claude's original code.
 * Trimmed to what the hero uses: the looping 10s drop sequence, play/pause.
 */

interface DigitalWaves {
  destroy: () => void;
  pause: () => void;
  play: () => void;
}

// [x, y, start time, strength], in CSS pixels and seconds.
type Drop = [number, number, number, number];

interface Resources {
  atlas: WebGLTexture;
  buffer: WebGLBuffer;
  draw: WebGLProgram;
  field: WebGLProgram;
  framebuffer: WebGLFramebuffer;
  texture: WebGLTexture;
}

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
// Loaded by @fontsource-variable/geist-mono (app/globals.css); components/ui/digital-water.tsx waits for it.
const FONT_FAMILY =
  '"Geist Mono Variable", ui-monospace, Menlo, Consolas, monospace';
const FONT_SIZE = 12.5;
const CELL: [number, number] = [8.5, 17];
const SEED = 7;
const MAX_PIXEL_RATIO = 2;
// Seconds before the drop sequence starts over.
const LOOP = 10;
const SEQUENCE: [number, number, number, number][] = [
  [1.18, 0.087, 0.765, 1],
  [2.36, 0.887, 0.125, 1],
  [3.6, 0.725, 0.75, 1],
  [5.12, 0.085, 0.195, 0.42],
];
const VERT =
  "attribute vec2 position; void main(){gl_Position=vec4(position,0.,1.);}";
const NOISE = `
    float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){return .57*noise(p)+.28*noise(p*2.03+7.1)+.15*noise(p*4.07+21.3);}
  `;
// highp is optional in WebGL 1 fragment shaders; fall back to mediump where it is missing.
const PRECISION = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;
const field = (maxDrops: number) => `${PRECISION}
    uniform vec2 size, cell; uniform float time, scale, seed;
    uniform vec4 drops[${maxDrops}]; uniform int count;
    ${NOISE}
    void main(){
      vec2 p=(floor(gl_FragCoord.xy)+.5)*cell;
      float flow=time*.035;
      for(int i=0;i<${maxDrops};i++){if(i<count){float a=time-drops[i].z; if(a>0.){
        flow+=.36*(1.-exp(-min(a,4.)*1.4));
      }}}
      vec2 q=p/max(scale,.4);
      vec2 drift=vec2(flow*.37,-flow*.27)+seed;
      vec2 warp=vec2(fbm(q*.005+drift),fbm(q*.005+drift+25.));
      float water=fbm(q*.014+warp*3.2+drift);
      float fine=noise(q*.039+warp*2.+drift*1.6);
      float calm=fbm(q*.008+vec2(time*.012,-time*.009)+seed);
      float gray=pow(smoothstep(.48,.74,calm),1.7)*.47;
      float blue=0.; float wake=0.;
      for(int i=0;i<${maxDrops};i++){
        if(i<count){float age=time-drops[i].z;
          if(age>0. && age<3.4){
            vec2 delta=(p-drops[i].xy)/max(scale,.4);
            float distance=length(delta);
            float radius=470.*pow(age,.78);
            // Broad refraction bends the front; finer noise tears its edge.
            float bend=fbm(q*.007+vec2(float(i)*13.)+drift*.55)-.5;
            float wrinkle=noise(q*.027+warp*2.7+drift)-.5;
            float distortion=bend*(80.+min(age,2.)*110.)+wrinkle*22.;
            float edge=distance+distortion-radius;
            float width=10.+age*12.;
            float ring=exp(-pow(edge/width,2.));
            float breakup=smoothstep(.29+age*.09,.56+age*.07,water+fine*.16);
            float fade=1.-smoothstep(.65,2.25,age);
            float crest=ring*breakup*fade;
            float inside=(1.-smoothstep(-45.,20.,edge));
            float localAge=max(0.,age-pow(max(distance,1.)/480.,1./.78));
            float tail=inside*exp(-localAge*1.6)*(1.-smoothstep(1.3,3.1,age));
            float eddies=pow(smoothstep(.43,.69,water*.85+fine*.22),1.5);
            float filaments=exp(-abs(water-.51)*20.);
            eddies=mix(eddies,filaments*.55,.35);
            float onset=mix(.38,1.,smoothstep(.28,.65,age));
            blue+=(crest*.52+tail*eddies*.62)*drops[i].w*onset;
            float grayTail=inside*exp(-localAge*.85)*(1.-smoothstep(1.8,3.4,age));
            wake+=grayTail*(.05+.80*pow(smoothstep(.40,.70,water),1.5));
          }
        }
      }
      gray+=wake;
      blue=.62*pow(clamp(blue*1.6,0.,1.),.65);
      float grain=.67+.33*hash(floor(p/cell)+31.);
      gray*=grain; blue*=grain;
      gl_FragColor=vec4(clamp(gray,0.,1.),blue,0.,1.);
    }`;
const DRAW = `${PRECISION}
    uniform sampler2D field,atlas; uniform vec2 resolution,size,grid,cell,atlasTile;
    uniform float time,seed;
    ${NOISE}
    void main(){
      vec2 p=vec2(gl_FragCoord.x,resolution.y-gl_FragCoord.y)*size/resolution;
      vec2 id=floor(p/cell), within=fract(p/cell);
      vec2 light=texture2D(field,(id+.5)/grid).rg;
      float rate=mix(1.,5.,step(.12,light.y+light.x));
      float tick=floor(time*rate+hash(id)*13.);
      float glyph=floor(hash(id+vec2(tick*7.13,seed+tick*.17))*62.);
      vec2 tile=vec2(mod(glyph,16.),floor(glyph/16.));
      vec2 uv=(tile+within)/vec2(16.,4.);
      float ink=texture2D(atlas,uv).a;
      vec3 background=vec3(23./255.);
      vec3 color=background+vec3(.19)*light.x;
      color=mix(color,vec3(.15,.50,.73),light.y);
      gl_FragColor=vec4(mix(background,color,ink),1.);
    }`;

function required<T>(value: T | null, what: string): T {
  if (value === null) {
    throw new Error(`Unable to create ${what}.`);
  }
  return value;
}

export function createDigitalWaves(
  canvas: HTMLCanvasElement,
  options: { paused?: boolean } = {}
): DigitalWaves {
  const context = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    powerPreference: "low-power",
    preserveDrawingBuffer: false,
  });
  if (!context) {
    throw new Error(
      "WebGL is unavailable. Enable hardware acceleration to display the water."
    );
  }
  const gl: WebGLRenderingContext = context;
  // Only the sequence drops exist, so the shader needs a slot for each and no more.
  const maxDrops = SEQUENCE.length;

  let disposed = false;
  let lost = false;
  let time = 0;
  let paused = !!options.paused;
  let last = performance.now();
  let raf = 0;
  let width = 1;
  let height = 1;
  let cols = 1;
  let rows = 1;
  let dpr = 1;
  let resources: Resources;
  const programs: WebGLProgram[] = [];
  const locations = new Map<
    WebGLProgram,
    Record<string, WebGLUniformLocation | null>
  >();

  function shader(type: number, source: string): WebGLShader {
    const s = required(gl.createShader(type), "shader");
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(s) ?? "Shader compilation failed";
      gl.deleteShader(s);
      throw new Error(info);
    }
    return s;
  }

  function program(source: string): WebGLProgram {
    const p = required(gl.createProgram(), "program");
    const v = shader(gl.VERTEX_SHADER, VERT);
    const f = shader(gl.FRAGMENT_SHADER, source);
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    gl.linkProgram(p);
    gl.deleteShader(v);
    gl.deleteShader(f);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(p) ?? "Program link failed");
    }
    programs.push(p);
    return p;
  }

  function loc(p: WebGLProgram, name: string): WebGLUniformLocation | null {
    const cache = locations.get(p) ?? {};
    locations.set(p, cache);
    if (!(name in cache)) {
      cache[name] = gl.getUniformLocation(p, name);
    }
    return cache[name];
  }

  function texture(): WebGLTexture {
    const t = required(gl.createTexture(), "texture");
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  function buildAtlas() {
    const atlasRatio = Math.max(2, dpr);
    const tw = Math.ceil(CELL[0] * atlasRatio);
    const th = Math.ceil(CELL[1] * atlasRatio);
    const atlasCanvas = document.createElement("canvas");
    atlasCanvas.width = tw * 16;
    atlasCanvas.height = th * 4;
    const ctx = required(atlasCanvas.getContext("2d"), "2d context");
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.font = `${FONT_SIZE * atlasRatio}px ${FONT_FAMILY}`;
    for (let i = 0; i < CHARS.length; i += 1) {
      ctx.fillText(
        CHARS[i],
        ((i % 16) + 0.5) * tw,
        Math.floor(i / 16) * th + th * 0.63
      );
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, resources.atlas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      atlasCanvas
    );
  }

  function init() {
    programs.length = 0;
    locations.clear();
    const buffer = required(gl.createBuffer(), "buffer");
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    resources = {
      field: program(field(maxDrops)),
      draw: program(DRAW),
      buffer,
      texture: texture(),
      atlas: texture(),
      framebuffer: required(gl.createFramebuffer(), "framebuffer"),
    };
    resize(true);
  }

  function resize(force = false) {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const ratio = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1);
    if (!force && w === width && h === height && dpr === ratio) {
      return;
    }
    width = w;
    height = h;
    dpr = ratio;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    cols = Math.ceil(w / CELL[0]);
    rows = Math.ceil(h / CELL[1]);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, resources.texture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      cols,
      rows,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, resources.framebuffer);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      resources.texture,
      0
    );
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error("Unable to allocate the wave field.");
    }
    buildAtlas();
  }

  function bindProgram(p: WebGLProgram) {
    // biome-ignore lint/correctness/useHookAtTopLevel: gl.useProgram is a WebGL call, not a React hook
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, resources.buffer);
    const at = gl.getAttribLocation(p, "position");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  }

  function draw() {
    if (disposed || lost) {
      return;
    }
    resize();
    const t = time % LOOP;
    const active = SEQUENCE.filter((d) => d[0] <= t).map(
      (d): Drop => [d[1] * width, d[2] * height, d[0], d[3]]
    );
    const data = new Float32Array(maxDrops * 4);
    active.slice(-maxDrops).forEach((d, i) => {
      data.set(d, i * 4);
    });

    const p = resources.field;
    bindProgram(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, resources.framebuffer);
    gl.viewport(0, 0, cols, rows);
    gl.uniform2f(loc(p, "size"), width, height);
    gl.uniform2f(loc(p, "cell"), CELL[0], CELL[1]);
    gl.uniform1f(loc(p, "time"), t);
    gl.uniform1f(loc(p, "seed"), SEED);
    gl.uniform1f(loc(p, "scale"), Math.min(width / 866, height / 734));
    gl.uniform1i(loc(p, "count"), Math.min(maxDrops, active.length));
    gl.uniform4fv(loc(p, "drops[0]"), data);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    const q = resources.draw;
    bindProgram(q);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, resources.texture);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, resources.atlas);
    gl.uniform1i(loc(q, "field"), 0);
    gl.uniform1i(loc(q, "atlas"), 1);
    gl.uniform2f(loc(q, "resolution"), canvas.width, canvas.height);
    gl.uniform2f(loc(q, "size"), width, height);
    gl.uniform2f(loc(q, "grid"), cols, rows);
    gl.uniform2f(loc(q, "cell"), CELL[0], CELL[1]);
    gl.uniform1f(loc(q, "time"), t);
    gl.uniform1f(loc(q, "seed"), SEED);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function loop(now: number) {
    if (disposed) {
      return;
    }
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (!(paused || document.hidden || lost)) {
      time += dt;
      draw();
    }
    raf = requestAnimationFrame(loop);
  }

  function onLost(e: Event) {
    e.preventDefault();
    lost = true;
  }

  function onRestored() {
    lost = false;
    init();
    draw();
  }

  const observer = new ResizeObserver(() => {
    if (!(lost || disposed)) {
      draw();
    }
  });

  init();
  draw();
  observer.observe(canvas);
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  raf = requestAnimationFrame(loop);

  return {
    pause() {
      paused = true;
    },
    play() {
      paused = false;
      last = performance.now();
    },
    destroy() {
      disposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      for (const p of programs) {
        gl.deleteProgram(p);
      }
      gl.deleteTexture(resources.texture);
      gl.deleteTexture(resources.atlas);
      gl.deleteFramebuffer(resources.framebuffer);
      gl.deleteBuffer(resources.buffer);
    },
  };
}
