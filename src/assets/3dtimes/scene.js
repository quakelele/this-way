// Живая 3D-сцена: мечеть, небо, солнце, луна, звёзды, дождь, снег, ветер.
//
//   const scene = createScene(canvas);
//   scene.set(skyFromTimes(now, { fajr, sunrise, zuhr, asr, maghrib, isha }, new Date(), { lat, lng }));  // минуты от полуночи в выбранном городе
//   scene.set({ people: false });                                    // убрать людей с площади
//   scene.set({ weather: 'rain', wind: 8 });                         // clear | clouds | rain | snow, ветер в м/с (0-20)
//   scene.set({ blue: 1 });                                          // 0 небо в цветах сайта, 1 как в жизни
//   scene.start();  scene.stop();  scene.dispose();                  // dispose при уходе со страницы
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { sin, cos, PI, min, max, abs, sqrt, exp, acos } = Math;
const V3 = THREE.Vector3, C = (h) => new THREE.Color(h);
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/* ---------- небо по времени суток. phi: -1 Фаджр, 0 Восход, 1 Магриб, 2 Иша ---------- */
//  phi   зенит     середина  горизонт  сияние    солнце    солн. свет  рассеянный  ночь
const WARM = [
  [-1.0, '#140d09', '#2b1a10', '#5b2c0f', '#7a3606', '#8d7a68', 0.0, 0.30, 1.0],
  [-0.45, '#2b1a10', '#6d3410', '#c96f2c', '#e39a55', '#8d7a68', 0.0, 0.42, 0.85],
  [0.0, '#6b3a1c', '#b9672a', '#f0b05c', '#ffce80', '#ff9a4a', 2.6, 0.52, 0.22],
  [0.12, '#a8703f', '#d99a5c', '#fbdcae', '#ffe2b0', '#ffc27a', 4.2, 0.85, 0.0],
  [0.5, '#c08044', '#dfae78', '#fbeedc', '#fff3dc', '#ffe9cc', 4.3, 1.0, 0.0],
  [0.86, '#a0642f', '#d6924e', '#fbd49a', '#ffdca0', '#ffb765', 4.4, 0.85, 0.0],
  [0.985, '#5e2d12', '#a84c08', '#f0a050', '#ffbe6c', '#ff8436', 3.0, 0.50, 0.22],
  [1.45, '#24150d', '#5c2a0e', '#b85c1e', '#d98440', '#8d7a68', 0.0, 0.40, 0.95],
  [2.0, '#140d09', '#2b1a10', '#5b2c0f', '#7a3606', '#8d7a68', 0.0, 0.30, 1.0]];
const BLUE = [
  [-1.0, '#060a14', '#0c1524', '#1d2836', '#2d3440', '#8b9bb5', 0.0, 0.30, 1.0],
  [-0.45, '#13203a', '#3a4560', '#c98a5a', '#e8a566', '#8b9bb5', 0.0, 0.42, 0.85],
  [0.0, '#3a5478', '#93919c', '#f2b27a', '#ffcb86', '#ff9a4a', 2.6, 0.52, 0.22],
  [0.12, '#4a78ad', '#93b2cc', '#f3dfc4', '#ffe6bd', '#ffcf94', 4.2, 0.85, 0.0],
  [0.5, '#3f74b4', '#84aed4', '#dbe6ea', '#fff7e8', '#fff1dc', 4.3, 1.0, 0.0],
  [0.86, '#4b74a4', '#9db0be', '#f6d4a4', '#ffdca0', '#ffb765', 4.4, 0.85, 0.0],
  [0.985, '#33456a', '#8a6f7c', '#f0935a', '#ffb26a', '#ff8436', 3.0, 0.50, 0.22],
  [1.45, '#0d1628', '#2a3148', '#94573c', '#c07848', '#8b9bb5', 0.0, 0.40, 0.95],
  [2.0, '#060a14', '#0c1524', '#1d2836', '#2d3440', '#8b9bb5', 0.0, 0.30, 1.0]];
for (const T of [WARM, BLUE]) for (const r of T) for (let i = 1; i < 6; i++) r[i] = C(r[i]);
function sample(T, phi) {
  phi = clamp(phi, -1, 2);
  let i = 0; while (i < T.length - 2 && phi > T[i + 1][0]) i++;
  const a = T[i], b = T[i + 1], k = clamp((phi - a[0]) / (b[0] - a[0]));
  return a.map((x, j) => (j > 0 && j < 6 ? x.clone().lerp(b[j], k) : lerp(x, b[j], k)));
}
//                облачность  дождь  снег  сколько солнца  дымка
const WEATHER = {
  clear: { cover: 0.34, rain: 0, snow: 0, sun: 1, fog: 0.0016, grey: 0 },
  clouds: { cover: 0.72, rain: 0, snow: 0, sun: 0.42, fog: 0.0020, grey: 0.4 },
  rain: { cover: 0.98, rain: 1, snow: 0, sun: 0.07, fog: 0.0034, grey: 0.82 },
  snow: { cover: 0.94, rain: 0, snow: 1, sun: 0.12, fog: 0.0040, grey: 0.7 }
};

/* ---------- общие куски шейдеров ---------- */
const NOISE = `
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float fb3(vec2 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*vn(p);p=p*2.03+3.1;a*=.5;}return s;}
`;
const U = { // общие для всех материалов
  uT: { value: 0 }, uWT: { value: 0 }, uW: { value: 0.3 }, uSnow: { value: 0 }, uWet: { value: 0.2 }, uNight: { value: 0 }, uRain: { value: 0 }
};
const SWAY = `uniform float uT,uWT,uW;
vec3 sway(vec3 p,float h,float ph){float g=.55+.45*sin(uWT*.55-p.x*.06+ph);float o=sin(uWT*1.7+ph+p.z*.1)*.5+sin(uWT*2.9+ph*1.7)*.25;
 return vec3(1.,-.12*uW,.25)*h*h*(uW*uW*.55*g+(.02+uW*.22)*o);}`;

/* камень, купола, земля: снег ложится сверху, дождь темнит, ночью подсветка снизу */
function surface(mat, kind, vert) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec3 vWP;\n' + (vert ? vert.head : '') + s.vertexShader;
    if (vert) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', vert.normal).replace('#include <begin_vertex>', vert.pos);
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wq=instanceMatrix*wq;
      #endif
      vWP=(modelMatrix*wq).xyz;`);
    const K = {
      stone: `float n1=fbm(vWP.xy*.35+vWP.zz*.31),n2=fb3(vWP.xy*vec2(1.4,.25)+vWP.zz*1.3);
        float row=vWP.y/.62,ri=floor(row);float along=(abs(wn.x)>.7?vWP.z:vWP.x)/1.5+.5*mod(ri,2.);
        float fw=fwidth(row)+fwidth(along);float j=max(smoothstep(.43,.49,abs(row-ri-.5)),smoothstep(.46,.495,abs(fract(along)-.5)))*clamp(1.2-fw*2.5,0.,1.)*step(abs(wn.y),.6);
        diffuseColor.rgb*=(.74+.42*n1)*(1.-.26*j)*(.93+.14*h12(vec2(ri,floor(along))));diffuseColor.rgb*=1.-.28*smoothstep(.5,.8,n2);roughnessFactor*=.85+.3*n1;`,
      lead: `float n1=fb3(vWP.xy*.8+vWP.zz*.6);diffuseColor.rgb*=.7+.6*n1;roughnessFactor*=.8+.5*n1;`,
      ground: `float n1=fbm(vWP.xz*.07),n2=fbm(vWP.xz*.6);diffuseColor.rgb*=(.72+.5*n1)*(.84+.3*n2);`,
      leaf: `diffuseColor.rgb*=vT*(.8+.4*h12(floor(vWP.xz*1.3)));`, plain: ``, folk: ``, flag: ``,
      person: `diffuseColor.rgb=vC<.5?diffuseColor.rgb:vC<1.5?mix(vec3(.40,.21,.10),vec3(.58,.35,.20),vH):(vH<.72?vec3(.88,.84,.76):vec3(.07,.045,.03));`
    }[kind];
    const flood = {
      stone: `float fl=0.;float ax=abs(vWP.x),fr=max(0.,wn.z);
        if(ax<29.&&vWP.z>30.6&&vWP.y<10.4){float dx=abs(mod(vWP.x,8.)-4.);float cw=.55+.26*vWP.y;fl+=(1.15*exp(-dx*dx/(cw*cw))*exp(-vWP.y/8.)+.16)*(.25+.75*fr);}
        if(ax<6.5&&vWP.z>30.&&vWP.y<16.)fl+=.55*exp(-abs(vWP.y-3.)/9.)*(.3+.7*fr);
        if(ax<22.5&&vWP.y>9.8&&vWP.y<16.&&vWP.z<24.){float dx=abs(mod(vWP.x+2.7,5.4)-2.7);float q=vWP.y-9.8;float cw=.5+.34*q;fl+=(1.0*exp(-dx*dx/(cw*cw))*exp(-q/5.)+.14)*fr;}
        if(vWP.y>13.&&ax<26.&&vWP.z<26.)fl+=.10+.62*exp(-abs(vWP.y-19.5)/3.2)*max(0.,.5+wn.z*.6);
        if(vWP.z>38.)fl+=.42*exp(-vWP.y/7.);
        if(ax>30.&&vWP.y<9.&&vWP.z>17.5&&vWP.z<30.){float dx=abs(mod(vWP.x+(vWP.x>0.?-36.3:36.3)+3.3,6.6)-3.3);float cw=.5+.3*vWP.y;fl+=(.8*exp(-dx*dx/(cw*cw))*exp(-vWP.y/5.)+.08)*fr;}
        if(ax>24.&&vWP.y>8.&&vWP.z<30.){float a=vWP.y<25.?vWP.y-8.:vWP.y<34.5?vWP.y-25.4:vWP.y-34.9;fl+=(.95*exp(-max(a,0.)/4.6)+.13)*(.45+.55*max(0.,wn.z+.25));}
        if((ax<28.&&vWP.z>22.2&&vWP.z<31.2&&vWP.y<9.)||(ax>30.&&vWP.z>12.&&vWP.z<18.4&&vWP.y<6.7)){fl=.95*(1.-.055*vWP.y);fc=vec3(1.,.50,.18);}`,
      lead: `float fl=.05;float ax=abs(vWP.x),sd=.35+.65*max(0.,wn.z+.35);if(vWP.y>23.4&&length(vWP.xz)<13.)fl+=.95*exp(-(vWP.y-23.4)/3.6)*sd;else if(vWP.y>15.&&vWP.y<25.&&ax<26.)fl+=.60*exp(-(vWP.y-15.2)/3.)*sd;else if(vWP.z>38.)fl+=.25*sd;else if(vWP.z>21.&&vWP.y<15.)fl+=.75*exp(-(vWP.y-10.5)/1.5)*sd;else if(vWP.y<11.)fl+=.6*exp(-(vWP.y-7.6)/1.3)*sd;else if(ax>24.)fl+=.6*exp(-(vWP.y-41.)/4.);fl*=1.25;`,
      ground: `float fl=.30*exp(-abs(vWP.z-33.)/9.)*(abs(vWP.x)<34.?1.:.5);for(int i=0;i<5;i++){float z=40.+float(i)*13.;for(int k=0;k<2;k++){vec2 q=vWP.xz-vec2(k==0?-17.:17.,z);fl+=.62*exp(-dot(q,q)/26.);}}`,
      person: `float fl=.13+.34*exp(-abs(vWP.z-36.)/12.);for(int i=0;i<5;i++){float z=40.+float(i)*13.;for(int k=0;k<2;k++){vec2 q=vWP.xz-vec2(k==0?-17.:17.,z);fl+=.8*exp(-dot(q,q)/60.);}}`, flag: `float fl=.52;fc=vec3(1.,.78,.52);`, folk: `float fl=.10+.30*exp(-abs(vWP.z-33.)/12.);for(int i=0;i<5;i++){float z=40.+float(i)*13.;for(int k=0;k<2;k++){vec2 q=vWP.xz-vec2(k==0?-17.:17.,z);fl+=.75*exp(-dot(q,q)/60.);}}`, leaf: `float fl=.05;for(int i=0;i<5;i++){float z=40.+float(i)*13.;for(int k=0;k<2;k++){vec3 q=vWP-vec3(k==0?-17.:17.,4.6,z);fl+=1.5*exp(-dot(q,q)/85.);}}fl+=.5*exp(-abs(vWP.z-24.)/14.)*exp(-vWP.y/10.);`, plain: `float fl=.12;`
    }[kind];
    if (kind === 'flag') s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec2 fu=vMapUv;if(!gl_FrontFacing)fu.x=1.-fu.x;diffuseColor*=texture2D(map,fu);'); // надпись не зеркалится с обратной стороны
    s.fragmentShader = (kind === 'person' ? 'varying float vC,vH;' : kind === 'leaf' ? 'varying vec3 vT;' : '') + 'varying vec3 vWP;uniform float uSnow,uWet,uNight;\n' + NOISE + s.fragmentShader
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 wn=inverseTransformDirection(normal,viewMatrix);
        ${K}
        float wet=uWet*${kind === 'leaf' ? '.4' : kind === 'ground' ? '1.' : '.7'};
        diffuseColor.rgb*=1.-.38*wet;roughnessFactor=mix(roughnessFactor,roughnessFactor*.45,wet);
        float sn=smoothstep(.28,.72,${kind === 'leaf' ? 'wn.y*.8+.25' : 'wn.y'}+(fb3(vWP.xz*1.7+vWP.y)-.45)*.55)*smoothstep(0.,1.,uSnow*1.5-.5*fb3(vWP.xz*.5));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.87,.83),sn*${kind === 'leaf' ? '.75' : '.95'});roughnessFactor=mix(roughnessFactor,.92,sn);metalnessFactor*=1.-sn;
        vec3 fc=vec3(1.,.66,.36);
        ${flood}
        totalEmissiveRadiance+=diffuseColor.rgb*fc*fl*uNight*2.0;`);
  };
  mat.customProgramCacheKey = () => kind + (vert ? vert.key : '');
  return mat;
}

