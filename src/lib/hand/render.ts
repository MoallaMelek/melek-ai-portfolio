// The hand is ray-marched into a small buffer, one ray every few pixels, then printed at full
// resolution as a halftone. The small buffer keeps it cheap; the printing keeps it sharp.
export type Ink = { fill: string; dot: string; shadow: string; shadowSize: number };

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

const MARCH = `#version 300 es
precision highp float;
uniform vec3 P[21]; uniform vec4 B[4]; uniform vec2 origin; uniform float unit; uniform vec3 arm;
out vec4 o;
float cone(vec3 p, vec3 a, vec3 b, float r1, float r2){
  vec3 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-5),0.,1.);
  return length(pa-ba*h)-mix(r1,r2,h);
}
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float palm(vec3 p){
  float d=cone(p,P[0],P[5],.185,.135);
  d=smin(d,cone(p,P[0],P[9],.19,.14),.12);
  d=smin(d,cone(p,P[0],P[13],.19,.135),.12);
  d=smin(d,cone(p,P[0],P[17],.185,.125),.12);
  d=smin(d,cone(p,P[5],P[17],.125,.115),.1);
  d=smin(d,cone(p,P[1],mix(P[0],P[9],.45),.17,.17),.14);
  d=smin(d,cone(p,P[0],arm,.19,.27),.22);
  return d;
}
float map(vec3 p){
  float b=palm(p);
  float t=cone(p,P[1],P[2],.155,.128);
  t=smin(t,cone(p,P[2],P[3],.128,.112),.03); t=min(t,cone(p,P[3],P[4],.114,.092));
  float d=smin(b,t,.16);
  for(int k=0;k<4;k++){
    int m=5+4*k; float s=k==3?.86:1.;
    if(length(p-B[k].xyz)-B[k].w>min(d,b)+.09) continue;
    float f=cone(p,P[m],P[m+1],.122*s,.108*s);
    f=min(f,cone(p,P[m+1],P[m+2],.110*s,.098*s));
    f=min(f,cone(p,P[m+2],P[m+3],.100*s,.082*s));
    // A folded finger rests against the palm: close the gap behind it.
    float fold=clamp(1.35-length(P[m]-P[m+3])*1.7,0.,1.);
    if(fold>.05) f=smin(f,cone(p,P[m+3],mix(P[m],P[0],.38),.12*fold*s,.13*fold*s),.05);
    d=min(d,smin(b,f,.09));
  }
  return d;
}
void main(){
  vec2 q=(gl_FragCoord.xy-origin)/unit;
  vec3 ro=vec3(0.,0.,6.), rd=normalize(vec3(q,0.)-ro);
  float t=3.4, m=1e3, d=0.; bool hit=false;
  for(int i=0;i<44;i++){
    d=map(ro+rd*t); m=min(m,d);
    if(d<.004){hit=true;break;}
    t+=d*.95; if(t>8.5)break;
  }
  // Grazing rays can run out of steps just above the skin.
  if(d<.05&&t<8.) hit=true;
  if(!hit){ o=vec4(0.,.5+clamp(m*1.6,0.,.5),0.,1.); return; }
  vec3 p=ro+rd*t; vec2 e=vec2(.012,-.012);
  vec3 n=normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));
  float key=max(dot(n,normalize(vec3(-.55,.6,.62))),0.);
  float ao=clamp(map(p+n*.16)/.16,0.,1.);
  float face=clamp(dot(n,-rd),0.,1.);
  float light=(.16+.9*key)*mix(.45,1.,ao);
  o=vec4(clamp(light,0.,1.), .486-.17*(1.-sqrt(max(0.,1.-face*face))), face, 1.);
}`;

