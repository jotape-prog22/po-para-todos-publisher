// O motor do mapa noturno: um globo em WebGL2 (raio traçado no relevo real), arcos e faíscas em luz aditiva,
// desfoque de movimento por acumulação, bloom e revelação de filme. Tudo é função pura do que recebe.
// Luzes: NASA Black Marble 2016 (VIIRS). Relevo: Terrain Tiles (SRTM, GMTED2010, ETOPO1). Contornos: Natural Earth.
import { clamp, lerp } from "../../design-system/motion/util.mjs";

export const RAIO_KM = 6371.0088, EXAGERO = 15, FOCO = 1700;
const RAD = Math.PI / 180, ALT_MAX = 5200;
export const dir = (lat, lon) => { const a = lat * RAD, b = lon * RAD; return [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)]; };
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const soma = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const esc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => esc(a, 1 / Math.hypot(...a));
export function slerp(a, b, u) { const w = Math.acos(clamp(dot(a, b), -1, 1)); if (w < 1e-6) return a; const s = Math.sin(w); return soma(esc(a, Math.sin((1 - u) * w) / s), b, Math.sin(u * w) / s); }

// Câmera: olha o ponto (lat, lon) a dist km, inclinada (pitch: 0 = de cima), virada para o rumo (graus, 0 = norte em cima).
export function camera({ lat, lon, dist, pitch = 0, rumo = 0, giro = 0, cx = 540, cy = 860 }) {
  const up = dir(lat, lon), a = lat * RAD, b = lon * RAD, p = pitch * RAD, h = rumo * RAD, g = giro * RAD;
  const norte = [-Math.sin(a) * Math.cos(b), -Math.sin(a) * Math.sin(b), Math.cos(a)], leste = [-Math.sin(b), Math.cos(b), 0];
  const fr = soma(esc(norte, Math.cos(h)), leste, Math.sin(h));
  const o = soma(esc(up, Math.cos(p)), fr, -Math.sin(p)), f = esc(o, -1), u0 = soma(esc(fr, Math.cos(p)), up, Math.sin(p)), r0 = cruz(f, u0);
  const r = soma(esc(r0, Math.cos(g)), u0, Math.sin(g)), u = soma(esc(u0, Math.cos(g)), r0, -Math.sin(g));
  return { olho: soma(up, o, dist / RAIO_KM), f, r, u, cx, cy };
}
// Ponto do mundo → tela. v: 1 visível, 0 atrás do horizonte.
export function projetar(c, p) {
  const d = soma(p, c.olho, -1), z = dot(d, c.f), x = c.cx + FOCO * dot(d, c.r) / z, y = c.cy - FOCO * dot(d, c.u) / z;
  const L = Math.hypot(...d), n = esc(d, 1 / L), b = dot(c.olho, n), q = b * b - dot(c.olho, c.olho) + 0.9985, s = -b - Math.sqrt(Math.max(0, q));
  return { x, y, z, v: z > 0 && !(q > 0 && s > 0 && s < L - 1e-3) ? 1 : 0 };
}