/* ---------- текстуры, рисуются кодом ---------- */
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t;
}
function star8(g, x, y, r, k = 0.72) { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * PI / 8 + PI / 8, q = i % 2 ? r : r * k; g[i ? 'lineTo' : 'moveTo'](x + cos(a) * q, y + sin(a) * q); } g.closePath(); }
function girih(g, s, x, y, line, w) { // восьмиконечные звёзды и кресты
  g.strokeStyle = line; g.lineWidth = w; g.lineJoin = 'round';
  for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) { star8(g, x + a * s, y + b * s, s * 0.36); g.stroke(); star8(g, x + a * s, y + b * s, s * 0.17); g.stroke(); }
  g.beginPath(); for (const [a, b, c, d] of [[0.36, 0, 0.64, 0], [0, 0.36, 0, 0.64], [0.36, 1, 0.64, 1], [1, 0.36, 1, 0.64]]) { g.moveTo(x + a * s, y + b * s); g.lineTo(x + c * s, y + d * s); } g.stroke();
}
const paving = () => canvasTex(1024, 1024, (g, w) => {
  g.fillStyle = '#b39a7c'; g.fillRect(0, 0, w, w);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const k = 150 + rnd() * 34; g.fillStyle = `rgb(${k + 18},${k},${k - 26})`; g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,240,215' : '60,42,26'},${rnd() * 0.10})`; g.fillRect(rnd() * w, rnd() * w, 1 + rnd() * 3, 1 + rnd() * 3); }
  g.globalAlpha = 0.55; girih(g, w, 0, 0, '#7a5231', 9); g.globalAlpha = 1;
}, true);
const panel = () => canvasTex(512, 512, (g, w) => { g.fillStyle = '#d8b88c'; g.fillRect(0, 0, w, w); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) girih(g, w / 2, i * w / 2, j * w / 2, '#8a4a1c', 7); }, true);
const lattice = () => canvasTex(256, 256, (g, w) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, w); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) girih(g, w / 2, i * w / 2, j * w / 2, '#1a0d05', 9); }, true);
const seams = () => canvasTex(512, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const x = i * 64; const q = g.createLinearGradient(x, 0, x + 64, 0); q.addColorStop(0, '#8a8580'); q.addColorStop(0.12, '#ffffff'); q.addColorStop(0.85, '#dcd8d4'); q.addColorStop(1, '#8a8580'); g.fillStyle = q; g.fillRect(x, 0, 64, h); } }, true);
const leafTex = (cyp) => canvasTex(256, 256, (g, w) => {
  for (let i = 0; i < (cyp ? 170 : 74); i++) {
    const a = rnd() * 6.28, r = sqrt(rnd()) * w * 0.40, k = 0.65 + rnd() * 0.6; g.save(); g.translate(w / 2 + cos(a) * r, w / 2 + sin(a) * r); g.rotate(cyp ? -1.57 + (rnd() - 0.5) * 1.2 : rnd() * 6.28);
    g.fillStyle = cyp ? `rgb(${70 * k},${72 * k},${38 * k})` : `rgb(${112 * k},${104 * k},${46 * k})`; g.beginPath(); g.ellipse(0, 0, cyp ? 17 : 19, cyp ? 3.4 : 8.5, 0, 0, 7); g.fill(); g.restore();
  }
});
// шахада для флага контурами (шрифт Amiri Bold): لا إله / إلا الله / محمد / رسول الله, читается сверху вниз
const WORDS = [["M323 -127Q358 -37 411 -31Q439 -28 445 7Q448 24 448 42Q448 59 443 76Q434 110 413 110Q298 110 261 -68Q252 -49 244 -35Q236 -21 230 -11Q216 13 190 14Q95 23 66 -1Q36 -26 50 -62Q66 -106 77 -133Q88 -160 93 -170Q117 -197 148 -220Q178 -244 215 -263L210 -292Q206 -318 212 -329L238 -375Q258 -412 270 -349Q288 -262 302 -206Q315 -151 323 -127ZM234 -193Q220 -189 204 -183Q188 -177 171 -166Q154 -156 141 -143Q128 -130 120 -114Q162 -87 233 -111Q245 -116 245 -140ZM348 -683Q354 -706 372 -705Q391 -703 398 -686Q413 -647 440 -625Q461 -607 444 -580Q440 -573 436 -565Q431 -557 426 -550Q429 -526 456 -400Q484 -271 491 -200Q495 -164 496 -128Q498 -91 496 -54Q488 99 414 110Q373 116 362 78Q346 22 377 -17Q389 -31 397 -31Q402 -31 406 -31Q411 -31 415 -30Q418 -29 421 -30Q424 -30 427 -30Q430 -30 432 -30Q438 -54 427 -130Q422 -168 410 -234Q397 -300 378 -395Q359 -490 348 -542Q337 -595 334 -604Q331 -613 332 -624Q333 -634 337 -647Q341 -660 344 -669Q347 -678 348 -683ZM644 -692Q664 -735 670 -672L694 -428Q724 -100 680 -15Q670 3 661 0Q651 -3 652 -48Q653 -86 644 -174Q635 -261 617 -396L596 -562Q593 -583 602 -603ZM781 242Q728 252 705 260Q682 268 622 294Q604 302 594 287Q580 264 624 234Q595 216 590 193Q582 149 626 89Q670 28 721 33Q758 36 755 72Q754 90 750 102Q745 115 740 123Q728 140 725 142Q711 152 700 137Q689 121 674 120Q658 119 650 128Q643 137 650 144Q681 173 743 175Q754 175 773 171Q784 169 791 168Q798 166 803 166Q813 166 820 176Q825 185 822 194Q801 237 781 242ZM1112 -65Q1249 -53 1303 -62Q1267 -223 1029 -506L1015 -481Q999 -453 968 -486L899 -560Q880 -581 884 -611L897 -698Q907 -764 984 -681Q1100 -556 1204 -399Q1276 -290 1314 -201Q1352 -112 1357 -43Q1360 25 1316 37Q1268 49 1216 51Q1163 53 1107 44Q1086 39 1081 27Q1065 -22 1084 -50Q1096 -66 1112 -65ZM1242 -43Q1208 -11 1170 -9Q1133 -8 1133 -34Q1133 -45 1175 -70Q1380 -188 1343 -630Q1341 -652 1343 -666Q1345 -681 1349 -688L1377 -732Q1382 -742 1390 -740Q1401 -738 1405 -726Q1415 -696 1424 -677Q1432 -658 1438 -650Q1454 -631 1433 -607L1410 -583Q1412 -527 1405 -462Q1398 -398 1384 -326Q1349 -147 1242 -43Z",[46,-740,1445,297]],["M361 -121Q387 -119 394 -87Q398 -71 398 -55Q399 -39 395 -22Q388 10 363 13Q277 22 248 -67Q225 -38 207 -35Q112 -18 63 -54Q38 -73 50 -108Q69 -169 119 -211Q144 -232 170 -246Q196 -260 223 -268L222 -305Q222 -320 239 -355Q248 -374 254 -386Q261 -397 265 -403Q272 -415 285 -410Q298 -405 299 -398Q300 -394 300 -391Q300 -388 300 -387V-381Q300 -380 300 -378Q301 -375 301 -372Q301 -369 301 -352Q301 -334 302 -304Q303 -274 305 -246Q307 -219 310 -193Q316 -140 335 -127Q344 -121 361 -121ZM227 -190Q186 -175 163 -157Q172 -156 182 -155Q191 -154 201 -155Q212 -156 219 -157Q226 -158 230 -160Q229 -171 227 -190ZM598 -129Q625 -125 633 -90Q640 -57 634 -27Q628 4 621 8Q617 10 613 12Q609 14 606 14Q558 15 530 -11Q517 -24 504 -38Q492 -53 481 -70Q457 -19 431 -4Q405 12 363 13Q332 14 316 -20Q300 -55 310 -87Q321 -121 362 -121Q422 -121 441 -158Q440 -163 438 -174Q436 -184 434 -198L413 -311Q406 -346 402 -370Q397 -395 395 -409Q391 -437 401 -452L431 -498Q436 -505 445 -509Q465 -515 473 -483Q474 -479 478 -460Q481 -440 486 -407Q501 -307 514 -248Q528 -190 539 -171Q561 -134 598 -129ZM510 -769Q515 -796 531 -795Q550 -793 551 -773Q551 -772 550 -771Q550 -770 550 -768Q547 -715 530 -676Q509 -630 469 -627Q446 -626 425 -647Q418 -637 410 -628Q401 -620 390 -615Q361 -601 336 -611Q273 -638 319 -760Q328 -782 346 -776Q347 -776 348 -776Q348 -775 349 -775Q365 -767 359 -745Q358 -740 356 -735Q355 -730 354 -725Q349 -693 368 -690Q394 -687 412 -737Q414 -744 416 -751Q419 -758 421 -766Q427 -786 443 -785H444Q461 -781 459 -767V-764Q458 -760 458 -756Q457 -751 457 -747Q457 -722 473 -719H477Q501 -719 508 -757Q509 -760 510 -763Q510 -766 510 -769ZM333 -1085Q343 -1112 364 -1087Q460 -980 430 -813Q427 -798 417 -797Q398 -794 396 -813Q382 -916 320 -992Q309 -1006 314 -1021ZM626 -480 676 -245Q681 -218 684 -200Q688 -181 689 -170Q690 -159 690 -146Q690 -133 688 -119Q674 14 604 14Q563 13 540 -37Q517 -87 539 -113Q560 -138 593 -130Q604 -127 614 -129Q612 -145 606 -176Q599 -206 588 -252Q577 -298 568 -338Q559 -379 553 -413Q549 -446 583 -495Q590 -505 599 -507Q620 -510 626 -480ZM836 -692Q856 -735 862 -672L886 -428Q916 -100 872 -15Q862 3 853 0Q843 -3 844 -48Q845 -86 836 -174Q827 -261 809 -396L788 -562Q785 -583 794 -603ZM1304 -65Q1441 -53 1495 -62Q1459 -223 1221 -506L1207 -481Q1191 -453 1160 -486L1091 -560Q1072 -581 1076 -611L1089 -698Q1099 -764 1176 -681Q1292 -556 1396 -399Q1468 -290 1506 -201Q1544 -112 1549 -43Q1552 25 1508 37Q1460 49 1408 51Q1355 53 1299 44Q1278 39 1273 27Q1257 -22 1276 -50Q1288 -66 1304 -65ZM1434 -43Q1400 -11 1362 -9Q1325 -8 1325 -34Q1325 -45 1367 -70Q1572 -188 1535 -630Q1533 -652 1535 -666Q1537 -681 1541 -688L1569 -732Q1574 -742 1582 -740Q1593 -738 1597 -726Q1607 -696 1616 -677Q1624 -658 1630 -650Q1646 -631 1625 -607L1602 -583Q1604 -527 1597 -462Q1590 -398 1576 -326Q1541 -147 1434 -43ZM1768 -692Q1788 -735 1794 -672L1818 -428Q1848 -100 1804 -15Q1794 3 1785 0Q1775 -3 1776 -48Q1777 -86 1768 -174Q1759 -261 1741 -396L1720 -562Q1717 -583 1726 -603ZM1905 242Q1852 252 1829 260Q1806 268 1746 294Q1728 302 1718 287Q1704 264 1748 234Q1719 216 1714 193Q1706 149 1750 89Q1794 28 1845 33Q1882 36 1879 72Q1878 90 1874 102Q1869 115 1864 123Q1852 140 1849 142Q1835 152 1824 137Q1813 121 1798 120Q1782 119 1774 128Q1767 137 1774 144Q1805 173 1867 175Q1878 175 1897 171Q1908 169 1915 168Q1922 166 1927 166Q1937 166 1944 176Q1949 185 1946 194Q1925 237 1905 242Z",[46,-1099,1947,297]],["M504 -69Q511 -41 504 -17Q493 15 471 15Q394 13 368 -119Q336 -43 292 -23Q271 -13 238 -9Q205 -5 160 -5Q23 -5 78 -156Q84 -172 95 -172Q104 -172 112 -153Q119 -135 135 -132Q229 -117 302 -145Q341 -160 349 -189Q349 -194 346 -220Q343 -247 336 -293Q323 -385 321 -406Q320 -426 330 -451L353 -502Q359 -516 370 -516Q380 -516 382 -500Q397 -378 409 -299Q421 -220 431 -183Q450 -110 471 -104Q497 -96 504 -69ZM742 -19Q699 -22 654 -36Q610 -51 566 -78Q524 15 471 15Q446 15 437 -18Q419 -87 452 -101Q460 -105 471 -105Q515 -105 540 -130Q557 -170 575 -197Q593 -224 611 -238Q623 -247 652 -250Q717 -258 756 -208Q802 -150 793 -106Q784 -65 766 -42Q748 -19 742 -19ZM691 -168Q633 -204 609 -168Q676 -130 733 -125Q724 -147 691 -168ZM567 -332Q593 -404 613 -419Q652 -447 791 -398Q850 -377 896 -362Q945 -346 1008 -336Q1071 -325 1148 -318Q1171 -316 1177 -305Q1182 -297 1178 -285Q1177 -282 1175 -278L1135 -212Q1125 -198 1103 -202Q879 -238 753 -202Q629 -166 602 -218L596 -229L607 -236Q653 -266 758 -283Q742 -289 724 -294Q707 -298 688 -302Q669 -306 644 -307Q619 -308 587 -306Q574 -304 569 -315Q565 -324 567 -332ZM969 -457Q889 -455 812 -432Q736 -408 663 -364Q635 -348 619 -351Q590 -357 599 -403Q602 -413 609 -418Q709 -489 874 -534L867 -545Q854 -566 863 -587Q877 -616 889 -637Q901 -658 912 -670Q929 -688 949 -682L955 -679Q1032 -639 1065 -605Q1081 -589 1072 -561Q1067 -547 1054 -526Q1041 -504 1020 -477Q1006 -459 969 -457Z",[62,-684,1180,15]],["M361 -121Q387 -119 394 -87Q398 -71 398 -55Q399 -39 395 -22Q388 10 363 13Q277 22 248 -67Q225 -38 207 -35Q112 -18 63 -54Q38 -73 50 -108Q69 -169 119 -211Q144 -232 170 -246Q196 -260 223 -268L222 -305Q222 -320 239 -355Q248 -374 254 -386Q261 -397 265 -403Q272 -415 285 -410Q298 -405 299 -398Q300 -394 300 -391Q300 -388 300 -387V-381Q300 -380 300 -378Q301 -375 301 -372Q301 -369 301 -352Q301 -334 302 -304Q303 -274 305 -246Q307 -219 310 -193Q316 -140 335 -127Q344 -121 361 -121ZM227 -190Q186 -175 163 -157Q172 -156 182 -155Q191 -154 201 -155Q212 -156 219 -157Q226 -158 230 -160Q229 -171 227 -190ZM598 -129Q625 -125 633 -90Q640 -57 634 -27Q628 4 621 8Q617 10 613 12Q609 14 606 14Q558 15 530 -11Q517 -24 504 -38Q492 -53 481 -70Q457 -19 431 -4Q405 12 363 13Q332 14 316 -20Q300 -55 310 -87Q321 -121 362 -121Q422 -121 441 -158Q440 -163 438 -174Q436 -184 434 -198L413 -311Q406 -346 402 -370Q397 -395 395 -409Q391 -437 401 -452L431 -498Q436 -505 445 -509Q465 -515 473 -483Q474 -479 478 -460Q481 -440 486 -407Q501 -307 514 -248Q528 -190 539 -171Q561 -134 598 -129ZM510 -769Q515 -796 531 -795Q550 -793 551 -773Q551 -772 550 -771Q550 -770 550 -768Q547 -715 530 -676Q509 -630 469 -627Q446 -626 425 -647Q418 -637 410 -628Q401 -620 390 -615Q361 -601 336 -611Q273 -638 319 -760Q328 -782 346 -776Q347 -776 348 -776Q348 -775 349 -775Q365 -767 359 -745Q358 -740 356 -735Q355 -730 354 -725Q349 -693 368 -690Q394 -687 412 -737Q414 -744 416 -751Q419 -758 421 -766Q427 -786 443 -785H444Q461 -781 459 -767V-764Q458 -760 458 -756Q457 -751 457 -747Q457 -722 473 -719H477Q501 -719 508 -757Q509 -760 510 -763Q510 -766 510 -769ZM333 -1085Q343 -1112 364 -1087Q460 -980 430 -813Q427 -798 417 -797Q398 -794 396 -813Q382 -916 320 -992Q309 -1006 314 -1021ZM626 -480 676 -245Q681 -218 684 -200Q688 -181 689 -170Q690 -159 690 -146Q690 -133 688 -119Q674 14 604 14Q563 13 540 -37Q517 -87 539 -113Q560 -138 593 -130Q604 -127 614 -129Q612 -145 606 -176Q599 -206 588 -252Q577 -298 568 -338Q559 -379 553 -413Q549 -446 583 -495Q590 -505 599 -507Q620 -510 626 -480ZM836 -692Q856 -735 862 -672L886 -428Q916 -100 872 -15Q862 3 853 0Q843 -3 844 -48Q845 -86 836 -174Q827 -261 809 -396L788 -562Q785 -583 794 -603ZM1467 -599Q1465 -613 1462 -628Q1460 -642 1457 -658Q1447 -683 1457 -704L1483 -754Q1496 -781 1511 -741Q1527 -698 1557 -674Q1578 -657 1561 -635L1536 -603Q1538 -569 1543 -524Q1548 -479 1555 -421Q1563 -363 1567 -318Q1571 -274 1573 -242Q1580 -136 1546 -52Q1522 4 1437 42Q1395 61 1357 70Q1319 80 1284 79Q1143 77 1103 -26Q1089 -63 1089 -104Q1089 -218 1160 -307Q1174 -325 1183 -316Q1192 -308 1181 -288Q1134 -203 1138 -160Q1149 -50 1316 -56Q1461 -61 1521 -134Q1508 -226 1500 -294Q1491 -362 1486 -407Q1482 -452 1477 -500Q1472 -548 1467 -599ZM1960 15Q1924 205 1772 273Q1727 293 1691 293Q1639 293 1556 223Q1541 211 1546 201Q1551 191 1571 199Q1660 230 1772 162Q1884 94 1917 10Q1842 7 1810 -13Q1771 -37 1784 -100Q1807 -199 1852 -227Q1901 -256 1934 -214Q1958 -183 1967 -106Q2003 -108 2008 -70Q2011 -44 2004 -16Q1997 13 1977 15ZM1907 -101Q1887 -143 1859 -142Q1843 -139 1835 -130Q1827 -120 1834 -112Q1850 -91 1903 -93Q1909 -93 1907 -101ZM2132 -207Q2164 -207 2137 -154Q2165 -132 2206 -132Q2273 -131 2318 -255Q2325 -273 2339 -269Q2354 -264 2351 -246L2342 -211Q2351 -204 2364 -198Q2376 -191 2391 -186Q2406 -181 2418 -179Q2431 -177 2440 -177Q2432 -208 2424 -222Q2416 -235 2427 -254L2457 -305Q2473 -321 2482 -280Q2496 -210 2481 -146Q2466 -82 2431 -60Q2427 -57 2416 -57Q2346 -54 2296 -97Q2258 -24 2197 -8Q2134 9 2071 -57Q2011 15 1975 15Q1955 15 1947 -18Q1943 -36 1941 -51Q1937 -101 1974 -105Q2073 -115 2116 -193Q2124 -207 2132 -207ZM2780 -295Q2782 -304 2787 -306Q2798 -309 2819 -283Q2835 -264 2849 -236Q2863 -208 2873 -170Q2920 -2 2813 136Q2751 216 2661 240Q2628 249 2605 238Q2561 219 2526 204Q2492 188 2467 176Q2451 167 2456 156Q2462 144 2478 148Q2546 168 2586 158Q2629 147 2696 107Q2814 36 2839 -31Q2840 -33 2840 -37Q2831 -84 2755 -163Q2748 -170 2751 -182Z",[46,-1099,2887,293]]];
const flagTex = () => canvasTex(640, 960, (g, w, h) => {
  g.fillStyle = '#fffefb'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c98a45'; g.lineWidth = 9; g.strokeRect(34, 34, w - 68, h - 68); g.lineWidth = 3; g.strokeRect(52, 52, w - 104, h - 104);
  // одно перо на все строки
  const k = min(...WORDS.map(([, [x0, y0, x1, y1]]) => min(480 / (x1 - x0), 212 / (y1 - y0))));
  g.fillStyle = g.strokeStyle = '#7d420a'; g.lineWidth = 7; g.lineJoin = 'round'; WORDS.forEach(([d, [x0, y0, x1, y1]], i) => { g.save(); g.translate(w / 2, 165 + i * 210); g.scale(k, k); g.translate(-(x0 + x1) / 2, -(y0 + y1) / 2); const p = new Path2D(d); g.fill(p); g.stroke(p); g.restore(); });
});