const PRINT = `#version 300 es
precision highp float;
uniform sampler2D T; uniform vec2 res; uniform float cell, sh; uniform vec3 fill, dot_, shade; uniform vec2 drop;
out vec4 o;
float grid(vec2 f, float size, out vec2 c){
  const mat2 R=mat2(.7071,.7071,-.7071,.7071);
  vec2 g=R*f/size; vec2 id=floor(g)+.5; c=transpose(R)*id*size; return length(g-id);
}
void main(){
  vec2 f=gl_FragCoord.xy; vec2 c; float r=grid(f,cell,c);
  vec4 s=texture(T,f/res), k=texture(T,c/res);
  float aa=1.1/cell;
  float body=smoothstep(.506,.494,s.g);
  float dark=1.-k.r; float rad=mix(.0,.78,smoothstep(.12,.98,dark));
  float ink=smoothstep(rad+aa,rad-aa,r)*step(.02,rad);
  float line=smoothstep(.36,.2,s.b);
  vec3 col=mix(fill,dot_,max(ink,line));
  vec4 w=texture(T,(c-drop)/res);
  float thrown=smoothstep(.55,.49,w.g)*sh; float sr=.46*thrown;
  float sd=smoothstep(sr+aa,sr-aa,r)*step(.05,sr);
  float a=max(body,sd*(1.-body));
  o=vec4(mix(shade,col,body)*a,a);
}`;

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export class HandRenderer {
  private gl: WebGL2RenderingContext;
  private march: WebGLProgram;
  private print: WebGLProgram;
  private tex: WebGLTexture;
  private fbo: WebGLFramebuffer;
  private loc = new Map<string, WebGLUniformLocation | null>();
  private size = [0, 0, 0, 0];
  private ink: number[] = [];
  private step = 3;
  private bounds = new Float32Array(16);
  private slow = 0;

  static create(canvas: HTMLCanvasElement) {
    if (!document.createElement("canvas").getContext("webgl2")) return null;
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" });
    if (!gl) return null;
    try {
      return new HandRenderer(canvas, gl);
    } catch (e) {
      console.warn("Hand shader failed, using the flat drawing.", e);
      return null;
    }
  }

  private constructor(private canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
    this.gl = gl;
    const make = (src: string) => {
      const p = gl.createProgram()!;
      for (const [type, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, src]] as const) {
        const sh = gl.createShader(type)!;
        gl.shaderSource(sh, s);
        gl.compileShader(sh);
        gl.attachShader(p, sh);
      }
      gl.bindAttribLocation(p, 0, "p");
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || gl.getAttachedShaders(p)!.map((x) => gl.getShaderInfoLog(x)).join(" "));
      return p;
    };
    this.march = make(MARCH);
    this.print = make(PRINT);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    if (/swiftshader|llvmpipe|software/i.test(name)) this.step = 8;
    this.tex = gl.createTexture()!;
    this.fbo = gl.createFramebuffer()!;
  }

  private u(p: WebGLProgram, n: string) {
    const k = (p === this.march ? "m" : "p") + n;
    if (!this.loc.has(k)) this.loc.set(k, this.gl.getUniformLocation(p, n));
    return this.loc.get(k)!;
  }

  /** x, y: palm centre in CSS pixels. unit: CSS pixels per palm length. palm: projected palm centre. */
  draw(pts: Float32Array, palm: number[], x: number, y: number, unit: number, ink: Ink, dt: number) {
    const { gl, canvas } = this;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    if (!cw || !ch) return;
    // Coarser rays if the machine cannot keep up; the halftone hides the difference.
    this.slow = dt > 0.03 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow > 24 && this.step < 7) {
      this.step++;
      this.slow = 0;
    }
    const [W, H] = [Math.round(cw * dpr), Math.round(ch * dpr)];
    const [w, h] = [Math.ceil(cw / this.step), Math.ceil(ch / this.step)];
    if (this.size[0] !== W || this.size[1] !== H || this.size[2] !== w || this.size[3] !== h) {
      this.size = [W, H, w, h];
      canvas.width = W;
      canvas.height = H;
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
    }
    const s = w / cw;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, w, h);
    gl.useProgram(this.march);
    gl.uniform3fv(this.u(this.march, "P[0]"), pts);
    gl.uniform2f(this.u(this.march, "origin"), (x - palm[0] * unit) * s, (ch - y - palm[1] * unit) * s);
    gl.uniform1f(this.u(this.march, "unit"), unit * s);
    // The forearm keeps coming from below, whichever way the hand points.
    const l = Math.hypot(pts[27], pts[28]) || 1;
    const a = [(-pts[27] / l) * (pts[27] > 0 ? 0.3 : 0.05), (-pts[28] / l) * 0.25 - 0.95, -0.12];
    gl.uniform3f(this.u(this.march, "arm"), a[0] * 2.6, a[1] * 2.6, a[2] * 2.6);
    for (let k = 0; k < 4; k++) {
      const m = (5 + 4 * k) * 3;
      const c = [0, 1, 2].map((i) => (pts[m + i] + pts[m + 9 + i]) / 2);
      let r = 0;
      for (let j = 0; j < 4; j++) r = Math.max(r, Math.hypot(pts[m + j * 3] - c[0], pts[m + j * 3 + 1] - c[1], pts[m + j * 3 + 2] - c[2]));
      // Include the point of the palm that a folded finger rests on.
      r = Math.max(r, Math.hypot(...c.map((v, i) => v - (pts[m + i] * 0.62 + pts[i] * 0.38))));
      this.bounds.set([...c, r + 0.15], k * 4);
    }
    gl.uniform4fv(this.u(this.march, "B[0]"), this.bounds);
    // Only the rectangle that can contain the hand is marched.
    let [x0, x1, y0, y1] = [1e9, -1e9, 1e9, -1e9];
    for (let i = 0; i < 21; i++) {
      const q = 6 / (6 - pts[i * 3 + 2]);
      x0 = Math.min(x0, pts[i * 3] * q);
      x1 = Math.max(x1, pts[i * 3] * q);
      y0 = Math.min(y0, pts[i * 3 + 1] * q);
      y1 = Math.max(y1, pts[i * 3 + 1] * q);
    }
    x0 = Math.min(x0, a[0] * 2.6);
    x1 = Math.max(x1, a[0] * 2.6);
    y0 = Math.min(y0, a[1] * 2.6);
    const [ox, oy, us] = [(x - palm[0] * unit) * s, (ch - y - palm[1] * unit) * s, unit * s];
    const M = 0.4;
    gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(0, 1, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(Math.floor(ox + (x0 - M) * us), Math.floor(oy + (y0 - M) * us), Math.ceil((x1 - x0 + 2 * M) * us), Math.ceil((y1 - y0 + 2 * M) * us));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);

    const next = [...rgb(ink.fill), ...rgb(ink.dot), ...rgb(ink.shadow), ink.shadowSize];
    const k = this.ink.length ? 1 - Math.exp(-dt * 9) : 1;
    this.ink = next.map((v, i) => (this.ink.length ? this.ink[i] + (v - this.ink[i]) * k : v));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.useProgram(this.print);
    gl.uniform2f(this.u(this.print, "res"), W, H);
    gl.uniform1f(this.u(this.print, "cell"), Math.max(5.5, unit / 38) * dpr);
    gl.uniform3f(this.u(this.print, "fill"), this.ink[0], this.ink[1], this.ink[2]);
    gl.uniform3f(this.u(this.print, "dot_"), this.ink[3], this.ink[4], this.ink[5]);
    gl.uniform3f(this.u(this.print, "shade"), this.ink[6], this.ink[7], this.ink[8]);
    gl.uniform1f(this.u(this.print, "sh"), this.ink[9]);
    gl.uniform2f(this.u(this.print, "drop"), unit * 0.17 * dpr, -unit * 0.12 * dpr);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