const VS_TELA = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }`;

const FS_GLOBO = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec3 olho,F,R,U,lua,sol; uniform vec2 c; uniform float foco,t,nuvens,fronteira,expo,amanhecer; uniform vec4 letreiro; uniform vec3 cor_letreiro;
uniform sampler2D luzes,relevo,mascara,globo,texto; out vec4 o;
const float PI=3.14159265, TOPO=1.0123;
float hash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float ruido(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*ruido(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.52; } return s; }
vec2 esfera(vec3 e,vec3 d,float r){ float b=dot(e,d),q=b*b-dot(e,e)+r*r; if(q<0.) return vec2(1e9,-1e9); q=sqrt(q); return vec2(-b-q,-b+q); }
vec2 uvDe(vec3 p){ vec3 n=normalize(p); return vec2((atan(n.y,n.x)*180./PI+76.)/44.,(8.-asin(n.z)*180./PI)/44.); }
float borda(vec2 u){ vec2 q=smoothstep(vec2(0),vec2(.04),u)*smoothstep(vec2(0),vec2(.04),1.-u); return q.x*q.y; }
float alt(vec2 u){ float h=textureLod(relevo,u,0.).b; return h*h*borda(u)*${(ALT_MAX / 1000 / RAIO_KM * EXAGERO).toFixed(7)}; }
void main(){
 vec2 px=gl_FragCoord.xy; px.y=1920.-px.y; vec3 d=normalize(F*foco+R*(px.x-c.x)+U*(c.y-px.y));
 vec2 a=esfera(olho,d,TOPO),b=esfera(olho,d,1.); vec3 cor=vec3(0);
 float proximo=-dot(olho,d); vec3 pr=olho+d*max(proximo,0.); float rmin=length(pr);
 bool bateu=false; float s=a.x; vec3 p;
 if(a.x<1e8&&a.y>0.){ float ini=max(a.x,0.),fim=b.x<1e8&&b.x>0.?b.x:a.y; float ant=ini; const int N=26;
  for(int i=1;i<=N;i++){ s=mix(ini,fim,float(i)/float(N)); p=olho+d*s; float r=length(p); vec2 u=uvDe(p);
   if(r<1.+alt(u)+1e-6){ float lo=ant,hi=s; for(int k=0;k<6;k++){ float m=.5*(lo+hi); p=olho+d*m; if(length(p)<1.+alt(uvDe(p))) hi=m; else lo=m; } s=hi; bateu=true; break; } ant=s; }
  if(!bateu&&b.x<1e8&&b.x>0.){ s=b.x; bateu=true; } }
 if(bateu){ p=olho+d*s; vec3 n=normalize(p); vec2 u=uvDe(p); float dentro=borda(u);
  vec2 g=vec2((u.x*44.-76.+180.)/360.,(90.-(8.-u.y*44.))/180.);
  vec2 du=dFdx(u),dv=dFdy(u); float m=max(dot(du,du),dot(dv,dv)); if(m>.02){du=vec2(0);dv=vec2(0);}
  vec3 gl=textureGrad(globo,g,du*vec2(44./360.,44./180.),dv*vec2(44./360.,44./180.)).rgb;
  vec3 re=textureGrad(relevo,u,du,dv).rgb; vec4 ma=textureGrad(mascara,u,du,dv)*step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);
  float L=mix(gl.r*.8,max(textureGrad(luzes,u,du*.55,dv*.55).r,0.),dentro), br=ma.r, terra=max(smoothstep(.12,.5,gl.g),br);
  vec3 leste=normalize(vec3(-n.y,n.x,0.)),norte=cross(n,leste); vec2 nn=(re.rg*255.-128.)/127.*1.9*dentro; vec3 N2=normalize(n+leste*nn.x+norte*nn.y);
  float lam=max(dot(N2,lua),0.),plano=max(dot(n,lua),0.); float rel=(lam-plano);
  float h=re.b*dentro; vec3 base=mix(vec3(.0045,.0085,.022),vec3(.020,.034,.062),smoothstep(.0,.75,h));
  vec3 solo=base*(.55+1.5*plano)+vec3(.085,.125,.20)*rel*1.7+vec3(.03,.045,.08)*max(rel,0.)*4.*h;
  solo=mix(solo*.32,solo*1.18+vec3(.001,.003,.008),br);
  vec3 H=normalize(lua-d); float onda=fbm(n*420.)*.5+.5; float esp=pow(max(dot(n,H),0.),60.)*.05+pow(max(dot(n,H),0.),420.)*.16*onda;
  vec3 mar=vec3(.0022,.0052,.0145)+vec3(.35,.5,.8)*esp; cor=mix(mar,solo,terra);
  cor+=vec3(.035,.09,.19)*ma.g*fronteira*(.35+.65*(1.-br));
  float l=pow(L,1.25); vec3 q=mix(vec3(1.,.50,.17),vec3(1.,.86,.62),smoothstep(.15,.9,L)); cor+=q*l*mix(.36,3.6,br)*expo;
  if(letreiro.w>0.){ vec2 w=(vec2(u.x*44.-76.,8.-u.y*44.)-letreiro.xy)/letreiro.z; vec2 z=vec2(w.x+.5,.5-w.y*2.);
   if(z.x>0.&&z.x<1.&&z.y>0.&&z.y<1.){ float T=textureGrad(texto,z,du*vec2(44./letreiro.z,88./letreiro.z),dv*vec2(44./letreiro.z,88./letreiro.z)).r; float bri=smoothstep(-.08,.0,letreiro.w*1.2-z.x-.02)*(1.+2.5*smoothstep(.10,.0,abs(letreiro.w*1.2-z.x-.05))); cor=mix(cor,cor*.35,T*.8*min(1.,bri)); cor+=cor_letreiro*T*bri; } }
  float fres=pow(1.-max(dot(n,-d),0.),3.); float dia=smoothstep(-.12,.35,dot(n,sol))*amanhecer;
  cor+=vec3(.024,.066,.17)*fres*(.5+.7*plano)+vec3(.30,.52,1.)*fres*dia*1.4+vec3(.10,.16,.26)*dia*terra*.5+vec3(.02,.05,.12)*dia;
  float nevoa=1.-exp(-max(s-.10,0.)*.33); cor=mix(cor,vec3(.006,.015,.040)*(.6+plano),nevoa*.45*(1.-fres*.3));
 } else { float alt2=max(rmin-1.,0.); vec3 nr=normalize(pr); float dia=smoothstep(-.35,.5,dot(nr,sol))*amanhecer;
  if(proximo>0.) cor+=vec3(.035,.10,.27)*exp(-alt2*70.)*.55+vec3(.22,.48,1.)*exp(-alt2*48.)*dia*1.5+vec3(1.,.5,.2)*exp(-alt2*150.)*pow(max(dot(nr,sol),0.),5.)*amanhecer*1.6;
  vec3 e=floor(d*340.); float k=hash(e); if(k>.9965){ vec3 f=fract(d*340.)-.5; cor+=vec3(.6,.75,1.)*smoothstep(.30,.0,length(f))*(k-.9965)*190.*smoothstep(.02,.1,alt2); } }
 if(nuvens>0.){ vec2 q=esfera(olho,d,1.0085); if(q.x>0.&&q.x<1e8){ vec3 n=normalize(olho+d*q.x); float f=fbm(n*9.+vec3(t*.006,0,2.)+fbm(n*17.)*.9); float D=smoothstep(.50,.86,f)*nuvens; float f2=fbm((n+lua*.006)*9.+vec3(t*.006,0,2.)+fbm((n+lua*.006)*17.)*.9);
   float luz=clamp(.55+(f-f2)*7.,.12,1.5); cor=mix(cor,vec3(.05,.073,.12)*luz*(1.+amanhecer*smoothstep(-.1,.5,dot(n,sol))*4.),D*.62); } }
 o=vec4(cor,1.);
}`;