/* ---------- геометрия ---------- */
function build(scene) {
  const parts = {}; // материал -> список геометрий
  const put = (m, g, x = 0, y = 0, z = 0, ry = 0) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (ry) g.rotateY(ry); g.translate(x, y, z); (parts[m] ||= []).push(g); };
  const box = (m, w, h, d, x, y, z, ry) => put(m, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, ry);
  const cyl = (m, r1, r0, h, x, y, z, n = 24) => put(m, new THREE.CylinderGeometry(r1, r0, h, n), x, y + h / 2, z);
  const lathe = (m, pts, x, y, z, n = 48) => put(m, new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(max(p[0], 0.001), p[1])), n), x, y, z);
  const dome = (r, x, y, z, k = 0.12, n = 56) => { const p = [], R = r * (1 + k), top = sqrt(R * R - (r * k) ** 2); for (let i = 0; i <= 26; i++) { const h = top * sin(i / 26 * PI / 2); p.push([sqrt(max(0, R * R - h * h)) - r * k, h]); } p.reverse(); p.reverse(); const g = new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(max(q[0], 0.001), q[1])), n); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (r > 6 ? 5 : 3)); put('lead', g, x, y, z); finial(x, y + top, z, r > 10 ? 5 : r > 6 ? 2.8 : 1.5); };
  const crescent = (s) => { const sh = new THREE.Shape(); sh.absarc(0, 0, s, PI * 0.5 + 0.62, PI * 2.5 - 0.62, false); sh.absarc(0, s * 0.42, s * 0.82, PI * 0.5 + PI * 2 - 0.9 - PI * 2, PI * 0.5 + 0.9, true); return new THREE.ExtrudeGeometry(sh, { depth: s * 0.18, bevelEnabled: false, curveSegments: 20 }); };
  const finial = (x, y, z, h) => { lathe('gold', [[0.13 * h / 2, 0], [0.05 * h, 0.1 * h], [0.11 * h, 0.22 * h], [0.05 * h, 0.34 * h], [0.03 * h, 0.4 * h], [0.075 * h, 0.5 * h], [0.03 * h, 0.6 * h], [0.018 * h, 0.95 * h], [0, h]], x, y - 0.1, z, 16); put('gold', crescent(0.17 * h), x, y + h * 1.1, z - 0.015 * h); };
  // контур стены со стрельчатыми проёмами
  const notch = (sh, x, w, s) => { sh.lineTo(x - w, 0); sh.lineTo(x - w, s); sh.absarc(x + 0.5 * w, s, 1.5 * w, PI, acos(-1 / 3), true); sh.absarc(x - 0.5 * w, s, 1.5 * w, acos(1 / 3), 0, true); sh.lineTo(x + w, 0); };
  const wall = (m, x0, x1, h, arches, depth, x, y, z) => { const sh = new THREE.Shape(); sh.moveTo(x0, 0); for (const [ax, w, s] of arches) notch(sh, ax, w, s); sh.lineTo(x1, 0); sh.lineTo(x1, h); sh.lineTo(x0, h); sh.closePath(); put(m, new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 14 }), x, y, z); };
  const archPlane = (m, w, s, x, y, z, ry = 0) => { const sh = new THREE.Shape(); sh.moveTo(-w, 0); sh.lineTo(-w, s); sh.absarc(0.5 * w, s, 1.5 * w, PI, acos(-1 / 3), true); sh.absarc(-0.5 * w, s, 1.5 * w, acos(1 / 3), 0, true); sh.lineTo(w, 0); sh.closePath(); const g = new THREE.ShapeGeometry(sh, 12); put(m, g, x, y, z, ry); };
  const frame = (x, w, s, z, t = 0.32) => { const sh = new THREE.Shape(); sh.moveTo(-w - t, 0); sh.lineTo(-w - t, s); sh.absarc(0.5 * w, s, 1.5 * w + t, PI, acos(-0.5 * w / (1.5 * w + t)), true); sh.absarc(-0.5 * w, s, 1.5 * w + t, acos(0.5 * w / (1.5 * w + t)), 0, true); sh.lineTo(w + t, 0); sh.lineTo(w, 0); sh.lineTo(w, s); sh.absarc(-0.5 * w, s, 1.5 * w, 0, acos(1 / 3), false); sh.absarc(0.5 * w, s, 1.5 * w, acos(-1 / 3), PI, false); sh.lineTo(-w, 0); sh.closePath(); put('trim', new THREE.ExtrudeGeometry(sh, { depth: 0.22, bevelEnabled: false, curveSegments: 14 }), x, 0, z); };
  const column = (x, z, h, r = 0.42) => { box('trim', r * 3, 0.3, r * 3, x, 0, z); cyl('trim', r * 0.86, r, h - 1, x, 0.3, z, 20); lathe('trim', [[r * 0.86, 0], [r, 0.12], [r * 0.9, 0.22], [r * 1.5, 0.62], [r * 1.6, 0.7]], x, h - 0.75, z, 20); };
  const merlons = (x0, x1, y, z, side) => { const n = Math.round(abs(x1 - x0) / 0.95); for (let i = 0; i < n; i++) { const q = lerp(x0, x1, (i + 0.5) / n), sh = new THREE.Shape(); sh.moveTo(-0.3, 0); sh.lineTo(-0.3, 0.35); sh.quadraticCurveTo(-0.3, 0.7, 0, 0.95); sh.quadraticCurveTo(0.3, 0.7, 0.3, 0.35); sh.lineTo(0.3, 0); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false, curveSegments: 4 }); side ? put('trim', g, z, y, q, PI / 2) : put('trim', g, q, y, z); } };

  /* основной объём */
  box('stone', 43, 14.8, 43, 0, 0, 0); box('trim', 44.2, 0.7, 44.2, 0, 14.6, 0); merlons(-21.6, 21.6, 15.3, 21.7); merlons(-21.6, 21.6, 15.3, -21.9, true); merlons(-21.6, 21.6, 15.3, 21.7, true);
  box('stone', 29, 4, 29, 0, 14.8, 0); box('trim', 30, 0.55, 30, 0, 18.5, 0);
  cyl('stone', 12.1, 12.1, 4.6, 0, 18.8, 0, 56); cyl('trim', 12.9, 12.5, 0.55, 0, 23.1, 0, 56); put('strip', new THREE.TorusGeometry(12.75, 0.07, 6, 120).rotateX(PI / 2), 0, 23.78, 0); box('strip', 44.3, 0.1, 0.1, 0, 14.5, 22.15); box('strip', 57.9, 0.09, 0.09, 0, 9.36, 32.56); for (const s of [-1, 1]) box('strip', 58.6, 0.08, 0.08, s * 59, 6.86, 19.66); dome(12.1, 0, 23.6, 0, 0.16, 84);
  for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI, b = a + PI / 28; archPlane('glass', 0.62, 1.7, sin(a) * 12.16, 19.5, cos(a) * 12.16, a); box('stone', 0.75, 3.6, 0.9, sin(b) * 12.35, 19, cos(b) * 12.35, b); }
  for (const [x, z] of [[0, 16], [16, 0], [-16, 0], [0, -16]]) { cyl('stone', 9.2, 9.2, 2.2, x, 13, z, 40); cyl('trim', 9.5, 9.3, 0.35, x, 15, z, 40); dome(8.9, x, 15.3, z, 0.06); }
  for (let i = -3; i <= 3; i++) { const a = i * 0.36; archPlane('glass', 0.42, 0.8, sin(a) * 9.26, 13.4, 16 + cos(a) * 9.26, a); }
  for (const x of [-18.2, 18.2]) for (const z of [-18.2, 18.2]) { cyl('stone', 2.4, 2.5, 5.2, x, 13, z, 8); cyl('trim', 2.8, 2.6, 0.35, x, 18, z, 8); dome(2.5, x, 18.3, z, 0.2, 32); }
  for (const x of [-13, 13]) for (const z of [-13, 13]) { cyl('stone', 1.9, 1.9, 4.4, x, 18.4, z, 8); dome(2.0, x, 22.8, z, 0.25, 28); }
  for (let i = -3; i <= 3; i++) if (i) { archPlane('glass', 0.95, 1.5, i * 5.4, 10.9, 21.56); }
  /* портик */
  const px = [-3, -2, -1, 0, 1, 2, 3].map((i) => i * 8);
  wall('stone', -28.4, 28.4, 9.4, px.map((x) => [x, 2.9, 4.1]), 1.0, 0, 0, 31);
  box('stone', 1, 9.4, 9, -27.9, 0, 26.6); box('stone', 1, 9.4, 9, 27.9, 0, 26.6); box('stone', 56.8, 0.5, 9.4, 0, 9.0, 27); box('trim', 57.8, 0.45, 11, 0, 9.4, 27); merlons(-28.4, 28.4, 9.85, 32.2);
  for (const x of px) { frame(x, 2.9, 4.1, 32); if (x) { cyl('stone', 3.4, 3.5, 0.9, x, 9.8, 26.6, 28); dome(3.25, x, 10.6, 26.6, 0.1, 40); archPlane('glass', 0.9, 2.1, x, 1.6, 21.58); box('trim', 2.6, 0.25, 0.5, x, 1.3, 21.7); } }
  for (let i = -4; i <= 4; i++) if (abs(i) < 4) { const x = (i + 0.5) * 8; if (abs(x) < 28) { column(x - 0.55, 32.35, 4.4, 0.36); column(x + 0.55, 32.35, 4.4, 0.36); } }
  /* главный портал */
  wall('stone', -6, 6, 14.2, [[0, 3.6, 6.2]], 3.2, 0, 0, 31.4); box('stone', 12, 5, 6, 0, 9.2, 28.4); frame(0, 3.6, 6.2, 34.6, 0.45);
  for (const s of [-1, 1]) { box('panel', 1.1, 12.2, 0.2, s * 5.1, 0.6, 34.62); box('trim', 0.25, 13.6, 0.35, s * 5.85, 0, 34.62); box('trim', 0.25, 13.6, 0.35, s * 4.4, 0, 34.62); }
  box('panel', 11.4, 1.5, 0.2, 0, 12.1, 34.62); box('trim', 12.6, 0.5, 4.2, 0, 14.2, 33.2); merlons(-6, 6, 14.7, 35); dome(4.2, 0, 14.6, 28.4, 0.12, 44); archPlane('door', 2.1, 3.6, 0, 0.5, 21.6); archPlane('glass', 1.0, 0.8, 0, 7.0, 21.6);
  for (let i = 0; i < 5; i++) { const w = 64 + (4 - i) * 1.6; box('step', w, 0.17, 7 + (4 - i) * 1.4, 0, i * 0.17 - 0.45, 34.6); }
  /* крылья двора */
  for (const s of [-1, 1]) {
    const ar = [], x0 = s > 0 ? 30 : -88; for (let i = 0; i < 9; i++) ar.push([(s > 0 ? 33 : -85.8) + i * 6.6, 2.25, 2.9]);
    wall('stone', x0, x0 + 58, 6.8, ar, 0.9, 0, 0, 18.2); box('stone', 58, 6.8, 0.8, x0 + 29, 0, 11.8); box('stone', 58, 0.4, 7, x0 + 29, 6.6, 15.4); box('trim', 58.6, 0.4, 8.4, x0 + 29, 6.9, 15.4); merlons(x0, x0 + 58, 7.3, 19.3);
    for (const [x] of ar) { frame(x, 2.25, 2.9, 19.1, 0.25); cyl('stone', 2.6, 2.7, 0.5, x, 7.2, 15.2, 24); dome(2.5, x, 7.7, 15.2, 0.1, 32); archPlane('glass', 0.7, 1.6, x, 1.6, 12.25); }
    for (let i = 0; i < 8; i++) column((s > 0 ? 36.3 : -82.5) + i * 6.6, 19.4, 3.1, 0.32);
  }
  /* минареты */
  const minaret = (x, z, H) => {
    box('stone', 5.4, 9, 5.4, x, 0, z); box('trim', 6, 0.5, 6, x, 9, z); lathe('stone', [[2.9, 9.5], [2.1, 12]], x, 0, z, 16);
    const flute = (r, y0, y1) => { const g = new THREE.CylinderGeometry(r, r * 1.03, y1 - y0, 64, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 - 0.045 * abs(sin(a * 8)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); put('stone', g, x, (y0 + y1) / 2, z); };
    const b1 = H * 0.5, b2 = H * 0.69, top = H * 0.83; flute(2.02, 11.8, b1); flute(1.62, b1, b2); flute(1.3, b2, top);
    for (const [b, r, q] of [[b1, 2.95, 2.0], [b2, 2.4, 1.6]]) { const p = []; for (let i = 0; i <= 5; i++) { const w = lerp(q, r, (i / 5) ** 0.8); p.push([w, -2.4 + i * 0.44], [w, -2.4 + i * 0.44 + 0.3]); } p.push([r + 0.1, 0], [r + 0.1, 0.18], [q, 0.18]); lathe('trim', p, x, b, z, 32); lathe('trim', [[r, 0.18], [r, 1.15], [r + 0.08, 1.2], [r + 0.08, 1.35], [r - 0.12, 1.35], [r - 0.12, 0.18]], x, b, z, 16); put('glow', new THREE.TorusGeometry(r - 0.05, 0.07, 6, 40).rotateX(PI / 2), x, b + 1.42, z); }
    lathe('trim', [[1.3, 0], [1.62, 0.35], [1.62, 0.6]], x, top - 0.4, z, 24); lathe('lead', [[1.6, 0], [1.35, 1.2], [0.75, 4.6], [0.12, H - top - 0.2], [0, H - top]], x, top, z, 28); finial(x, H - 0.1, z, 3);
  };
  minaret(-34, 21, 50); minaret(34, 21, 50); minaret(-27.5, -30, 46); minaret(27.5, -30, 46);
  /* фонтан для омовения */
  { const X = 31, Z = 47; for (let i = 0; i < 3; i++) cyl('step', 5.6 - i * 0.6, 5.6 - i * 0.6, 0.18, X, i * 0.18, Z, 8); lathe('trim', [[2.3, 0.5], [2.4, 1.4], [2.6, 1.5], [2.6, 1.65], [2.2, 1.65], [2.1, 1.1], [0, 1.1]], X, 0, Z, 8); lathe('trim', [[0.35, 1.1], [0.25, 2.1], [0.95, 2.35], [0.95, 2.45], [0, 2.3]], X, 0, Z, 24);
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 2 * PI; const g = new THREE.CylinderGeometry(0.17, 0.2, 3.6, 14); put('trim', g, X + sin(a) * 4, 2.3, Z + cos(a) * 4); }
    lathe('stone', [[3.6, 0], [4.5, 0], [4.5, 0.5], [5.4, 0.6], [5.5, 0.8], [3.4, 1.5]], X, 4.1, Z, 8); dome(3.4, X, 5.5, Z, 0.12, 40); }
  /* фонари вдоль дорожки */
  for (let i = 0; i < 5; i++) for (const x of [-17, 17]) { const z = 40 + i * 13; lathe('iron', [[0.42, 0], [0.42, 0.25], [0.2, 0.45], [0.1, 0.7], [0.075, 4.1], [0.2, 4.2], [0.36, 4.3]], x, 0, z, 12); lathe('glow', [[0.24, 4.34], [0.34, 4.7], [0.22, 5.1]], x, 0, z, 8); lathe('iron', [[0.42, 5.1], [0.36, 5.2], [0.2, 5.5], [0.05, 5.65], [0.02, 6]], x, 0, z, 8); for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI; box('iron', 0.035, 0.8, 0.035, x + sin(a) * 0.33, 4.3, z + cos(a) * 0.33); } }

  const std = (o, kind) => surface(new THREE.MeshStandardMaterial(o), kind), seam = seams(), pan = panel();
  const lat = lattice(); lat.repeat.set(0.45, 0.45); pan.repeat.set(1, 1);
  const glass = new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: 0.25, metalness: 0, map: lat, emissive: '#ffa347', emissiveMap: lat, emissiveIntensity: 0 });
  const glow = new THREE.MeshStandardMaterial({ color: '#e8d3b0', roughness: 0.5, emissive: '#ffb055', emissiveIntensity: 0 });
  const door = new THREE.MeshStandardMaterial({ color: '#8a4310', roughness: 0.5, map: pan, emissive: '#ff9d45', emissiveMap: pan, emissiveIntensity: 0 }), strip = new THREE.MeshStandardMaterial({ color: '#e8d3b0', emissive: '#ffbe70', emissiveIntensity: 0 });
  const M = {
    stone: std({ color: '#d6bc98', roughness: 0.86 }, 'stone'), trim: std({ color: '#ead7b8', roughness: 0.7 }, 'stone'), step: std({ color: '#cbb494', roughness: 0.75 }, 'plain'),
    lead: std({ color: '#8f8578', roughness: 0.42, metalness: 0.55, map: seam }, 'lead'), gold: new THREE.MeshStandardMaterial({ color: '#e0a04a', roughness: 0.22, metalness: 1 }),
    panel: std({ color: '#ffffff', roughness: 0.6, map: pan }, 'plain'), iron: new THREE.MeshStandardMaterial({ color: '#2b241d', roughness: 0.45, metalness: 0.6 }), door, strip, glass, glow
  };
  for (const k in parts) { const m = new THREE.Mesh(mergeGeometries(parts[k]), M[k]); m.castShadow = !['glass', 'glow', 'strip'].includes(k); m.receiveShadow = true; scene.add(m); }
  return { glass, glow, door, strip };
}