// Fita: um arco de grande círculo (ou uma coluna de luz) com largura em pixels e luz só entre u0 e u1.
const VS_FITA = `#version 300 es
precision highp float;
layout(location=0) in vec3 A; layout(location=1) in vec3 B; layout(location=2) in vec4 q; layout(location=3) in vec4 cor; layout(location=4) in vec4 k;
uniform vec3 olho,F,R,U; uniform vec2 c; uniform float foco; out vec2 vu; out vec4 vc; flat out vec4 vk; const float S=40.;
vec3 ponto(float u){ if(k.y>.5) return A*(1.+q.x*u); float w=acos(clamp(dot(A,B),-1.,1.)); vec3 p=(sin((1.-u)*w)*A+sin(u*w)*B)/sin(w); float a=4.*u*(1.-u); return (p+normalize(cross(A,B))*k.x*a)*(1.0012+q.x*a); }
vec3 tela(vec3 p){ vec3 d=p-olho; float z=dot(d,F); return vec3(c.x+foco*dot(d,R)/z,c.y-foco*dot(d,U)/z,z); }
void main(){ int i=gl_VertexID/2; float l=float(gl_VertexID&1)*2.-1.; float u=mix(q.y,q.z,float(i)/S); vec3 p=ponto(u); vec3 a=tela(ponto(max(u-.012,0.))),b=tela(ponto(min(u+.012,1.))),m=tela(p);
 vec2 tg=b.xy-a.xy; tg=length(tg)>1e-4?normalize(tg):vec2(1,0); vec2 s=m.xy+vec2(-tg.y,tg.x)*l*q.w*2.6;
 vec3 d=p-olho; float Ld=length(d); d/=Ld; float bb=dot(olho,d),qq=bb*bb-dot(olho,olho)+.998; float t0=-bb-sqrt(max(qq,0.)); float vis=(qq>0.&&t0>0.&&t0<Ld-.002)?0.:1.;
 vu=vec2(l*2.6,u); vc=vec4(cor.rgb,cor.a*vis); vk=vec4(q.y,q.z,k.z,k.w); gl_Position=m.z>0.01?vec4(s.x/540.-1.,1.-s.y/960.,0,1):vec4(2,2,2,1); }`;
const FS_FITA = `#version 300 es
precision highp float; in vec2 vu; in vec4 vc; flat in vec4 vk; out vec4 o;
void main(){ float x=abs(vu.x); float nucleo=smoothstep(1.,.35,x),halo=exp(-x*x*1.1)*.22; float cauda=mix(1.,smoothstep(vk.x,vk.y,vu.y),vk.z); float trac=vk.w>0.?smoothstep(.45,.55,abs(fract(vu.y*vk.w)-.5)*2.):1.;
 vec3 c=vc.rgb*(nucleo+halo)*cauda*trac*vc.a; c+=vec3(1.)*nucleo*smoothstep(.55,0.,x)*dot(vc.rgb,vec3(.33))*.35*cauda*trac*vc.a; o=vec4(c,0.); }`;
const VS_PONTO = `#version 300 es
precision highp float; layout(location=0) in vec3 P; layout(location=1) in vec4 cor; layout(location=2) in vec2 f;
uniform vec3 olho,F,R,U; uniform vec2 c; uniform float foco; out vec4 vc; flat out float forma;
void main(){ vec3 d=P-olho; float z=dot(d,F); vec2 s=vec2(c.x+foco*dot(d,R)/z,c.y-foco*dot(d,U)/z); float L=length(d); d/=L; float bb=dot(olho,d),qq=bb*bb-dot(olho,olho)+.998,t0=-bb-sqrt(max(qq,0.)); float vis=(z<.01||(qq>0.&&t0>0.&&t0<L-.002))?0.:1.;
 vc=vec4(cor.rgb,cor.a*vis); forma=f.y; gl_PointSize=clamp(f.x,1.,500.); gl_Position=vis>0.?vec4(s.x/540.-1.,1.-s.y/960.,0,1):vec4(2,2,2,1); }`;
const FS_PONTO = `#version 300 es
precision highp float; in vec4 vc; flat in float forma; out vec4 o;
void main(){ float r=length(gl_PointCoord-.5)*2.; float a=forma<.5?exp(-r*r*9.)*smoothstep(1.,.6,r)+smoothstep(.16,.08,r)*1.2:(forma<1.5?smoothstep(.10,.0,abs(r-.86))*.9:exp(-r*r*5.)*smoothstep(1.,.5,r)); o=vec4(vc.rgb*a*vc.a,0.); }`;