/* ---------- деревья: листья-карточки, качаются от ветра ---------- */
function trees(scene) {
  const make = (tex, list, size, shape) => {
    const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv); g.setAttribute('normal', base.attributes.normal);
    const P = [], N = [], R = [], T = []; for (const t of list) shape(t, (p, n, s, c) => { T.push(...c); P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); R.push(rnd() * 6.28, rnd() * 6.28, s * size, t[0] * 0.7 + t[1]); });
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(P), 3)); g.setAttribute('aN', new THREE.InstancedBufferAttribute(new Float32Array(N), 3)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(new Float32Array(R), 4)); g.setAttribute('aT', new THREE.InstancedBufferAttribute(new Float32Array(T), 3)); g.instanceCount = P.length / 3;
    const vert = { key: 'leaf', head: `attribute vec3 aP,aN,aT;attribute vec4 aR;varying vec3 vT;${SWAY}\n`, normal: `vec3 objectNormal=normalize(aN);`, pos: `
      vT=aT;vec3 X=vec3(cos(aR.x),sin(aR.x)*.35,sin(aR.x)),Y=normalize(vec3(-sin(aR.x)*sin(aR.y)*.5,1.,cos(aR.x)*sin(aR.y)*.5));
      float fl=sin(uWT*7.+aR.y*9.)*(.05+.22*uW);vec3 transformed=aP+(X*(position.x+fl*position.y)+Y*position.y)*aR.z+sway(aP,aP.y*.13,aR.w)+vec3(fl,fl*.5,-fl)*.18;` };
    const mat = surface(new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.35 }), 'leaf', vert);
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = true;
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.42, side: THREE.DoubleSide });
    dm.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = vert.head + s.vertexShader.replace('#include <begin_vertex>', vert.pos); }; m.customDepthMaterial = dm; scene.add(m);
  };
  const wood = []; const tmp = new V3();
  const limb = (a, b, r0, r1) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), 8, 4); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); wood.push(g); };
  const broad = []; for (const sd of [-1, 1]) for (const [x, z, k] of [[27, 40, 1.45], [28, 55, 1.6], [27, 71, 1.5], [29, 88, 1.65], [40, 36, 1.7], [42, 50, 1.55], [41, 66, 1.8], [44, 84, 1.7], [56, 34, 1.75], [58, 52, 1.9], [60, 72, 1.8], [36, 108, 1.75]]) if (!(sd > 0 && x === 27 && z === 40)) broad.push([sd * (x + rnd() * 2.5), z + (rnd() - 0.5) * 4, k * (0.92 + rnd() * 0.18)]);
  // четыре породы: круглая крона, высокая овальная, зонтик, плакучая
  const KIND = [{ h: 1, r: 1, y: 1, c: [1, 1, 1], n: 9 }, { h: 1.28, r: 0.66, y: 1.35, c: [0.86, 0.95, 0.72], n: 10 }, { h: 1.16, r: 1.32, y: 0.5, c: [1.08, 0.98, 0.72], n: 10 }, { h: 0.86, r: 1.12, y: 0.95, c: [1.28, 1.04, 0.62], n: 9 }];
  make(leafTex(false), broad.map((t, i) => [...t, [0, 1, 2, 0, 3, 1, 2, 3, 0, 1, 3, 2][(i * 5 + (i > 11 ? 3 : 0)) % 12]]), 1.45, ([x, z, k, kind], add) => {
    const Q = KIND[kind], tint = Q.c.map((c) => c * (0.88 + rnd() * 0.24)), lean = (rnd() - 0.5) * 1.3, th = (2.5 + rnd() * 0.7) * k * Q.h;
    const root = new V3(x, 0, z), fork = new V3(x + lean * 0.5, th, z + (rnd() - 0.5) * 0.7); limb(root, fork, (0.32 + rnd() * 0.12) * k, 0.22 * k);
    for (let b = 0; b < Q.n; b++) {
      const topB = b === Q.n - 1, a = b / (Q.n - 1) * 6.28 + rnd(), r = topB ? 0.3 : (1.4 + rnd() * 1.3) * Q.r, u = kind === 2 ? 0.75 + rnd() * 0.15 : topB ? 1 : 0.38 + rnd() * 0.42;
      const c = new V3(x + lean + cos(a) * r * k, th + u * 4.6 * k * (kind === 1 ? 1.35 : kind === 2 ? 0.9 : 1), z + sin(a) * r * k); limb(fork, c, 0.14 * k, 0.05 * k);
      const R = (1.25 + rnd() * 0.65) * k; for (let i = 0; i < 70; i++) { tmp.set(rnd() - 0.5, rnd() - 0.42, rnd() - 0.5).normalize(); const q = R * (0.55 + 0.45 * rnd()), n = tmp.clone(); n.lerp(new V3(cos(a) * 0.5, 0.6, sin(a) * 0.5), 0.35); const p = c.clone().add(new V3(tmp.x * q, tmp.y * q * Q.y, tmp.z * q)); if (kind === 3) p.y -= max(0, sqrt((p.x - x) ** 2 + (p.z - z) ** 2) - 1.6 * k) * 0.55; add(p, n, (0.65 + rnd() * 0.55) * k * 0.86, tint); }
    }
  });
  const cyp = []; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { cyp.push([s * (39 + i * 6.2 + rnd() * 1.5), 25 + rnd() * 3, 13 + rnd() * 5]); cyp.push([s * (44 + i * 7 + rnd() * 3), 2 - rnd() * 12, 18 + rnd() * 6]); }
  make(leafTex(true), cyp, 1.15, ([x, z, h], add) => { const tc = [0.82 + rnd() * 0.36, 0.88 + rnd() * 0.24, 0.8 + rnd() * 0.3]; limb(new V3(x, 0, z), new V3(x, h * 0.6, z), 0.2, 0.06); for (let i = 0; i < 520; i++) { const t = rnd() ** 0.8, r = 0.12 * h * sin(PI * (t * 0.93 + 0.05) ** 0.62) ** 0.8 * (0.7 + 0.35 * rnd()), a = rnd() * 6.28; add(new V3(x + cos(a) * r, 0.5 + t * (h - 0.5), z + sin(a) * r), new V3(cos(a), 0.35, sin(a)), (0.7 + rnd() * 0.4) * h / 11, tc); } });
  const w = new THREE.Mesh(mergeGeometries(wood), surface(new THREE.MeshStandardMaterial({ color: '#5d4a38', roughness: 0.95 }), 'plain')); w.castShadow = w.receiveShadow = true; scene.add(w);
}