const FS_COPIA = `#version 300 es
precision highp float; uniform sampler2D a; uniform float k; out vec4 o; void main(){ o=texelFetch(a,ivec2(gl_FragCoord.xy),0)*k; }`;
const FS_DESCE = `#version 300 es
precision highp float; uniform sampler2D a; uniform vec2 px; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*px; vec2 h=px*.5; o=.25*(texture(a,u+h*vec2(-1,-1))+texture(a,u+h*vec2(1,-1))+texture(a,u+h*vec2(-1,1))+texture(a,u+h*vec2(1,1))); o=min(o,vec4(12.)); }`;
const FS_SOBE = `#version 300 es
precision highp float; uniform sampler2D a; uniform vec2 px,tx; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*px; vec4 s=vec4(0); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) s+=texture(a,u+vec2(i,j)*tx)*(i==0?2.:1.)*(j==0?2.:1.)/16.; o=s; }`;
const FS_FILME = `#version 300 es
precision highp float; uniform sampler2D a,b; uniform float t,flash,brilho; uniform vec3 cor_flash; out vec4 o;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec2 u=gl_FragCoord.xy/vec2(1080.,1920.); vec2 q=u-.5; float r2=dot(q*vec2(.8,1.),q*vec2(.8,1.)); vec2 ca=q*r2*.010;
 vec3 x=vec3(texture(a,u-ca).r,texture(a,u).g,texture(a,u+ca).b); x+=texture(b,u).rgb*brilho; x+=cor_flash*flash*exp(-dot((u-vec2(.5,.52))*vec2(1.,1.6),(u-vec2(.5,.52))*vec2(1.,1.6))*9.); x*=1.-smoothstep(.16,.62,r2)*.72;
 x=aces(x*1.06); x=pow(x,vec3(1./2.2)); float g=h(gl_FragCoord.xy+floor(t*30.)*vec2(37.,91.))-.5; x+=g*.009*(1.-.5*dot(x,vec3(.33))); o=vec4(x,1.); }`;