/* ---------- полотнища, гирлянда огней, фонарики ---------- */
function cloth(scene) {
  const poles = [], g0 = new THREE.PlaneGeometry(1, 1, 30, 14); g0.translate(0.5, 0, 0);
  const vert = { key: 'flag', head: `${SWAY}
    vec3 fp(vec2 q,float ph){float L=3.7,H=5.55;float dr=mix(.95,.10,smoothstep(.04,.62,uW));float u=q.x;float a=dr*(1.-.25*u);
     float w=sin(u*7.-uWT*4.2+ph+q.y*1.4)*.34*u*(.25+uW)+sin(u*13.-uWT*7.1+ph)*.10*u*uW+sin(u*9.+q.y*3.+ph)*.16*u*(1.-uW)*step(uW,.6);
     return vec3(cos(a)*u*L,q.y*H-sin(a)*u*L*.75+sin(uWT*5.+u*5.+ph)*.08*u*uW,w+u*.7*uW);}\n`,
    normal: `float ph=modelMatrix[3].x*.7+modelMatrix[3].z;vec2 q0=vec2(position.x,position.y);vec3 f0=fp(q0,ph);vec3 objectNormal=normalize(cross(fp(q0+vec2(.02,0.),ph)-f0,fp(q0+vec2(0.,.02),ph)-f0));`, pos: `vec3 transformed=fp(vec2(position.x,position.y),modelMatrix[3].x*.7+modelMatrix[3].z);` };
  const mat = surface(new THREE.MeshStandardMaterial({ map: flagTex(), side: THREE.DoubleSide, roughness: 0.75 }), 'flag', vert);
  for (const z of [46.5, 59.5, 72.5]) for (const x of [-21, 21]) { const m = new THREE.Mesh(g0, mat); m.position.set(x, 10.2, z); m.frustumCulled = false; m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.customDepthMaterial.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = vert.head + s.vertexShader.replace('#include <begin_vertex>', vert.pos); }; scene.add(m);
    const p = new THREE.CylinderGeometry(0.07, 0.12, 13.6, 10); p.translate(x, 6.8, z); poles.push(p); const b = new THREE.SphereGeometry(0.17, 14, 10); b.translate(x, 13.7, z); poles.push(b); }
  const pm = new THREE.Mesh(mergeGeometries(poles), new THREE.MeshStandardMaterial({ color: '#c98a45', roughness: 0.3, metalness: 0.85 })); pm.castShadow = true; scene.add(pm);
  // огоньки между минаретами и фонарики в арках
  const bulb = new THREE.MeshStandardMaterial({ color: '#fbeedc', emissive: '#ffb55c', emissiveIntensity: 0 });
  bulb.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = `attribute vec2 aQ;${SWAY}\n` + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position;float s0=sin(uWT*1.6+aQ.x)*(.04+.35*uW)+uW*uW*.5;transformed.x+=s0*aQ.y;transformed.z+=sin(uWT*1.1+aQ.x*1.3)*.3*uW*aQ.y;`); };
  const P = [], Q = []; for (const [y, sag, n] of [[25.9, 4.2, 46], [35.4, 5, 46]]) for (let k = 1; k < n; k++) { const t = k / n, e = 4 * t * (1 - t); P.push([lerp(-31.5, 31.5, t), y - sag * e, 21, 0.11]); Q.push(t * 3, e * 1.8); }
  for (let k = -3; k <= 3; k++) if (k) { P.push([k * 8, 5.6, 31.5, 0.3]); Q.push(k, 0.5); }
  P.push([0, 8.2, 33.4, 0.45]); Q.push(0, 0.4); for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { P.push([(s > 0 ? 33 : -85.8) + k * 6.6, 4.2, 18.6, 0.2]); Q.push(k, 0.4); }
  const sg = new THREE.SphereGeometry(1, 10, 8), im = new THREE.InstancedMesh(sg, bulb, P.length), m4 = new THREE.Matrix4(); sg.setAttribute('aQ', new THREE.InstancedBufferAttribute(new Float32Array(Q), 2));
  // размеры задаются матрицей, поэтому качание делим на масштаб
  P.forEach(([x, y, z, r], k) => { Q[k * 2 + 1] /= r; im.setMatrixAt(k, m4.makeScale(r, r * (r > 0.2 ? 1.5 : 1), r).setPosition(x, y, z)); }); sg.setAttribute('aQ', new THREE.InstancedBufferAttribute(new Float32Array(Q), 2)); im.frustumCulled = false; scene.add(im);
  return bulb;
}

/* ---------- люди на молитве ---------- */
// Одна фигура из одинаковых частей в четырёх позах: стоя, поясной поклон, саджда, сидя. Лиц нет.
function people(scene) {
  const HALF = [ // часть: цвет (0 одежда, 1 кожа, 2 шапка), затем [от, до, r0, r1] для каждой позы
    [0, [[0, 0.24, 0], [0, 0.92, 0], 0.25, 0.2], [[0, 0.24, 0.1], [0, 0.88, 0.1], 0.24, 0.2], [[0, 0.17, 0.52], [0, 0.22, 0.04], 0.16, 0.22], [[0, 0.17, 0.42], [0, 0.2, -0.2], 0.17, 0.2]],
    [0, [[0, 0.92, 0], [0, 1.33, 0], 0.2, 0.18], [[0, 0.95, 0.08], [0, 1.03, -0.46], 0.2, 0.18], [[0, 0.42, 0.24], [0, 0.26, -0.26], 0.22, 0.18], [[0, 0.34, 0.22], [0, 0.82, 0.1], 0.21, 0.18]],
    [0, [[-0.15, 1.37, 0], [0.15, 1.37, 0], 0.095, 0.095], [[-0.15, 1.04, -0.46], [0.15, 1.04, -0.46], 0.095, 0.095], [[-0.15, 0.27, -0.26], [0.15, 0.27, -0.26], 0.095, 0.095], [[-0.15, 0.88, 0.09], [0.15, 0.88, 0.09], 0.095, 0.095]],
    ...[-1, 1].flatMap((s) => [
      [0, [[s * 0.21, 1.34, 0], [s * 0.29, 1.06, 0.03], 0.08, 0.065], [[s * 0.2, 1.0, -0.46], [s * 0.21, 0.78, -0.3], 0.075, 0.06], [[s * 0.2, 0.25, -0.26], [s * 0.34, 0.09, -0.4], 0.075, 0.055], [[s * 0.21, 0.86, 0.09], [s * 0.25, 0.58, 0.04], 0.08, 0.06]],
      [0, [[s * 0.29, 1.06, 0.03], [s * 0.08, 1.12, -0.18], 0.065, 0.05], [[s * 0.21, 0.78, -0.3], [s * 0.15, 0.56, -0.13], 0.06, 0.05], [[s * 0.34, 0.09, -0.4], [s * 0.22, 0.06, -0.6], 0.055, 0.045], [[s * 0.25, 0.58, 0.04], [s * 0.13, 0.42, -0.2], 0.06, 0.05]],
      [1, [[s * 0.08, 1.12, -0.18], [s * 0.01, 1.13, -0.2], 0.042, 0.036], [[s * 0.15, 0.56, -0.13], [s * 0.15, 0.49, -0.12], 0.042, 0.036], [[s * 0.22, 0.05, -0.6], [s * 0.21, 0.05, -0.68], 0.042, 0.034], [[s * 0.13, 0.42, -0.2], [s * 0.13, 0.4, -0.28], 0.042, 0.034]]]),
    [1, [[0, 1.42, 0], [0, 1.62, -0.02], 0.06, 0.1], [[0, 1.04, -0.56], [0, 1.03, -0.72], 0.06, 0.1], [[0, 0.24, -0.38], [0, 0.14, -0.5], 0.06, 0.1], [[0, 0.93, 0.08], [0, 1.12, 0.04], 0.06, 0.1]],
    [2, [[0, 1.665, -0.015], [0, 1.70, -0.01], 0.108, 0.1], [[0, 1.05, -0.755], [0, 1.06, -0.79], 0.108, 0.1], [[0, 0.17, -0.53], [0, 0.18, -0.56], 0.108, 0.1], [[0, 1.165, 0.045], [0, 1.2, 0.05], 0.108, 0.1]]];
  const seg = ([a, b, r0, r1]) => { a = new V3(...a); b = new V3(...b); const d = b.clone().sub(a), L = d.length(), g = new THREE.CapsuleGeometry(1, 1, 3, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = clamp(y + 0.5), r = lerp(r0, r1, t); p.setXYZ(i, p.getX(i) * r, y > 0.5 ? L + (y - 0.5) * r : y < -0.5 ? (y + 0.5) * r : t * L, p.getZ(i) * r); } g.computeVertexNormals(); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); for (let i = 0; i < p.count; i++) p.setY(i, max(0.02, p.getY(i))); g.deleteAttribute('uv'); return g; };
  const poses = [1, 2, 3, 4].map((k) => mergeGeometries(HALF.map((h) => seg(h[k])))), geo = poses[0], per = geo.attributes.position.count / HALF.length;
  ['', 'B', 'J', 'T'].forEach((n, k) => { if (k) { geo.setAttribute('p' + n, poses[k].attributes.position); geo.setAttribute('n' + n, poses[k].attributes.normal); } });
  geo.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).map((_, i) => HALF[Math.floor(i / per)][0]), 1));
  const ROWS = 21, list = []; for (let row = 0; row < ROWS; row++) for (let i = 0; i < 36; i++) if (rnd() > 0.02 + (row > 18 ? (row - 18) * 0.15 : 0)) list.push([(i - 17.5) * 0.85 + (rnd() - 0.5) * 0.1, 41.5 + row * 2.2 + (rnd() - 0.5) * 0.12, row]);
  list.sort((a, b) => ((a[0] * 7.13 + a[1] * 3.7) % 1) - ((b[0] * 7.13 + b[1] * 3.7) % 1)); // чтобы на слабом компьютере редело равномерно
  const u = { uPa: { value: new THREE.Vector4(1, 0, 0, 0) }, uPb: { value: new THREE.Vector4(1, 0, 0, 0) }, uPk: { value: 9 }, uCrowd: { value: 0 } };
  const head = `uniform vec4 uPa,uPb;uniform float uPk,uCrowd,uT;attribute vec3 pB,nB,pJ,nJ,pT,nT;attribute vec4 aI;attribute float aC;varying float vC,vH;
    vec3 ppl(out vec3 nn){float pr=clamp((uCrowd*1.3-aI.y)/.3,0.,1.),go=1.-pr;vec4 w=mix(uPa,uPb,smoothstep(0.,1.,clamp((uPk-aI.x)/1.5,0.,1.)));if(go>.001)w=vec4(1.,0.,0.,0.);
     vec3 p=position*w.x+pB*w.y+pJ*w.z+pT*w.w;nn=normal*w.x+nB*w.y+nJ*w.z+nT*w.w;vec3 o=vec3(aI.z,0.,aI.w*9.)*go;float yaw=0.;if(go>.001){vec2 d=normalize(-vec2(aI.z,aI.w*9.));yaw=atan(-d.x,-d.y)*smoothstep(0.,.10,go);p.y+=abs(sin(uT*6.+aI.x*40.))*.035;p.xz+=vec2(sin(uT*6.+aI.x*40.)*.02,0.);}
     float c=cos(yaw),s=sin(yaw);p.xz=vec2(c*p.x+s*p.z,-s*p.x+c*p.z);nn.xz=vec2(c*nn.x+s*nn.z,-s*nn.x+c*nn.z);return p*smoothstep(0.,.10,pr)+o;}\n`;
  const vert = { key: 'person', head, normal: 'vec3 objectNormal;vec3 p0=ppl(objectNormal);objectNormal=normalize(objectNormal);', pos: 'vC=aC;vH=fract(aI.x*37.7+aI.w*5.);vec3 transformed=p0;' };
  const mat = surface(new THREE.MeshStandardMaterial({ roughness: 0.9 }), 'person', vert), bind = mat.onBeforeCompile; mat.onBeforeCompile = (q) => { bind(q); Object.assign(q.uniforms, u); };
  const im = new THREE.InstancedMesh(geo, mat, list.length), dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  dm.onBeforeCompile = (q) => { Object.assign(q.uniforms, U, u); q.vertexShader = head + q.vertexShader.replace('#include <begin_vertex>', 'vec3 nq;vec3 transformed=ppl(nq);'); }; im.customDepthMaterial = dm;
  const cloth = ['#f4ede0', '#e6dac6', '#fffdf9', '#c9b596', '#8b8176', '#65584b', '#4a3a2c', '#2f2822', '#8a5a34', '#d8c8ae'], m4 = new THREE.Matrix4(), qn = new THREE.Quaternion(), up = new V3(0, 1, 0), aI = [];
  list.forEach(([x, z, row], k) => { const h = 0.94 + rnd() * 0.13, sd = x + (rnd() - 0.5) * 9 > 0 ? 1 : -1; im.setMatrixAt(k, m4.compose(new V3(x, 0.05, z), qn.setFromAxisAngle(up, (rnd() - 0.5) * 0.12), new V3(h, h, h))); im.setColorAt(k, C(cloth[Math.floor(rnd() * cloth.length)])); aI.push(rnd() * 0.55 + row * 0.012, clamp(row / ROWS * 0.75 + rnd() * 0.25), sd * (30 + rnd() * 5) - x, rnd() - 0.3); });
  geo.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(aI), 4)); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  const mats = canvasTex(1024, 640, (g, w, h) => { ['#8a3c0a', '#a84c08', '#7a3606', '#96521f'].forEach((c, i) => { const x = i * 256; g.fillStyle = '#5a2a08'; g.fillRect(x, 0, 256, h); g.fillStyle = c; g.fillRect(x + 7, 8, 242, h - 16); g.strokeStyle = '#eadcc8'; g.lineWidth = 7; g.strokeRect(x + 22, 26, 212, h - 52); g.beginPath(); g.moveTo(x + 48, h - 60); g.lineTo(x + 48, 250); g.quadraticCurveTo(x + 56, 150, x + 128, 80); g.quadraticCurveTo(x + 200, 150, x + 208, 250); g.lineTo(x + 208, h - 60); g.closePath(); g.fillStyle = 'rgba(251,238,220,.16)'; g.fill(); g.stroke(); g.lineWidth = 5; star8(g, x + 128, 330, 46); g.stroke(); }); }, true);
  mats.repeat.set(9, 21); const rug = new THREE.Mesh(new THREE.PlaneGeometry(30.6, 46.2).rotateX(-PI / 2), surface(new THREE.MeshStandardMaterial({ map: mats, roughness: 0.95 }), 'folk')); rug.position.set(0, 0.05, 63.8); rug.receiveShadow = true; scene.add(rug);
  // ракаат: поза и сколько секунд держится (0 стоя, 1 поклон, 2 саджда, 3 сидя)
  const PLAN = [[0, 13], [1, 6], [0, 4], [2, 6], [3, 4], [2, 6], [0, 11], [1, 6], [0, 4], [2, 6], [3, 4], [2, 6], [3, 11]], unit = (v, k) => v.set(k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0, k === 3 ? 1 : 0);
  let step = 0, held = 0;
  return { mesh: im, rug, total: list.length, pose(k) { unit(u.uPa.value, k); unit(u.uPb.value, k); u.uPk.value = 9; held = 0; step = PLAN.findIndex((p) => p[0] === k); }, tick(dt, crowd) {
    u.uCrowd.value = crowd; im.visible = crowd > 0.002; u.uPk.value += dt; if (crowd < 0.995) { if (PLAN[step][0]) { unit(u.uPa.value, PLAN[step][0]); unit(u.uPb.value, 0); u.uPk.value = 0; } step = 0; held = 0; return; }
    held += dt; if (held > PLAN[step][1]) { unit(u.uPa.value, PLAN[step][0]); step = (step + 1) % PLAN.length; unit(u.uPb.value, PLAN[step][0]); u.uPk.value = 0; held = 0; }
  } };
}

/* ---------- дымка слоями и город вдали ---------- */
function haze(scene) {
  const u = { col: { value: C('#fff') }, off: { value: 0 }, amt: { value: 1 } }, ms = [];
  for (const [z, w, h, a, y] of [[-150, 700, 60, 0.75, 18], [-60, 420, 44, 0.60, 12], [8, 300, 20, 0.30, 5], [37, 220, 9, 0.24, 1], [101, 170, 4.5, 0.16, 0]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: { ...u, a: { value: a }, s: { value: z } }, transparent: true, depthWrite: false, vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `uniform vec3 col;uniform float off,a,s,amt;varying vec2 u;varying vec3 w;${NOISE}void main(){float n=fbm(vec2(w.x*.028+off+s,w.y*.10+s*.3));float k=smoothstep(.22,.72,n)*pow(clamp(1.-u.y,0.,1.),1.5)*smoothstep(0.,.14,u.x)*smoothstep(1.,.86,u.x)*smoothstep(0.,.10,u.y);gl_FragColor=vec4(col,clamp(k*a*amt,0.,1.));}` }));
    m.position.set(0, y + h * 0.22, z); m.renderOrder = 2; m.layers.set(1); scene.add(m); ms.push(m);
  }
  const mk = (z, n, sc, k) => { const g = []; for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * 640 + (rnd() - 0.5) * 22, h = (10 + rnd() * 12) * sc, w = (12 + rnd() * 16) * sc; g.push(new THREE.BoxGeometry(w, h, 4).translate(x, h / 2, 0)); if (rnd() > 0.5) { const r = w * 0.36; g.push(new THREE.SphereGeometry(r, 20, 12, 0, 6.3, 0, 1.6).translate(x, h, 0)); for (const s of [-1, 1]) if (rnd() > 0.35) { const t = h * 1.9; g.push(new THREE.CylinderGeometry(0.5 * sc, 0.65 * sc, t, 10).translate(x + s * w * 0.72, t / 2, 0), new THREE.ConeGeometry(0.7 * sc, 5 * sc, 10).translate(x + s * w * 0.72, t + 2.5 * sc, 0)); } } } const m = new THREE.Mesh(mergeGeometries(g), new THREE.MeshBasicMaterial({ fog: false })); m.position.z = z; scene.add(m); return [m.material, k]; };
  return { u, city: [mk(-190, 17, 1.25, 0.62), mk(-290, 23, 1.5, 0.36)] };
}

/* ---------- небо ---------- */
function makeSky() {
  const u = { zen: { value: C('#000') }, mid: { value: C('#000') }, hor: { value: C('#000') }, glo: { value: C('#000') }, sunC: { value: C('#fff') }, sunD: { value: new V3() }, moonD: { value: new V3() }, sunI: { value: 1 }, night: { value: 0 }, cover: { value: 0.3 }, off: { value: new THREE.Vector2() }, t: U.uT, phase: { value: 0.5 }, veil: { value: 0 }, moonUp: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: `varying vec3 vD;void main(){vD=(modelMatrix*vec4(position,0.)).xyz;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*vD,1.);gl_Position.z=gl_Position.w*.99999;}`, fragmentShader: `
    varying vec3 vD;uniform vec3 zen,mid,hor,glo,sunC,sunD,moonD;uniform float sunI,night,cover,t,phase,veil,moonUp;uniform vec2 off;${NOISE}
    float dens(vec3 d){float e=max(d.y,0.)+.10;vec2 p=d.xz/e*1.05+off;vec2 w=vec2(fb3(p*.55+4.),fb3(p*.55+9.));float f=fbm(p*vec2(.8,1.15)+w*1.9);float g=fbm(p*vec2(.45,1.7)+w*2.4+17.);
      float lo=mix(.66,.22,cover);return clamp(smoothstep(lo,lo+.30,f)+.35*smoothstep(.50,.8,g)*(1.-cover*.5),0.,1.)*smoothstep(-.02,.09,d.y);}
    void main(){vec3 d=normalize(vD);float h=max(d.y,0.);vec3 c=mix(hor,mid,smoothstep(0.,.22,h));c=mix(c,zen,smoothstep(.12,.75,h));
      float sd=max(dot(d,sunD),0.);float az=max(dot(normalize(d.xz+1e-4),normalize(sunD.xz)),0.);
      c+=glo*sunI*(.10*pow(sd,6.)+.22*pow(sd,40.)+.5*pow(sd,400.));c+=glo*.32*pow(az,5.)*exp(-h*7.)*clamp(sunI+.35*(1.-night)+.12,0.,1.);
      float dn=dens(d);
      if(night>.01){float sv=smoothstep(.35,.95,night)*(1.-veil)*smoothstep(.015,.20,h);
        if(sv>.001){vec3 bn=normalize(vec3(.62,.55,.56));float bd=dot(d,bn);float mw=exp(-bd*bd*26.);vec2 mq=vec2(dot(d,normalize(cross(bn,vec3(0,1,0)))),bd)*vec2(5.,9.);float dust=fbm(mq*1.3+3.);
          vec3 st=mix(vec3(1.,.72,.46),vec3(1.,.90,.78),dust)*mw*pow(dust,2.2)*.62; // Млечный Путь
          for(int L=0;L<3;L++){float sc=L==0?210.:L==1?120.:46.,sz=L==0?.00062:L==1?.00086:.00150,cut=L==0?.925-.17*mw:L==1?.955-.06*mw:.962;vec3 q=d*sc,id=floor(q)+float(L)*57.;float r=h13(id);if(r>cut){vec3 cc=floor(q)+.25+.5*vec3(h13(id+7.),h13(id+13.),h13(id+19.));float ds=length(normalize(cc)-d);float m=pow((r-cut)/(1.-cut),L==2?2.:3.);float tw=.72+.28*sin(t*(1.2+3.5*h13(id+3.))+r*900.);float hue=h13(id+31.);vec3 sc3=hue<.25?vec3(1.,.70,.45):hue<.8?vec3(1.,.93,.82):vec3(.86,.92,1.);
            float core=exp(-ds*ds/(sz*sz));float halo=L==2?.10*exp(-ds/(sz*3.2)):0.;st+=sc3*(core*(.35+(L==2?4.2:1.7)*m)+halo*m*3.)*tw;}}
          float ep=floor(t/11.),k=fract(t/11.)*11.;if(k<.9){vec3 a=normalize(vec3(h12(vec2(ep,1.))*.7-.25,.34+.16*h12(vec2(ep,2.)),-1.)),v=normalize(vec3(h12(vec2(ep,3.))>.5?1.:-1.,-.42,0.));vec3 hd=a+v*k*.34;vec3 dd=d/max(-d.z,.01)*-hd.z-hd;float al=dot(dd,v),cr=length(dd-v*al);if(d.z<0.)st+=vec3(1.,.93,.8)*2.6*smoothstep(-.13,0.,al)*step(al,0.)*exp(-cr*cr/1.6e-6)*sin(k/.9*3.14);}
          c+=st*sv*(1.-dn);}
        float md=dot(d,moonD);if(md>.9&&moonUp>.001){vec3 mx=normalize(cross(vec3(0,1,0),moonD)),my=cross(moonD,mx);vec2 mp=vec2(dot(d,mx),dot(d,my))/.0215;float r2=dot(mp,mp);
          float a=phase*6.28318;vec3 n=vec3(mp,sqrt(max(0.,1.-r2)));float lit=smoothstep(-.04,.16,dot(n,vec3(-sin(a),0.,-cos(a))));vec2 mu=mp*(1.+.22*r2);float sea=smoothstep(.44,.60,fbm(mu*1.15+vec2(7.3,2.1)));float rough=fbm(mu*6.+4.);float cr=0.;for(int i=0;i<2;i++){vec2 g=mu*(i==0?3.2:6.5)+float(i)*5.;vec2 gi=floor(g),gf=fract(g)-.5;float hh=h12(gi+3.);float rr=.12+.22*hh,dl=length(gf-(vec2(h12(gi+9.),h12(gi+17.))-.5)*.4);cr+=(smoothstep(rr,rr*.75,dl)*-.10+smoothstep(.05,.0,abs(dl-rr))*.12)*step(.45,hh);}
          float alb=(1.02-.46*sea)*(.80+.36*rough)+cr*1.4;float vis=smoothstep(.12,.7,night)*moonUp*(1.-veil);vec3 mc=vec3(1.,.93,.81)*alb*(1.02*lit+.02);
          c=mix(c,max(c,mc),smoothstep(1.,.95,r2)*vis*(1.-dn*.6));float full=.5-.5*cos(a);c+=vec3(1.,.80,.55)*vis*(.04+.30*full)*(.26*exp(-r2*.12)+.10*exp(-r2*.012)+.035*exp(-r2*.0018));}}
      c+=sunC*sunI*(smoothstep(.99962,.99985,sd)*26.+2.2*pow(sd,2600.))*(1.-dn*.8)*(1.-veil);
      if(dn>.002){vec3 ld=night>.6?moonD:sunD;float d2=dens(normalize(d+(ld-d)*.10)),d3=dens(normalize(d+(ld-d)*.26));float lit=exp(-(d2*1.25+d3*.9));float s2=max(dot(d,ld),0.);
        vec3 hi=mix(hor,glo,.6)*(1.02+.5*pow(s2,5.)*(1.-night*.8)+.8*pow(s2,60.)*sunI);vec3 sh=mix(mix(mid,zen,.5),hor,.25)*.86;c=mix(c,mix(sh,hi,clamp(lit*1.1,0.,1.)),dn*mix(.86,.96,cover));}
      c=mix(c,hor,smoothstep(.05,-.02,d.y));gl_FragColor=vec4(c,1.);}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), m); s.renderOrder = -10; s.frustumCulled = false; return { mesh: s, u };
}