export async function criarMapa(base) {
  const W = 1080, H = 1920, tela = document.createElement("canvas"); tela.width = W; tela.height = H;
  const gl = tela.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error("este Chrome não abriu o WebGL2");
  gl.getExtension("EXT_color_buffer_float"); gl.getExtension("OES_texture_float_linear"); const an = gl.getExtension("EXT_texture_filter_anisotropic");
  const programa = (vs, fs) => {
    const p = gl.createProgram();
    for (const [tipo, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const loc = {}; return { p, u: (n) => (loc[n] ??= gl.getUniformLocation(p, n)) };
  };
  const P = { globo: programa(VS_TELA, FS_GLOBO), fita: programa(VS_FITA, FS_FITA), ponto: programa(VS_PONTO, FS_PONTO), copia: programa(VS_TELA, FS_COPIA), desce: programa(VS_TELA, FS_DESCE), sobe: programa(VS_TELA, FS_SOBE), filme: programa(VS_TELA, FS_FILME) };
  const abrir = async (n) => createImageBitmap(await (await fetch(base + n)).blob(), { colorSpaceConversion: "none" });
  const textura = (img, interno, formato) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, interno, formato, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  };
  const [iL, iR, iG, contornos] = await Promise.all([abrir("mapa/luzes.jpg"), abrir("mapa/relevo.jpg"), abrir("mapa/globo.jpg"), fetch(base + "mapa/contornos.json").then((r) => r.json())]);
  const T = { luzes: textura(iL, gl.R8, gl.RED), relevo: textura(iR, gl.RGB8, gl.RGB), globo: textura(iG, gl.RGB8, gl.RGB) };
  // altura no processador, para assentar rótulos e contornos no relevo
  const cR = new OffscreenCanvas(640, 640), gR = cR.getContext("2d"); gR.drawImage(iR, 0, 0, 640, 640); const pR = gR.getImageData(0, 0, 640, 640).data;
  const altura = (lat, lon) => { const x = clamp(Math.round((lon + 76) / 44 * 640), 0, 639), y = clamp(Math.round((8 - lat) / 44 * 640), 0, 639), h = pR[(y * 640 + x) * 4 + 2] / 255; return h * h * ALT_MAX / 1000 / RAIO_KM * EXAGERO; };
  // máscara: R = dentro do Brasil, G = halo do contorno
  const M = 4096, cM = new OffscreenCanvas(M, M), g = cM.getContext("2d"), cam = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"]((x + 76) / 44 * M, (8 - y) / 44 * M)); };
  g.fillStyle = "#000"; g.fillRect(0, 0, M, M); g.globalCompositeOperation = "lighter";
  g.filter = "blur(3px)"; g.fillStyle = "#f00"; for (const p of contornos.brasil) { cam(p); g.closePath(); g.fill(); }
  g.filter = "blur(26px)"; g.strokeStyle = "#0f0"; g.lineWidth = 26; g.lineJoin = "round"; for (const p of contornos.brasil) { cam(p); g.closePath(); g.stroke(); }
  T.mascara = textura(cM, gl.RGBA8, gl.RGBA);
  const no3d = (l) => l.map(([lon, lat]) => { const d = dir(lat, lon), k = 1.0005 + altura(lat, lon); return [d[0] * k, d[1] * k, d[2] * k]; });
  const linhas = { brasil: contornos.brasil.map(no3d), divisas: contornos.divisas.map(no3d) };
  const cT = new OffscreenCanvas(2048, 1024), gT = cT.getContext("2d");
  T.texto = textura(cT, gl.RGBA8, gl.RGBA);
  const letreiro = (linhas) => { gT.fillStyle = "#000"; gT.fillRect(0, 0, 2048, 1024); gT.textAlign = "center"; gT.textBaseline = "alphabetic"; gT.fillStyle = "#fff"; for (const [txt, y, fonte, espaco] of linhas) { gT.font = fonte; gT.letterSpacing = espaco; gT.fillText(txt, 1024, y, 2030); } gl.bindTexture(gl.TEXTURE_2D, T.texto); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cT); gl.generateMipmap(gl.TEXTURE_2D); };

  const alvo = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  const cena = alvo(W, H), soma2 = alvo(W, H), piramide = [1, 2, 3, 4, 5, 6].map((i) => alvo(W >> i, H >> i));
  const vazio = gl.createVertexArray(), vFita = gl.createVertexArray(), bFita = gl.createBuffer(), vPonto = gl.createVertexArray(), bPonto = gl.createBuffer();
  const ligar = (vao, buf, tams, div) => { gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); const tot = tams.reduce((a, b) => a + b, 0) * 4; let o = 0; tams.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, tot, o); gl.vertexAttribDivisor(i, div); o += n * 4; }); };
  ligar(vFita, bFita, [3, 3, 4, 4, 4], 1); ligar(vPonto, bPonto, [3, 4, 2], 0);
  const por = (pr, i, n, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(pr.u(n), i); };
  const paraTela = (a) => { gl.bindFramebuffer(gl.FRAMEBUFFER, a ? a.f : null); gl.viewport(0, 0, a ? a.w : W, a ? a.h : H); };
  const olhar = (pr, c) => { gl.useProgram(pr.p); gl.uniform3fv(pr.u("olho"), c.olho); gl.uniform3fv(pr.u("F"), c.f); gl.uniform3fv(pr.u("R"), c.r); gl.uniform3fv(pr.u("U"), c.u); gl.uniform2f(pr.u("c"), c.cx, c.cy); gl.uniform1f(pr.u("foco"), FOCO); };

  // sub: lista de subquadros { cam, fitas: Float32Array(18 por fita), pontos: Float32Array(9 por ponto), ...ambiente }
  function desenhar(sub, { t = 0, flash = 0, corFlash = [1, .3, .1], brilho = .55 } = {}) {
    gl.disable(gl.BLEND); paraTela(soma2); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    for (const s of sub) {
      paraTela(cena); gl.disable(gl.BLEND); gl.bindVertexArray(vazio); const G = P.globo; olhar(G, s.cam);
      gl.uniform3fv(G.u("lua"), s.lua); gl.uniform3fv(G.u("sol"), s.sol); gl.uniform1f(G.u("t"), t); gl.uniform1f(G.u("nuvens"), s.nuvens); gl.uniform1f(G.u("fronteira"), s.fronteira); gl.uniform1f(G.u("expo"), s.luz); gl.uniform1f(G.u("amanhecer"), s.amanhecer);
      gl.uniform4fv(G.u("letreiro"), s.letreiro ?? [0, 0, 1, 0]); gl.uniform3fv(G.u("cor_letreiro"), s.corLetreiro ?? [1, 1, 1]);
      por(G, 0, "luzes", T.luzes); por(G, 1, "relevo", T.relevo); por(G, 2, "mascara", T.mascara); por(G, 3, "globo", T.globo); por(G, 4, "texto", T.texto);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      if (s.fitas.length) { olhar(P.fita, s.cam); gl.bindVertexArray(vFita); gl.bindBuffer(gl.ARRAY_BUFFER, bFita); gl.bufferData(gl.ARRAY_BUFFER, s.fitas, gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 82, s.fitas.length / 18); }
      if (s.pontos.length) { olhar(P.ponto, s.cam); gl.bindVertexArray(vPonto); gl.bindBuffer(gl.ARRAY_BUFFER, bPonto); gl.bufferData(gl.ARRAY_BUFFER, s.pontos, gl.STREAM_DRAW); gl.drawArrays(gl.POINTS, 0, s.pontos.length / 9); }
      paraTela(soma2); gl.bindVertexArray(vazio); gl.useProgram(P.copia.p); por(P.copia, 0, "a", cena.t); gl.uniform1f(P.copia.u("k"), 1 / sub.length); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND); gl.bindVertexArray(vazio); gl.useProgram(P.desce.p); let de = soma2;
    for (const a of piramide) { paraTela(a); por(P.desce, 0, "a", de.t); gl.uniform2f(P.desce.u("px"), 1 / a.w, 1 / a.h); gl.drawArrays(gl.TRIANGLES, 0, 3); de = a; }
    gl.useProgram(P.sobe.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = piramide.length - 2; i >= 0; i--) { const a = piramide[i], b = piramide[i + 1]; paraTela(a); por(P.sobe, 0, "a", b.t); gl.uniform2f(P.sobe.u("px"), 1 / a.w, 1 / a.h); gl.uniform2f(P.sobe.u("tx"), 1 / b.w, 1 / b.h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.disable(gl.BLEND); paraTela(null); gl.useProgram(P.filme.p); por(P.filme, 0, "a", soma2.t); por(P.filme, 1, "b", piramide[0].t); gl.uniform1f(P.filme.u("t"), t); gl.uniform1f(P.filme.u("flash"), flash); gl.uniform3fv(P.filme.u("cor_flash"), corFlash); gl.uniform1f(P.filme.u("brilho"), brilho / piramide.length); gl.drawArrays(gl.TRIANGLES, 0, 3);
    return tela;
  }
  return { desenhar, letreiro, altura, linhas };
}
// Uma fita e um ponto, no formato que os buffers esperam.
export const fita = (A, B, { h = 0.05, u0 = 0, u1 = 1, larg = 2, cor = [1, 1, 1], a = 1, curva = 0, coluna = 0, cauda = 0, tracos = 0 } = {}) => [...A, ...B, h, u0, u1, larg, ...cor, a, curva, coluna, cauda, tracos];
export const ponto = (P, tam, cor, a = 1, forma = 0) => [...P, ...cor, a, tam, forma];
export const noArco = (A, B, u, h, curva = 0) => { const p = slerp(A, B, u), a = 4 * u * (1 - u), n = curva ? norm(cruz(A, B)) : [0, 0, 0]; return esc(soma(p, n, curva * a), 1.0012 + h * a); };
export { soma, esc, norm, lerp };