/* ---------- осадки, листья, птицы ---------- */
function weatherFx(scene) {
  const quad = (n) => { const b = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = b.index; g.setAttribute('position', b.attributes.position); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = rnd(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = 0; g.userData.n = n; return g; };
  const add = (g, u, vs, fs, o = {}) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o })); m.frustumCulled = false; m.layers.set(1); scene.add(m); return m; };
  const col = { value: C('#fff') };
  const rain = add(quad(15000), { off: { value: new V3() }, vel: { value: new V3() }, cam: { value: new V3() }, col, big: { value: 1 } }, `attribute vec4 aS;uniform vec3 off,vel,cam;uniform float big;varying float vA;varying vec2 vP;
    void main(){vec3 B=vec3(70.,34.,70.);vec3 c=cam+vec3(0.,8.,0.)-vec3(0.,0.,32.);vec3 p=mod(aS.xyz*B+off*(.85+.3*aS.w)-c+B*.5,B)-B*.5+c;vec3 dir=normalize(vel);vec3 vd=normalize(p-cam);vec3 sd=normalize(cross(dir,vd));float D=length(p-cam);
     vec3 w=p+dir*position.y*(.55+.5*aS.w)*big+sd*position.x*(.009+D*.0009)*big;vP=position.xy;vA=smoothstep(1.5,5.,D)*smoothstep(62.,25.,D)*(.35+.65*aS.w)*step(0.,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    `uniform vec3 col;varying float vA;varying vec2 vP;void main(){gl_FragColor=vec4(col*1.25,vA*.50*(1.-abs(vP.x)*2.)*smoothstep(-.5,.1,vP.y));}`);
  const splash = add(quad(2600), { t: U.uT, col }, `attribute vec4 aS;uniform float t;varying vec2 vP;varying float vL;void main(){float k=t*2.4+aS.w*9.;float id=floor(k);vL=fract(k);vec2 r=fract(aS.xy+vec2(id*.618,id*.381)*(1.+aS.z));vec3 p=vec3((r.x-.5)*70.,.05,62.+r.y*80.);vP=position.xy*2.;vec3 w=p+vec3(position.x,0.,position.y)*(.06+.42*vL);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    `uniform vec3 col;varying vec2 vP;varying float vL;void main(){float r=length(vP);float a=smoothstep(.62,.86,r)*smoothstep(1.,.88,r)*(1.-vL);gl_FragColor=vec4(col*1.3,a*.55);}`);
  const snow = add(quad(16000), { off: { value: new V3() }, cam: { value: new V3() }, col, t: U.uT, big: { value: 1 } }, `attribute vec4 aS;uniform vec3 off,cam;uniform float t,big;varying float vA;varying vec2 vP;
    void main(){vec3 B=vec3(76.,36.,76.);vec3 c=cam+vec3(0.,9.,0.)-vec3(0.,0.,30.);vec3 s=vec3(sin(t*.9+aS.w*40.),0.,cos(t*.7+aS.x*50.))*(.25+.5*aS.z);vec3 p=mod(aS.xyz*B+off*(.65+.7*aS.w)+s-c+B*.5,B)-B*.5+c;vec4 v=viewMatrix*vec4(p,1.);float D=-v.z;
     v.xy+=position.xy*(.03+.085*aS.w*aS.w*aS.w+D*.0009)*big;vP=position.xy*2.;vA=smoothstep(1.2,4.,D)*smoothstep(68.,30.,D)*step(0.,p.y)*(.55+.45*aS.x);gl_Position=projectionMatrix*v;}`,
    `uniform vec3 col;varying float vA;varying vec2 vP;void main(){float r=length(vP);gl_FragColor=vec4(mix(col,vec3(max(col.r,max(col.g,col.b))),.85)*1.7,vA*smoothstep(1.,.25,r)*.95);}`);
  const leaves = add(quad(170), { off: { value: new V3() }, t: U.uT, col }, `attribute vec4 aS;uniform vec3 off;uniform float t;varying vec2 vP;varying float vS;void main(){vec3 B=vec3(80.,9.,60.);vec3 p=mod(aS.xyz*B+off*(.5+.6*aS.w),B)+vec3(-40.,.1,36.);p.y=p.y*p.y/9.+sin(t*2.+aS.w*30.)*.25+.15;float a=t*(2.+4.*aS.w)+aS.x*20.;vec3 X=vec3(cos(a),sin(a*.7),sin(a)),Y=vec3(-sin(a)*.4,cos(a*.7),cos(a)*.7);vP=position.xy*2.;vS=aS.z;gl_Position=projectionMatrix*viewMatrix*vec4(p+(X*position.x+Y*position.y*.55)*.26,1.);}`,
    `uniform vec3 col;varying vec2 vP;varying float vS;void main(){if(abs(vP.y)>1.-vP.x*vP.x)discard;gl_FragColor=vec4(mix(vec3(.42,.12,.015),vec3(.62,.30,.06),vS)*(.35+col),1.);}`, { depthWrite: true, transparent: false });
  // птицы
  const bg = new THREE.InstancedBufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0.5, 0, 0, -0.4, 1, 0, -0.25, 0, 0, 0.5, -1, 0, -0.25, 0, 0, -0.4]), 3)); const bs = new Float32Array(26 * 4); for (let i = 0; i < bs.length; i++) bs[i] = rnd(); bg.setAttribute('aS', new THREE.InstancedBufferAttribute(bs, 4)); bg.instanceCount = 26;
  const birds = add(bg, { t: U.uT, col }, `attribute vec4 aS;uniform float t;void main(){float a=t*(.13+.03*aS.w)+aS.x*1.5;float R=30.+aS.y*12.;vec3 c=vec3(cos(a)*R,33.+aS.z*9.+sin(t*.4+aS.w*9.)*2.,sin(a)*R*.8);vec3 f=normalize(vec3(-sin(a),0.,cos(a)*.8)),s=vec3(f.z,0.,-f.x);float fl=sin(t*(7.+aS.w*3.)+aS.x*30.)*.65*smoothstep(-.3,.4,sin(t*.5+aS.y*20.))+.18;vec3 p=c+(f*position.z+s*position.x+vec3(0.,abs(position.x)*fl,0.))*.75;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, `uniform vec3 col;void main(){gl_FragColor=vec4(vec3(.05,.03,.02)+col*.10,1.);}`, { transparent: false, depthWrite: true });
  return { rain, splash, snow, leaves, birds, col };
}

/* ---------- связь с данными сайта ---------- */
// now и времена молитв: минуты от полуночи (может быть дробным), в часовом поясе города.
// Если передать zuhr и asr, на площади появятся люди. date - момент времени, place = { lat, lng } нужен для настоящей луны.
export function skyFromTimes(now, { fajr, sunrise, zuhr, asr, maghrib, isha }, date = new Date(), place = null) {
  const phi = now < fajr ? -1 : now < sunrise ? (now - sunrise) / (sunrise - fajr) : now < maghrib ? (now - sunrise) / (maghrib - sunrise) : now < isha ? 1 + (now - maghrib) / (isha - maghrib) : 2;
  // люди собираются за 4 минуты до молитвы, молятся около 14 минут и расходятся; на Восход никого
  let crowd = 0; for (const t of [fajr, zuhr, asr, maghrib, isha]) if (t !== undefined) { const m = now - t; if (m > -4 && m < 18) crowd = max(crowd, min(clamp((m + 4) / 4), clamp((18 - m) / 4))); }
  return { phi, crowd, ...moonAt(date, place, (now - (sunrise + maghrib) / 2) / 1440 * 2 * PI) };
}
// где сейчас луна: phase 0 новолуние, 0.5 полнолуние; moonAlt высота в радианах (меньше 0 - ещё не взошла); moonX слева направо
function moonAt(date, place, sunHour) {
  const k = PI / 180, d = date / 864e5 - 10957.5, l = 218.316 + 13.176396 * d + 6.289 * sin((134.963 + 13.064993 * d) * k), b = 5.128 * sin((93.272 + 13.22935 * d) * k) * k;
  const m = (357.5291 + 0.98560028 * d) * k, sunL = 357.5291 + 0.98560028 * d + 1.9148 * sin(m) + 0.02 * sin(2 * m) + 282.9372, phase = (((l - sunL) / 360) % 1 + 1) % 1;
  let H = sunHour - phase * 2 * PI, alt = 0.95 * cos(H);
  if (place) { const e = 23.4397 * k, L = l * k, ra = Math.atan2(sin(L) * cos(e) - Math.tan(b) * sin(e), cos(L)), dec = Math.asin(sin(b) * cos(e) + cos(b) * sin(e) * sin(L)), f = place.lat * k; H = (280.16 + 360.9856235 * d + place.lng) * k - ra; alt = Math.asin(sin(f) * sin(dec) + cos(f) * cos(dec) * cos(H)); }
  H = Math.atan2(sin(H), cos(H)); return { phase, moonAlt: alt, moonX: clamp(H / 1.9, -1, 1) };
}
// код погоды WMO (его отдаёт, например, Open-Meteo) -> состояние сцены
export function weatherFromCode(code) {
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 51) return 'rain';
  return code >= 3 ? 'clouds' : 'clear';
}

/* ---------- сборка ---------- */
export function createScene(canvas, phone) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2('#fff', 0.002);
  const camera = new THREE.PerspectiveCamera(37, 1.6, 0.3, 2000); camera.layers.enable(1); camera.position.set(...(phone ? [25.1, 10.5, 146] : [-9, 10.5, 148])); /* как в loop, иначе первый кадр прыгает */
  const ctl = new OrbitControls(camera, canvas); ctl.target.set(0, 18.5, 0); ctl.enableDamping = true; ctl.dampingFactor = 0.05; ctl.enableZoom = ctl.enablePan = false; ctl.rotateSpeed = 0.25; ctl.minAzimuthAngle = -0.55; ctl.maxAzimuthAngle = 0.55; ctl.minPolarAngle = 1.5; ctl.maxPolarAngle = 1.672; canvas.style.touchAction = phone ? 'none' : 'pan-y'; if (phone) { ctl.minAzimuthAngle = -0.17; ctl.maxAzimuthAngle = 0.17; /* дальше мечеть закрывают деревья */ } ctl.update();

  const sky = makeSky(); scene.add(sky.mesh);
  const sun = new THREE.DirectionalLight('#fff', 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -95, right: 95, top: 80, bottom: -80, near: 10, far: 520 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.12; sun.shadow.radius = 2.2; scene.add(sun, sun.target); sun.target.position.set(0, 4, 26);
  const hemi = new THREE.HemisphereLight('#fff', '#a08060', 1), fill = new THREE.DirectionalLight('#fff', 0.5); fill.position.set(-30, 40, 90); scene.add(hemi, fill);
  const lit = build(scene); trees(scene); const bulb = cloth(scene); const fx = weatherFx(scene); const mist = haze(scene); const folk = people(scene);

  const pave = paving(); pave.repeat.set(48, 38.4);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(360, 288).rotateX(-PI / 2), surface(new THREE.MeshStandardMaterial({ map: pave, roughness: 0.72 }), 'ground')); ground.receiveShadow = true; ground.position.z = 20; scene.add(ground);
  const far = new THREE.Mesh(new THREE.CircleGeometry(1400, 48).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: '#8d7455', roughness: 1 })); far.position.y = -0.3; scene.add(far);
  // холмы вдали
  const hills = [[-420, 34, 0.7], [-640, 78, 0.35]].map(([z, h, k], n) => { const g = new THREE.PlaneGeometry(1700, h, 220, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); const y = p.getY(i) > 0 ? h * (0.35 + 0.28 * sin(x * 0.006 + n * 2) + 0.16 * sin(x * 0.017 + 1) + 0.06 * sin(x * 0.05 + n) + 0.02 * sin(x * 0.19)) : -4; p.setY(i, y); } const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ fog: false })); m.position.z = z; scene.add(m); return [m.material, k]; });

  // мокрая площадь: отражения
  const mirror = new Reflector(new THREE.PlaneGeometry(200, 134), { textureWidth: phone ? 512 : 1024, textureHeight: phone ? 320 : 640, clipBias: 0.002, multisample: 0, shader: { name: 'wet', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, ...U }, vertexShader: `uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 vW;void main(){vUv=textureMatrix*vec4(position,1.);vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `
      uniform sampler2D tDiffuse;varying vec4 vUv;varying vec3 vW;uniform float uT,uW,uWet,uSnow,uRain;${NOISE}
      vec2 ring(vec2 p,float s){vec2 i=floor(p),f=fract(p)-.5;float r=h12(i+s);float k=uT*1.5+r*7.;vec2 o=(vec2(h12(i+floor(k)+s),h12(i+floor(k)*1.7+3.+s))-.5)*.5;f-=o;float l=fract(k),d=length(f);return normalize(f+1e-4)*sin((d-l*.45)*46.)*smoothstep(.09,.0,abs(d-l*.45))*(1.-l);}
      void main(){vec3 V=normalize(cameraPosition-vW);float D=length(cameraPosition-vW);vec2 p=vW.xz;vec2 n=(vec2(vn(p*1.3+uT*.6*uW),vn(p*1.3+9.-uT*.5*uW))-.5)*(.006+.03*uW*uWet);n+=(vec2(vn(p*.35),vn(p*.35+7.))-.5)*.012;
        if(uRain>.01){float k=uRain*smoothstep(85.,15.,D);n+=(ring(p*1.1,1.)+ring(p*1.7+3.3,2.)+ring(p*2.6+7.7,3.))*.022*k;}
        vec2 uv=vUv.xy/vUv.w;vec3 c=vec3(0.);float ws=0.;float bl=mix(.020,.004,uWet);for(int i=-3;i<=3;i++){float w=exp(-float(i*i)*.18);c+=texture2D(tDiffuse,uv+n+vec2(0.,float(i)*bl*.5)).rgb*w;ws+=w;}c/=ws;
        float pud=smoothstep(.42,.60,fbm(p*.055+2.));vec2 jt=abs(fract(p/1.5)-.5);float joint=1.-.45*smoothstep(.47,.495,max(jt.x,jt.y));
        float fr=.05+.95*pow(1.-max(V.y,0.),5.);float a=fr*mix(.42,1.,uWet)*mix(.45+.4*pud,1.,uWet*.7)*joint*(1.-.93*smoothstep(.1,.8,uSnow));a*=smoothstep(100.,60.,abs(p.x))*smoothstep(-34.,-26.,p.y-62.);
        gl_FragColor=vec4(c,clamp(a,0.,.94));}` } });
  mirror.rotation.x = -PI / 2; mirror.position.set(0, 0.03, 97); mirror.material.transparent = true; mirror.material.depthWrite = false; Object.assign(mirror.material.uniforms, U); mirror.renderOrder = 1; scene.add(mirror);

  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), comp = new EffectComposer(renderer, rt);
  comp.addPass(new RenderPass(scene, camera));
  const rays = new ShaderPass({ uniforms: { tDiffuse: { value: null }, s: { value: new THREE.Vector2() }, k: { value: 0 }, tint: { value: C('#fff') }, asp: { value: 1.6 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 s;uniform float k,asp;uniform vec3 tint;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec4 c=texture2D(tDiffuse,u);if(k>.003){vec2 d=(s-u)*.72/22.;vec2 p=u+d*h(gl_FragCoord.xy);float w=1.,a=0.;for(int i=0;i<22;i++){vec3 q=texture2D(tDiffuse,p).rgb;a+=clamp(max(q.r,q.g)-1.02,0.,1.6)*w;w*=.955;p+=d;}vec2 e=(u-s)*vec2(asp,1.);c.rgb+=tint*a/22.*k*exp(-length(e)*.9);}
      vec2 v=u-.5;c.rgb*=1.-dot(v,v)*.42;gl_FragColor=c;}` });
  comp.addPass(rays); const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.3, 0.75, 1.05); comp.addPass(bloom); comp.addPass(new OutputPass());

  const pm = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(), envSky = new THREE.Mesh(sky.mesh.geometry, sky.mesh.material); envScene.add(envSky); let env = null, envKey = '', envAt = -9;

  /* состояние: к цели идём плавно */
  const S = { phi: 0.5, moonX: 0, moonAlt: 0.6, phase: 0.45, weather: 'clear', amount: 0.62, wind: 5, blue: 0, crowd: 0, people: true, rush: false };
  const W = { ...WEATHER.clear, wind: 5, snowCover: 0, wet: 0.12, blue: 0 };
  let clock = 0, first = true, crowd = 0;
  function update(dt) {
    const T0 = WEATHER[S.weather], wetSky = T0.rain || T0.snow, T = { ...T0, rain: T0.rain * S.amount, snow: T0.snow * S.amount, fog: T0.fog * (wetSky ? 0.7 + 0.6 * S.amount : 1) } /* сила дождя и снега из погоды */, lies = T.snow ? 0.35 + 0.65 * S.amount : 0, k = first ? 1 : 1 - exp(-dt * 0.9); for (const q of ['cover', 'rain', 'snow', 'sun', 'fog', 'grey']) W[q] = lerp(W[q], T[q], k);
    W.wind = lerp(W.wind, S.wind, first ? 1 : 1 - exp(-dt * 1.4)); W.blue = lerp(W.blue, S.blue, k); W.snowCover = first ? lies : W.snowCover < lies ? min(lies, W.snowCover + dt * 0.09) : max(lies, W.snowCover - dt * 0.14); W.wet = first ? max(0.12, T.rain) : lerp(W.wet, T.rain ? 1 : T.snow ? 0.3 : 0.12, 1 - exp(-dt * (T.rain ? 0.5 : 0.18)));
    clock += dt; const w = W.wind / 20; U.uT.value = clock; U.uWT.value += dt * (0.55 + w * 2.6); U.uW.value = w; U.uSnow.value = W.snowCover; U.uWet.value = W.wet; U.uRain.value = W.rain;
    let a = sample(WARM, S.phi); if (W.blue > 0.001) { const b = sample(BLUE, S.phi); a = a.map((x, i) => (i > 0 && i < 6 ? x.lerp(b[i], W.blue) : x)); }
    const [, zen, mid, hor, glo, sc, si, amb, night] = a, day = clamp(1 - night), lum = lerp(0.045, 1, day ** 1.6), gr = W.grey;
    const g = (hex, m) => C(hex).multiplyScalar(lum * m); zen.lerp(g('#6f655a', 0.75), gr); mid.lerp(g('#92867a', 0.85), gr); hor.lerp(g('#c4b6a4', 0.9), gr * 0.9); glo.lerp(g('#d8c8b2', 0.9), gr);
    const th = PI * (1 - S.phi), sd = new V3(0.225 * cos(th), 0.335 * Math.sign(sin(th)) * abs(sin(th)) ** 0.78, -1).normalize(), md = new V3(0.10 + 0.17 * S.moonX, 0.10 + 0.27 * max(0, sin(S.moonAlt)) ** 0.6, -1).normalize(), moonlight = clamp(S.moonAlt * 8) * (0.15 + 0.85 * (0.5 - 0.5 * cos(S.phase * 2 * PI)));
    const su = sky.u; su.zen.value.copy(zen); su.mid.value.copy(mid); su.hor.value.copy(hor); su.glo.value.copy(glo); su.sunC.value.copy(sc); su.sunD.value.copy(sd); su.moonD.value.copy(md); su.sunI.value = clamp(si / 3.2) * W.sun ** 1.5; su.night.value = night; su.cover.value = W.cover * (1 - 0.45 * night * (1 - gr)); su.moonUp.value = clamp((S.moonAlt + 0.02) / 0.08); su.phase.value = S.phase; su.veil.value = clamp(gr * 1.35); su.off.value.x -= dt * (0.004 + w * 0.05); su.off.value.y += dt * 0.004;
    const moonlit = si < 0.05; sun.position.copy(moonlit ? md : sd).multiplyScalar(240).add(sun.target.position); if (sun.position.y < 14) sun.position.y = 14; sun.color.copy(moonlit ? C('#cdbda6').lerp(C('#a9b9d6'), W.blue) : sc); sun.intensity = moonlit ? 0.5 * night * moonlight * max(0, 1 - gr * 1.3) : si * W.sun;
    hemi.color.copy(mid).lerp(hor, 0.55).lerp(C('#ffffff').multiplyScalar(lum), 0.15); hemi.groundColor.copy(hor).multiply(C('#c9a47c')); hemi.intensity = amb * 1.15; fill.color.copy(hor); fill.intensity = amb * (1.35 - 0.7 * gr) * day + 0.10;
    scene.fog.color.copy(hor).lerp(mid, 0.3); scene.fog.density = W.fog; far.material.color.set('#8d7455').lerp(C('#e6ddd0'), W.snowCover * 0.9); for (const [m, q] of hills) m.color.copy(hor).lerp(mid, 0.4).lerp(zen, q * 0.55); for (const [m, q] of mist.city) m.color.copy(hor).lerp(mid, 0.35).lerp(zen, q * 0.62); mist.u.col.value.copy(hor).lerp(glo, 0.25).multiplyScalar(lerp(1, 0.75, night)); mist.u.off.value -= dt * (0.004 + w * 0.05); mist.u.amt.value = 1 - 0.35 * w;
    const on = clamp(max(night, gr * 0.42)); U.uNight.value = clamp(max(night ** 0.8, gr * 0.22 * (S.weather === 'clouds' ? 0 : 1))); lit.glass.emissiveIntensity = on * 2.7; lit.glow.emissiveIntensity = on * 5; lit.door.emissiveIntensity = on * 0.95; lit.strip.emissiveIntensity = on * 2.4; bulb.emissiveIntensity = on * 7;
    // осадки
    const cp = camera.position, cnt = (m, q) => { m.geometry.instanceCount = Math.floor(m.geometry.userData.n * q); m.visible = q > 0.01; }; cnt(fx.rain, W.rain * S.q); cnt(fx.splash, W.rain); cnt(fx.snow, W.snow * S.q); cnt(fx.leaves, clamp((w - 0.22) * 1.6) * (1 - W.snowCover)); fx.birds.visible = day > 0.4 && W.rain + W.snow < 0.15 && w < 0.75;
    fx.col.value.copy(hor).lerp(C('#fff'), 0.12).addScalar(0.05 + 0.12 * U.uNight.value); const rv = fx.rain.material.uniforms; const blow = min(W.wind, 4 + W.wind * 0.2); /* в сильный ветер дождь и снег не мельтешат */ rv.vel.value.set(blow * 0.75, -19, blow * 0.15); rv.off.value.addScaledVector(rv.vel.value, dt); rv.cam.value.copy(cp); /* сильные капли и хлопья крупнее; на телефоне сцена мелкая, там они ещё крупнее */ rv.big.value = phone ? 1.4 + 0.35 * S.amount : 0.9 + 0.16 * S.amount; fx.snow.material.uniforms.big.value = phone ? 1.45 + 0.35 * S.amount : 0.9 + 0.16 * S.amount;
    const sv = fx.snow.material.uniforms; sv.off.value.add(new V3(blow * 0.55 * dt, -1.7 * dt, blow * 0.12 * dt)); sv.cam.value.copy(cp); fx.leaves.material.uniforms.off.value.add(new V3(W.wind * 0.6 * dt, -0.3 * dt, 0));
    // люди: в дождь и снег все внутри
    const want = S.people && !T.rain && !T.snow ? S.crowd : 0, rate = dt * (S.rush ? 0.9 : 0.055); crowd = first ? want : crowd + clamp((want - crowd) * min(1, dt * 2), -rate, rate); folk.mesh.count = Math.floor(folk.total * S.q); folk.tick(dt, crowd); folk.rug.visible = S.people && W.rain + W.snow < 0.15;
    // лучи
    const sp = sd.clone().multiplyScalar(800).add(cp).project(camera); rays.uniforms.s.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5); rays.uniforms.tint.value.copy(sc); rays.uniforms.k.value = sp.z < 1 ? 0.36 * clamp(si / 2) * W.sun * clamp(2.2 - max(abs(sp.x), abs(sp.y))) : 0; rays.uniforms.asp.value = camera.aspect; bloom.strength = 0.22 + 0.30 * night;
    const key = [S.phi.toFixed(2), W.grey.toFixed(1), W.blue.toFixed(1)].join(); if (key !== envKey && (first || clock - envAt > 0.5)) { envKey = key; envAt = clock; const si0 = su.sunI.value; su.sunI.value = min(si0, 0.35); const old = env; env = pm.fromScene(envScene, 0.02, 1, 1000); su.sunI.value = si0; scene.environment = env.texture; scene.environmentIntensity = 0.55; old?.dispose(); }
    first = false;
  }
  S.q = 1;
  let ratio = min(devicePixelRatio || 1, 1.5), drift = 0;
  function size() { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); comp.setPixelRatio(ratio); comp.setSize(w, h); camera.aspect = w / h; camera.fov = w / h < 1.25 ? 54 : 40; if (phone) { /* как на фото: мечеть справа, 57 % ширины; от оси взгляда при фокусе 659 минареты на 185 px выше, ковёр на 130 ниже */ const bottom = phone(), k = max(0.3, min(w / 592, (bottom - 48) / 315)); camera.fov = 2 * Math.atan(h / 2 / (659 * k)) * 180 / PI; camera.setViewOffset(w, h, -115 * k, h / 2 - (bottom - 130 * k), w, h); } camera.updateProjectionMatrix(); }
  const fit = () => { if (!canvas.clientWidth) return; /* снята со страницы и ждёт */ size(); if (!running) frame(0); }, watch = new ResizeObserver(fit); watch.observe(canvas); size();
  let running = false, last = 0, slow = 0, n = 0, touched = false, moved = -1e4; canvas.addEventListener('pointermove', () => { moved = performance.now(); }); ctl.addEventListener('start', () => { touched = true; canvas.style.cursor = 'grabbing'; }); ctl.addEventListener('end', () => { canvas.style.cursor = 'grab'; }); ctl.addEventListener('change', () => { if (!running) requestAnimationFrame(() => frame(0)); }); canvas.style.cursor = 'grab';
  let busy = false, waiting = false, tickN = 0, shown = null; function frame(dt) { if (busy || waiting) return; busy = true; if (running) ctl.update(); update(dt); if (!running || ++tickN % (phone ? 4 : 2) === (phone ? 0 : 1)) renderer.shadowMap.needsUpdate = true; comp.render(); shown?.(); busy = false; }
  function loop(t) { if (!running) return; requestAnimationFrame(loop); if (t - last < (!phone ? 13 : t - moved < 1500 ? 30 : 63)) return; /* телефон: 15 кадров, под пальцем 30, иначе греется */ /* не чаще 60-75 кадров: на быстрых экранах видеокарта зря греется */ const raw = (t - last) / 1000; last = t; if (document.hidden) return; const dt = min(raw, phone ? 0.1 : 0.05); if (!touched) { drift += dt; camera.position.x = phone ? 22.6 + Math.cos(drift * 0.09) * 2.5 : -9 + sin(drift * 0.09) * 7; }
    // если компьютер слабый, качество снижается само
    if (raw < 0.5) { slow += raw; if (++n === 50) { const f = slow / n; if (f > (phone ? 0.09 : 0.030) && ratio > 0.7) { ratio = max(0.7, ratio * 0.82); S.q = max(0.5, S.q * 0.85); size(); } slow = n = 0; } } frame(dt); }
  // шейдеры собираются в фоне, до первого кадра: иначе страница замирает на несколько секунд
  async function prepare() {
    waiting = true; try { await compileAll(); } finally { waiting = false; }
  }
  async function compileAll() {
    const rest = () => new Promise((r) => setTimeout(r, 30));
    const compile = async (what) => { renderer.setRenderTarget(rt); const ready = renderer.compileAsync(what, camera); renderer.setRenderTarget(null); await ready; await rest(); };
    await rest(); await compile(envScene); if (busy) return;
    update(0); first = true; await rest(); if (busy) return; await compile(scene);
  }
  return { prepare, fit, onFrame(f) { shown = f; } /* отражение под списком: картинку можно взять только сразу после кадра */, set: (o) => { Object.assign(S, o); }, start() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } }, stop() { running = false; }, snap() { first = true; }, frame,
    dispose() { running = false; busy = true; watch.disconnect(); ctl.dispose(); scene.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } }); mirror.dispose(); env?.dispose(); pm.dispose(); comp.dispose(); renderer.dispose(); renderer.forceContextLoss(); }, S, folk, camera, ctl, get ratio() { return ratio; } };
}
