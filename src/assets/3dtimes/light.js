// Живая 3D-сцена: мечеть, небо, солнце, луна, звёзды, дождь, снег, ветер.
// Собрана из картинки, разложенной по глубине. Команды те же, что у прежней scene.js.
//
//   const scene = createScene(canvas);
//   scene.set(skyFromTimes(now, { fajr, sunrise, maghrib, isha }));  // минуты от полуночи в выбранном городе
//   scene.set({ weather: 'rain', wind: 8 });                         // clear | clouds | rain | snow, ветер в м/с (0-20)
//   scene.set({ blue: 1 });                                          // 0 небо в цветах сайта, 1 как в жизни
//   scene.set({ word: 'SALAM' });                                    // слово огнями между минаретами, '' убирает его
//   scene.set({ bottom: 0 });                                        // сколько px снизу закрыто панелью (для телефона)
//   scene.start();  scene.stop();  scene.dispose();                  // dispose при уходе со страницы
//
// Исходник пользователя: scene_3.js. Наши правки поверх него помечены словом «наше», при новой версии их переносить.
import * as THREE from 'three';
import sky from './light/sky.jpg';
import snow from './light/snow.jpg';
import fg from './light/fg.webp';
import base from './light/base.webp';

const IMAGES = { sky, snow, fg, base };

const { sin, cos, PI, min, max, abs, sqrt, exp } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const mix3 = (a, b, k) => a.map((x, i) => lerp(x, b[i], k)), mul3 = (a, m) => a.map((x) => x * m);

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
for (const T of [WARM, BLUE]) for (const r of T) for (let i = 1; i < 6; i++) r[i] = rgb(r[i]);
const GREY = [['#6f655a', '#92867a', '#c4b6a4', '#d8c8b2'], ['#626b74', '#8a939b', '#bcc3c7', '#d0d6d9']].map((a) => a.map(rgb));
function sample(T, phi) {
  phi = clamp(phi, -1, 2);
  let i = 0; while (i < T.length - 2 && phi > T[i + 1][0]) i++;
  const a = T[i], b = T[i + 1], k = clamp((phi - a[0]) / (b[0] - a[0]));
  return a.map((x, j) => (j > 0 && j < 6 ? mix3(x, b[j], k) : lerp(x, b[j], k)));
}
//                облачность  дождь  снег  сколько солнца  дымка
const WEATHER = {
  clear: { cover: 0.34, rain: 0, snow: 0, sun: 1, fog: 0.10, grey: 0 },
  clouds: { cover: 0.72, rain: 0, snow: 0, sun: 0.42, fog: 0.14, grey: 0.4 },
  rain: { cover: 0.98, rain: 1, snow: 0, sun: 0.07, fog: 0.30, grey: 0.82 },
  snow: { cover: 0.94, rain: 0, snow: 1, sun: 0.12, fog: 0.34, grey: 0.7 }
};

/* ---------- картинка в пространстве ---------- */
// HZ линия горизонта, EYE высота глаз, WALL подножие стены, FX и FY угол зрения снимка
const HZ = 0.78, EYE = 3, WALL = 0.846, FX = 1.6, FY = 0.9;
const groundZ = (v) => EYE / (FY * (v - HZ)), Z0 = groundZ(WALL);
const at = (u, v, z) => new THREE.Vector3((u - 0.5) * FX * z, (HZ - v) * FY * z, -z);
const px = (x, y, z) => at(x / 2576, y / 1449, z);
// деревья и фонари: b подножие, r место на снимке, t место в атласе
const CARDS = [{"n":"R1","b":1.0179,"r":[0.7937,0.2569,1.0664,1.0],"t":[0.0,0.0,0.34082,0.71476]},{"n":"R2","b":0.9827,"r":[0.6191,0.4806,0.7789,0.9875],"t":[0.34277,0.0,0.54248,0.48765]},{"n":"L1","b":0.8854,"r":[-0.0664,0.5389,0.0738,0.8903],"t":[0.54443,0.0,0.71973,0.33801]},{"n":"R4","b":0.9227,"r":[0.7691,0.6069,0.9125,0.9299],"t":[0.72168,0.0,0.90088,0.31062]},{"n":"L3","b":0.8751,"r":[0.1441,0.5889,0.2297,0.8799],"t":[0.0,0.71743,0.10693,0.99732]},{"n":"L2","b":0.9034,"r":[0.0445,0.6444,0.1773,0.9083],"t":[0.10889,0.71743,0.2749,0.97127]},{"n":"R3","b":0.9282,"r":[0.6133,0.6875,0.693,0.9333],"t":[0.27686,0.71743,0.37646,0.95391]},{"n":"R5","b":0.9745,"r":[0.9125,0.7736,0.9387,0.9792],"t":[0.37842,0.71743,0.41113,0.91517]},{"n":"L4","b":0.8558,"r":[0.2152,0.6806,0.3016,0.8618],"t":[0.41309,0.71743,0.521,0.89179]},{"n":"lamp7","b":0.9972,"r":[0.5078,0.8382,0.5281,1.0],"t":[0.52295,0.71743,0.54834,0.87307]},{"n":"lamp6","b":0.971,"r":[0.0531,0.8299,0.0715,0.9757],"t":[0.55029,0.71743,0.57324,0.85771]},{"n":"lamp5","b":0.9441,"r":[0.5328,0.8167,0.5492,0.9486],"t":[0.5752,0.71743,0.5957,0.84436]},{"n":"lamp2","b":0.9268,"r":[0.1555,0.8146,0.1711,0.9313],"t":[0.59766,0.71743,0.61719,0.82967]},{"n":"lamp4","b":0.9089,"r":[0.55,0.8028,0.5637,0.9125],"t":[0.61914,0.71743,0.63623,0.82298]},{"n":"lamp0","b":0.8972,"r":[0.2281,0.7972,0.2418,0.9014],"t":[0.63818,0.71743,0.65527,0.81764]},{"n":"lamp3","b":0.8834,"r":[0.5617,0.7903,0.5746,0.8854],"t":[0.65723,0.71743,0.67334,0.80895]},{"n":"lamp1","b":0.8744,"r":[0.282,0.7889,0.2938,0.8764],"t":[0.67529,0.71743,0.68994,0.80161]}];
const isLamp = (c) => c.n.startsWith('lamp');
// провода между минаретами: кубическая кривая, затем x от и до
const WIRES = [[1.4485097892715879e-08,-0.00036166325923013944,0.7991802927893835,267.4455833109819,750,1756],[1.340471368255705e-08,-0.00031853781003392896,0.7070956957157585,455.5369899830441,754,1645],[4.1771769758518295e-09,-0.00015912989529540263,0.34463679020762195,489.25117823836723,738,1756]];
const curve = (c, x) => ((c[0] * x + c[1]) * x + c[2]) * x + c[3];

/* ---------- связь с данными сайта ---------- */
// now и времена молитв: минуты от полуночи (может быть дробным), в часовом поясе города.
export function skyFromTimes(now, { fajr, sunrise, maghrib, isha }, date = new Date()) {
  const phi = now < fajr ? -1 : now < sunrise ? (now - sunrise) / (sunrise - fajr) : now < maghrib ? (now - sunrise) / (maghrib - sunrise) : now < isha ? 1 + (now - maghrib) / (isha - maghrib) : 2;
  const night = 1440 - maghrib + sunrise, moon = (now >= maghrib ? now - maghrib : now + 1440 - maghrib) / night;
  const phase = (((date / 864e5 - 10962.76) / 29.530588) % 1 + 1) % 1; // 0 новолуние, 0.5 полнолуние
  return { phi, moon: clamp(moon), phase };
}
// код погоды WMO (его отдаёт, например, Open-Meteo) -> состояние сцены
export function weatherFromCode(code) {
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 51) return 'rain';
  return code >= 3 ? 'clouds' : 'clear';
}

/* ---------- сборка ---------- */
// phone (наше): функция, на телефоне отдаёт низ видимой части неба в пикселях холста
export function createScene(canvas, phone) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const scene = new THREE.Scene(), camera = new THREE.Camera(); camera.matrixAutoUpdate = false;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) }), f = (value = 0) => ({ value });

  /* текстуры */
  const loader = new THREE.TextureLoader(), waits = [], texs = [];
  const tex = (k) => { let t; waits.push(new Promise((ok, no) => { t = loader.load(IMAGES[k], ok, undefined, no); })); t.anisotropy = renderer.capabilities.getMaxAnisotropy(); texs.push(t); return { value: t }; };

  /* огни: положение и дальность, сила */
  const LP = [], LS = [], light = (p, r, s) => { LP.push(new THREE.Vector4(p.x, p.y, p.z, r)); LS.push(s); };
  const lamps = CARDS.filter(isLamp), heads = lamps.map((c) => at((c.r[0] + c.r[2]) / 2, c.r[1] + (c.r[3] - c.r[1]) * 0.19, groundZ(c.b)));
  const porch = [[786, 1132], [917, 1132], [1052, 1133], [1184, 1088], [1334, 1135], [1479, 1135]].map(([x, y]) => px(x, y, Z0 - 0.6));
  heads.forEach((p) => light(p, 4.2, 1.5)); porch.forEach((p) => light(p, 3.6, 1.7)); const NEAR = LP.length;
  for (const [x, y, r, s] of [[1140, 850, 7, 0.75], [1440, 850, 7, 0.75], [1290, 800, 8, 0.75], [1000, 1000, 6, 0.75], [1420, 1000, 6, 0.75], [708, 900, 4.5, 0.8], [712, 700, 4.5, 0.8], [715, 600, 4.5, 0.8], [1795, 700, 4.5, 0.8], [1795, 570, 4.5, 0.8]]) light(px(x, y, Z0 - 1), r, s);
  // деревья бросают тень
  const cast = CARDS.filter((c) => !isLamp(c)), NC = cast.length;

  const U = {
    uT: f(), uWT: f(), uW: f(0.25), uSnow: f(), uWet: f(0.12), uRain: f(), uFall: f(), uOn: f(), uNight: f(), uCover: f(0.3), uSunI: f(), uFog: f(0.1), uVeil: f(), uPhase: f(0.5), uBlue: f(), uBird: f(1),
    uZen: v3(), uMid: v3(), uHor: v3(), uGlo: v3(), uSunC: v3(), uAmb: v3(1, 1, 1), uNgt: v3(), uSun: v3(0, 1, -1), uMoon: v3(0, 1, -1), uCam: v3(), uSkyS: { value: new THREE.Vector2() }, uBaseS: { value: new THREE.Vector2() }, uFall3: v3(), uOff: { value: new THREE.Vector2() }, uView: { value: new THREE.Vector4(0, 0, 1, 1) }, uPR: f(1),
    uSky: tex('sky'), uBase: tex('base'), uFg: tex('fg'), uMask: tex('snow'), uLP: { value: LP }, uLS: { value: LS },
    uCR: { value: cast.map((c) => new THREE.Vector4(...c.r)) }, uCT: { value: cast.map((c) => new THREE.Vector4(...c.t)) }, uCZ: { value: cast.map((c) => groundZ(c.b)) }
  };
  const GL = `
precision highp float;
uniform float uT,uWT,uW,uSnow,uWet,uRain,uFall,uOn,uNight,uCover,uSunI,uFog,uVeil,uPhase,uBlue,uBird,uPR;
uniform vec3 uZen,uMid,uHor,uGlo,uSunC,uAmb,uNgt,uSun,uMoon,uCam;uniform vec2 uOff,uSkyS,uBaseS;uniform vec4 uView;
uniform sampler2D uSky,uBase,uFg,uMask;uniform vec4 uLP[${LP.length}];uniform float uLS[${LP.length}];
uniform vec4 uCR[${NC}],uCT[${NC}];uniform float uCZ[${NC}];
float mir(float x){return abs(mod(x+1.,2.)-1.);}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),g=fract(p);g=g*g*(3.-2.*g);return mix(mix(h21(i),h21(i+vec2(1,0)),g.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),g.x),g.y);}
vec2 toUv(vec3 p){return vec2(p.x/(${FX}*-p.z)+.5,${HZ}-p.y/(${FY}*-p.z));}
vec2 plane(vec2 q){return vec2((q.x-.5)*${FX},(${HZ}-q.y)*${FY});}
float low(){return 1.-.72*smoothstep(.05,.42,uSun.y);}
vec2 dirP(vec3 d){return d.xy/max(-d.z,.001);}
/* облака взяты со снимка, цвет и количество считаются */
float puff(vec2 q){q.y=.78-(.78-q.y)*.78/(.78-min(0.,uView.y));q+=uOff+vec2(sin(q.y*9.+uT*.05),sin(q.x*7.+uT*.04))*.006;return smoothstep(.56,.80,lum(texture2D(uSky,vec2(mir(q.x),1.-mir(q.y))).rgb));}
float cover(float l,float h){float lo=mix(.72,-.45,uCover);return smoothstep(lo,lo+.55,l)*mix(.75,1.,smoothstep(0.,.25,h));}
/* небо смещается вместе с камерой: солнце и звёзды как бесконечно далёкие, облака над головой сильнее */
vec3 skyCol(vec2 q){
  vec2 t=plane(q-uSkyS);float h=max(t.y,0.);
  vec3 c=mix(uHor,uMid,smoothstep(0.,.32,h));c=mix(c,uZen,smoothstep(.18,.95,h));
  vec2 s=t-dirP(uSun);float r=length(s);
  c+=uGlo*uSunI*low()*(.10*exp(-r*2.6)+.20*exp(-r*7.));c+=uGlo*.20*exp(-abs(s.x)*2.2)*exp(-h*6.)*clamp(uSunI+.35*(1.-uNight),0.,1.);
  float l=puff(q-uSkyS*(1.+1.6*h)),dn=cover(l,h)*(1.-.75*uSunI*exp(-r*r*60.));vec3 stuff=vec3(0.);
  if(uNight>.01){
    vec2 g=t*52.,i=floor(g),e=fract(g)-.5;float k=h21(i);vec2 o=vec2(h21(i+3.1),h21(i+7.7))*.7-.35;
    c+=step(.80,k)*smoothstep(.075,0.,length(e-o))*(.45+.55*sin(uT*(1.+k*2.)+k*60.))*mix(vec3(1.,.9,.76),vec3(.85,.9,1.),uBlue)*smoothstep(.45,.95,uNight)*(1.-dn)*(1.-uVeil)*smoothstep(.02,.2,h);
    vec2 m=(t-dirP(uMoon))/.030;float r2=dot(m,m),a=uPhase*6.28318;
    if(r2<400.){vec3 n=vec3(m,sqrt(max(0.,1.-r2)));float lit=smoothstep(-.05,.18,dot(n,vec3(sin(a),0.,-cos(a)))),mare=.78+.35*vn(m*2.1+5.)*vn(m*4.+2.);
      c=mix(c,max(c,vec3(1.,.93,.80)*mare*lit),smoothstep(1.,.90,r2)*uNight*(1.-dn*.3)*(1.-uVeil));
      c+=vec3(1.,.84,.62)*(1.-uVeil*.85)*uNight*(.05+.30*(.5-.5*cos(a)))*(.40*exp(-r2*.06)+.16*exp(-r2*.010));}
  }
  c+=uSunC*uSunI*(1.-dn*.75)*(smoothstep(.034+.02*uCover*uCover,.029-.02*uCover*uCover,r)*1.4+.6*exp(-r*20.));
  vec3 hi=mix(uHor,uGlo,.6)*(1.-.45*uNight)*(1.+.22*exp(-r*3.)*uSunI*low()),sh=mix(mix(uMid,uZen,.4),uHor,.42)*.90;
  return mix(c,mix(sh,hi,clamp(l*.85+.12+.3*exp(-r*4.)*uSunI,0.,1.)),dn*mix(.80,.96,uCover));
}
vec3 glowAt(vec3 p){vec3 s=vec3(0.);if(uOn<.01)return s;for(int i=0;i<${LP.length};i++){vec3 d=p-uLP[i].xyz;d.z*=.7;float r=uLP[i].w,q=dot(d,d)/(r*r);s+=uLS[i]*vec3(1.,.66,.33)/((1.+q*3.)*(1.+q));}return s;}
/* снимок приводится к нейтральному свету и освещается заново */
vec3 shade(vec3 c,vec3 p,float sun){
  float l=lum(c);vec3 wb=c*vec3(1.04,1.13,1.33);
  vec3 day=wb*uAmb;day=mix(day,day*day*(3.-2.*day),.40*uSunI);
  vec2 s=dirP(uSun);float side=exp(-abs(p.x/-p.z-s.x)*1.1);day*=1.+uSunI*(sun*mix(vec3(.10),uSunC*.26,.8)*side-.07);
  vec3 r=mix(day,mix(vec3(l),wb,.35)*uNgt,uNight)+wb*glowAt(p)*.95*uOn;
  return mix(r,mix(uHor,uMid,.3),clamp(smoothstep(9.,75.,-p.z)*uFog,0.,1.));
}
const vec3 SNOW=vec3(.875,.80,.69);`;
  const VS = 'varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const mats = [], mat = (vs, fs, o = {}) => { const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: GL + fs, transparent: true, depthTest: false, depthWrite: false, ...o }); mats.push(m); return m; };
  let order = 0; const put = (g, m, T = THREE.Mesh) => { const o = new T(g, m); o.frustumCulled = false; o.renderOrder = order++; scene.add(o); return o; };
  const geo = (o, index) => { const g = new THREE.BufferGeometry(); for (const k in o) g.setAttribute(k, new THREE.Float32BufferAttribute(o[k][0], o[k][1])); if (index) g.setIndex(index); return g; };
  const grid = (nx, ny, add) => { const ix = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { add(i / nx, j / ny); if (i < nx && j < ny) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } } return ix; };

  /* небо, солнце, луна, звёзды */
  put(new THREE.PlaneGeometry(2, 2), mat('varying vec2 q;uniform vec4 uView;void main(){q=mix(uView.xy,uView.zw,vec2(uv.x,1.-uv.y));gl_Position=vec4(position.xy,0.,1.);}', 'varying vec2 q;void main(){gl_FragColor=vec4(skyCol(q),1.);}'));

  /* птицы */
  { const p = [], id = []; for (let i = 0; i < 26; i++) for (const v of [[-1, 0], [0, 0], [0, 1], [1, 0], [0, 0], [0, 1]]) { p.push(v[0], v[1], 0); id.push(i); }
    put(geo({ position: [p, 3], i: [id, 1] }), mat(`attribute float i;uniform float uT;void main(){float r=fract(sin(i*12.98)*4375.5),r2=fract(sin(i*78.2)*937.1);
     float a=(uT*.055+r*.13+step(16.,i)*.5)*6.283;vec3 c=vec3(cos(a)*34.+r2*7.,25.+r*8.+sin(a*2.+r*4.)*2.5,-70.+sin(a)*16.);
     float g=sin(uT*(7.+r*3.)+r*20.)*smoothstep(-.4,.3,sin(uT*.5+r2*20.));vec3 d=normalize(vec3(-sin(a),0.,cos(a)*.5));
     vec3 p=c+vec3(position.x*.62*(.6+.4*abs(d.x)),abs(position.x)*(g*.42+.1)+position.y*.16,0.)+d*position.y*.2;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    'void main(){gl_FragColor=vec4(mix(vec3(.12,.09,.08),uHor,.12),.8*uBird);}', { side: THREE.DoubleSide })); }

  /* мечеть с рельефом и площадь */
  { const relief = (u, v) => { const x = u * 2576, y = v * 1449, m = ss(752, 790, x) * (1 - ss(1730, 1765, x));
      const back = (1 - ss(610, 672, x) + ss(1850, 1900, x)) * ss(1200, 1080, y) * 16; return Z0 + back + m * (ss(1045, 960, y) * 7 + ss(930, 860, y) * 9 + ss(850, 790, y) * 6) - ss(1060, 1075, x) * (1 - ss(1300, 1315, x)) * ss(970, 990, y) * 1.5 * (1 - ss(1200, 1226, y)); };
    const p = [], ix = grid(260, 160, (a, b) => { const j = b * 160, v = j <= 110 ? 0.12 + (WALL - 0.12) * j / 110 : WALL + 0.72 * ((j - 110) / 50) ** 1.4, u = -0.25 + 1.5 * a, q = at(u, v, v > WALL + 1e-6 ? groundZ(v) : relief(u, v)); p.push(q.x, q.y, q.z); });
    put(geo({ position: [p, 3] }, ix), mat(VS, `varying vec3 P;
float ring(vec2 w){float s=0.;for(int k=0;k<2;k++){vec2 g=w*(1.3+float(k)*.7)+float(k)*17.,i=floor(g);float r=h21(i+float(k)*9.),e=uT*.9+r*7.,t=fract(e);vec2 o=vec2(.3+.4*h21(i+floor(e)),.3+.4*r);s+=smoothstep(.05,0.,abs(length(fract(g)-o)-t*.42))*(1.-t);}return s;}
/* тени: луч от плитки к солнцу через деревья и мечеть */
float shadow(vec3 p){vec3 d=uSun;if(d.y<.004||uSunI<.02)return 0.;float s=0.;
  for(int i=0;i<${NC};i++){float k=(-uCZ[i]-p.z)/d.z;if(k<.02)continue;vec2 q=toUv(p+d*k);vec4 r=uCR[i],t=uCT[i];vec2 e=(q-r.xy)/(r.zw-r.xy);if(e.x<0.||e.y<0.||e.x>1.||e.y>1.)continue;vec2 a=mix(t.xy,t.zw,e);s=max(s,textureLod(uFg,vec2(a.x,1.-a.y),1.5+min(k*.12,2.5)).a);}
  float k=(-${Z0.toFixed(3)}-p.z)/d.z;vec2 q=toUv(p+d*k);if(q.y>0.&&q.x>0.&&q.x<1.)s=max(s,textureLod(uBase,vec2(q.x,1.-q.y),2.+min(k*.05,2.)).a);return s;}
void main(){vec2 q=toUv(P);vec2 m=vec2(mir(q.x),q.y>1.?1.-abs(mod(q.y-1.+.1,.2)-.1):q.y);vec4 s=texture2D(uBase,vec2(m.x,1.-m.y));vec3 c=s.rgb;float l=lum(c);
 bool gr=P.y<-${(EYE - 0.02).toFixed(2)};float sn=0.;
 if(uSnow>.003){float n=vn(P.xz*.55)*.6+vn(P.xz*2.1)*.4;sn=gr?smoothstep(0.,.35,uSnow*1.4-n)*.94:texture2D(uMask,vec2(m.x,1.-m.y)).r*smoothstep(.0,.5,uSnow*1.3-.5*vn(q*260.))*.92;c=mix(c,SNOW*(.88+.22*l+(gr?.10*(vn(P.xz*1.3)-.5):0.)),sn);}
 float shd=gr?shadow(P):0.;
 if(gr)c*=1.-.22*uWet*(1.-sn);
 vec3 r=shade(c,P,gr?1.-shd:.35);if(gr)r*=1.-.34*shd*uSunI*(1.-uNight);
 if(gr){
  float wet=(.10+.60*uWet)*(1.-.92*sn);float rg=uRain>.01?ring(P.xz)*uRain:0.;
  vec3 D=normalize(P-uCam);float t=(-${Z0.toFixed(3)}-P.z)/D.z;vec2 w=vec2((l-.4)*.9+rg*.5,(l-.4)*3.)*(1.-sn)+vec2(sin(P.z*5.+uT)*.05,0.)*uWet*uW*2.;
  vec3 Q=P+vec3(D.x,-D.y,D.z)*t;Q.xy+=w;vec2 rq=toUv(Q);vec4 b=textureLod(uBase,vec2(mir(rq.x),1.-clamp(rq.y,0.,.845)),1.5);
  float fr=pow(1.-clamp(-D.y,0.,1.),3.)*smoothstep(.10,.45,l+.1);r=mix(r,mix(skyCol(rq),shade(b.rgb,Q,.3),b.a),wet*fr*.85);
  if(uOn>.01){vec3 g=vec3(0.);for(int i=0;i<${NEAR};i++){vec3 lp=uLP[i].xyz;float k=(lp.z-P.z)/D.z;if(k<0.)continue;vec3 e=P+vec3(D.x,-D.y,D.z)*k-lp;e.xy+=w*.35;g+=exp(-e.x*e.x*9.-e.y*e.y*.55)*uLS[i]*vec3(1.,.68,.34);}r+=g*uOn*(.22+wet)*(.4+l)*(1.-.85*sn);}
  r+=rg*.10*mix(vec3(1.),uHor,.5)*(1.-uNight*.6);
 }
 gl_FragColor=vec4(r,s.a);}`)); }

  /* провода, огоньки и слово: качаются от ветра */
  const SWING = `uniform float uT,uWT,uW;attribute vec2 a;vec3 swing(vec3 p){float e=4.*a.x*(1.-a.x)*a.y;return p+vec3(e*(uW*uW*1.3+sin(uWT*1.6+a.x*3.)*(.04+.45*uW)),e*sin(uWT*2.1+a.x*5.)*(.02+.28*uW),0.);}`;
  const dotVS = `${SWING}attribute vec2 k;uniform float uPR;varying float K;void main(){K=k.y;vec4 p=viewMatrix*vec4(swing(position),1.);gl_Position=projectionMatrix*p;gl_PointSize=max(1.5,k.x*uPR/-p.z);}`;
  const wireM = mat(`${SWING}void main(){gl_Position=projectionMatrix*viewMatrix*vec4(swing(position),1.);}`, 'void main(){gl_FragColor=vec4(mix(vec3(.2,.16,.13),vec3(.48,.42,.36),uNight),.5);}');
  const wireGeo = (list) => { const p = [], a = []; for (const [fn, x0, x1, amp] of list) for (let i = 0; i < 48; i++) for (const t of [i / 48, (i + 1) / 48]) { const x = lerp(x0, x1, t), q = px(x, fn(x), Z0); p.push(q.x, q.y, q.z); a.push(t, amp); } return geo({ position: [p, 3], a: [a, 2] }); };
  put(wireGeo(WIRES.map((w) => [(x) => curve(w, x), w[4], w[5], 1])), wireM, THREE.LineSegments);
  const glowM = mat(dotVS, `varying float K;void main(){float d=length(gl_PointCoord-.5)*2.,h=pow(max(0.,1.-d),2.6);gl_FragColor=vec4((vec3(1.,.68,.34)*h+vec3(1.,.9,.7)*smoothstep(.16,.03,d))*uOn*K,1.);}`, { blending: THREE.AdditiveBlending });
  const glow = (list) => put(geo({ position: [list.flatMap((q) => [q[0].x, q[0].y, q[0].z]), 3], a: [list.flatMap((q) => [q[3] || 0, q[3] ? 1 : 0]), 2], k: [list.flatMap((q) => [q[1], q[2]]), 2] }), glowM, THREE.Points);
  const bulbs = []; for (const w of WIRES.slice(0, 2)) for (let i = 0; i < 46; i++) { const t = (i + 0.5) / 46, x = lerp(w[4], w[5], t); bulbs.push([px(x, curve(w, x) + 7, Z0), 0.75, 0.8, t]); }
  // сами лампочки, видны и днём
  put(geo({ position: [bulbs.flatMap((q) => [q[0].x, q[0].y, q[0].z]), 3], a: [bulbs.flatMap((q) => [q[3], 1]), 2], k: [bulbs.flatMap(() => [0.17, 1]), 2] }), mat(dotVS, 'void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(1.,.95,.82)*max(uAmb.r,.3),vec3(1.,.9,.7),uOn),smoothstep(1.,.6,d)*.9);}'), THREE.Points);
  glow([...bulbs, ...porch.map((p) => [p, 3.6, 0.7])]);
  const wordP = put(geo({ position: [[0, 0, 0], 3], a: [[0, 0], 2], k: [[0, 0], 2] }), mat(dotVS, `varying float K;void main(){float d=length(gl_PointCoord-.5)*2.,on=.92+.08*uOn,tw=.86+.14*sin(uT*2.3+K*40.);
    gl_FragColor=vec4(mix(vec3(.36,.17,.03),mix(vec3(1.,.70,.30),vec3(1.,.93,.74),smoothstep(.45,.1,d))*tw,smoothstep(.25,.6,uNight)),(smoothstep(.42,.22,d)+pow(max(0.,1.-d),2.5)*.55*uOn)*on);}`), THREE.Points);
  const wordW = put(wireGeo([[() => 500, 717, 1791, 1]]), wireM, THREE.LineSegments);
  // наше: длинная фраза в две или три строки, а на телефоне слово правее и уже, иначе оно уходит под часы и флаги
  const MID = phone ? 1385 : 1255, ROOM = phone ? 660 : 860;
  // слова по строкам так, чтобы самая длинная строка была короче всего
  const linesOf = (w, n) => {
    const words = w.split(' '); let best = null; if (words.length < n) return null;
    const go = (from, left, done) => {
      if (left === 1) { const all = [...done, words.slice(from).join(' ')], size = max(...all.map((l) => l.length)); if (!best || size < best.size) best = { all, size }; return; }
      for (let to = from + 1; to <= words.length - left + 1; to++) go(to, left - 1, [...done, words.slice(from, to).join(' ')]);
    };
    go(0, n, []); return best.all;
  };
  function dotsOf(w, _, all) {
    const R = 15, cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }), font = `600 ${R * 1.36}px system-ui,"Segoe UI",Roboto,Arial,sans-serif`, rtl = /[\u0590-\u08ff]/.test(w), txt = rtl ? w : [...w].join(all.join(' ').length > 16 ? '\u200a' : '\u200a\u200a');
    x.font = font; const cw = Math.ceil(x.measureText(txt).width) + 4; cv.width = cw; cv.height = R * 2; x.font = font; x.fillStyle = '#fff'; if (rtl) { x.textAlign = 'center'; x.fillText(txt, cw / 2, R * 1.35); } else x.fillText(txt, 2, R * 1.45);
    const d = x.getImageData(0, 0, cw, R * 2).data; let first = R * 2, last = 0; // строки с огнями
    for (let j = 0; j < R * 2; j++) for (let i = 0; i < cw; i++) if (d[(j * cw + i) * 4 + 3] > 125) { first = min(first, j); last = j; }
    return { cw, d, first: min(first, last), rows: max(1, last - min(first, last) + 1) };
  }
  function setWord(w) {
    w = String(w || '').trim().replace(/\s+/g, ' ').slice(0, 60); wordP.visible = wordW.visible = !!w; if (!w) return;
    // нити: верхняя привязана под полумесяцами, остальные к стенам минаретов; буквы занимают место между ней и верхушкой купола (605)
    // сколько строк: где буквы крупнее
    const plan = (texts) => {
      const GAP = texts.length > 2 ? 5 : 8, lines = texts.map(dotsOf), sag = lines.length > 1 ? 14 : 30, top = 435 + sag;
      return { lines, sag, top, GAP, step: min(7, ROOM / max(...lines.map((l) => l.cw)), (603 - top - GAP * (2 * lines.length - 1)) / lines.reduce((n, l) => n + l.rows, 0)) };
    };
    const { lines, sag, top, step, GAP } = [1, 2, 3].map((n) => linesOf(w, n)).filter(Boolean).map(plan).reduce((x, y) => (y.step > x.step ? y : x));
    const at0 = (mid) => (x) => { const t = (x - 1255) / 538; return mid - sag * t * t - 15 * t; };
    const rope = (mid) => { const f = at0(mid), l = f(717), r = f(1793); return [f, 717 + 17 * clamp((l - 450) / 110), 1791 - 19 * clamp((r - 420) / 130), 1]; };
    const p = [], a = [], k = [], ropes = [rope(top)]; let y = top;
    for (const { cw, d, first, rows } of lines) {
      const L = MID - cw * step / 2, f = at0(y + GAP);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cw; i++) if (d[((j + first) * cw + i) * 4 + 3] > 125) { const X = L + i * step, q = px(X, f(X) + (j + 0.5) * step, Z0); p.push(q.x, q.y, q.z); a.push((X - 717) / 1074, 1); k.push(step * Z0 * FX / 2576 * (phone ? 4.4 : 3.15), Math.random()); }
      y += GAP * 2 + rows * step; ropes.push(rope(y));
    }
    wordP.geometry.dispose(); wordP.geometry = geo({ position: [p.length ? p : [0, 0, 0], 3], a: [a.length ? a : [0, 0], 2], k: [k.length ? k : [0, 0], 2] });
    wordW.geometry.dispose(); wordW.geometry = wireGeo(ropes);
  }

  /* деревья и фонари, от дальних к ближним */
  const cardM = mat(`uniform float uT,uWT,uW;attribute vec2 w;varying vec3 P;varying vec2 q;varying vec2 k;void main(){P=position;q=uv;k=w;vec3 p=position;float h=w.x,ph=P.z*.7,g=.55+.45*sin(uWT*.55-p.x*.06+ph),o=sin(uWT*1.7+ph+p.x*.35)*.5+sin(uWT*2.9+ph*1.7+p.y)*.25;
     p.x+=h*h*(uW*uW*.75*g+(.03+uW*.26)*o)+h*sin(uWT*6.+p.x*3.+p.y*4.)*.035*uW;p.y+=h*(sin(uWT*2.3+p.x*2.)*(.01+.05*uW)-h*uW*uW*.10*g);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  `varying vec3 P;varying vec2 q;varying vec2 k;void main(){vec4 s=texture2D(uFg,vec2(q.x,1.-q.y));vec3 c=s.rgb;float l=lum(c);c*=1.-.14*uWet;
     if(uSnow>.003)c=mix(c,SNOW,k.y*smoothstep(.0,.6,uSnow*1.2-.35*vn(P.xy*6.))*smoothstep(.20,.42,l+.10*k.x)*.88);
     float rim=uSunI*k.x*exp(-length(P.xy/-P.z-dirP(uSun))*2.4);vec3 r=shade(c,P,.6);r+=uSunC*c*rim*.55;gl_FragColor=vec4(r,s.a);}`);
  const stand = [...CARDS.map((c) => [groundZ(c.b), () => { const z = groundZ(c.b), [u0, v0, u1, v1] = c.r, [a0, b0, a1, b1] = c.t, lamp = isLamp(c), p = [], t = [], w = [], ix = grid(14, 14, (i, j) => { const q = at(lerp(u0, u1, i), lerp(v0, v1, j), z); p.push(q.x, q.y, q.z); t.push(lerp(a0, a1, i), lerp(b0, b1, j)); w.push(lamp ? 0 : ss(0.62, 0.1, j), lamp ? 0 : 1); });
      put(geo({ position: [p, 3], uv: [t, 2], w: [w, 2] }, ix), cardM); if (lamp) glow([[heads[lamps.indexOf(c)], 2.7, 0.8]]); }])];
  stand.sort((a, b) => b[0] - a[0]).forEach((s) => s[1]());

  /* лучи солнца сквозь купола и минареты */
  const raysO = put(new THREE.PlaneGeometry(2, 2), mat('varying vec2 q;uniform vec4 uView;void main(){q=mix(uView.xy,uView.zw,vec2(uv.x,1.-uv.y));gl_Position=vec4(position.xy,0.,1.);}', `varying vec2 q;void main(){vec2 s=dirP(uSun);vec2 e=vec2(s.x/${FX}+.5,${HZ}-s.y/${FY})+uSkyS;vec2 d=(e-q+uBaseS)/16.;vec2 p=q-uBaseS+d*h21(gl_FragCoord.xy*.013);float a=0.;
     for(int i=0;i<16;i++){a+=1.-textureLod(uBase,vec2(clamp(p.x,0.,1.),1.-clamp(p.y,0.,1.)),2.5).a;p+=d;}a/=16.;float r=length(plane(q-uSkyS)-s);
     gl_FragColor=vec4(uSunC*uSunI*a*a*low()*(.26*exp(-r*2.6)+.20*exp(-r*7.)),1.);}`, { blending: THREE.AdditiveBlending }));

  /* листья */
  const LN = 90, leavesO = (() => { const p = [], id = []; for (let i = 0; i < LN; i++) for (const v of [[-1, 0], [0, -0.55], [0, 0.55], [1, 0], [0, 0.55], [0, -0.55]]) { p.push(v[0], v[1], 0); id.push(i); }
    return put(geo({ position: [p, 3], i: [id, 1] }), mat(`attribute float i;uniform float uT,uWT;varying float r;varying vec3 P;void main(){r=fract(sin(i*12.98)*4375.5);float b=fract(sin(i*78.2)*937.1),c=fract(sin(i*3.7)*5371.3);
     float t=fract(uWT*(.035+.02*b)+c),z=-(16.+c*26.);vec3 o=vec3((r-.5)*1.6*-z+t*9.-4.+sin(t*18.+b*6.)*.9,mix(8.,-3.,t),z+cos(t*15.)*.6);float a=uWT*(1.+b*1.4)+b*9.,e=uWT*(1.4+r)+r*9.;
     vec3 v=vec3(position.x*cos(a)-position.y*sin(a),position.x*sin(a)+position.y*cos(a),0.);v.y*=.35+.65*abs(cos(e));P=o;gl_Position=projectionMatrix*viewMatrix*vec4(o+v*.12,1.);}`,
    'varying float r;varying vec3 P;void main(){gl_FragColor=vec4(shade(mix(vec3(.50,.27,.10),vec3(.62,.47,.17),r),P,.7),.95);}', { side: THREE.DoubleSide })); })();

  /* дождь и снег. uFall3: накопленный путь по ветру и вниз, в z наклон струй */
  const RN = 5000, rainO = (() => { const p = [], e = []; for (let i = 0; i < RN; i++) { const z = 2.5 + Math.random() ** 1.4 * 42, x = Math.random(), y = Math.random(); for (const k of [0, 1]) { p.push(x, y, -z); e.push(k); } }
    return put(geo({ position: [p, 3], e: [e, 1] }), mat(`attribute float e;uniform vec3 uFall3;varying float a;void main(){float z=-position.z,X=2.4*z;float y=mod(position.y*26.-uFall3.y*(.85+.3*position.x),26.);
     float x=(fract(position.x+uFall3.x/X)-.5)*X;a=1.-e*.85;vec3 p=vec3(x,y-3.,position.z)+vec3(-uFall3.z,1.,0.)*.62*e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, 'varying float a;void main(){gl_FragColor=vec4(mix(uHor,vec3(1.),.35)*mix(1.,.8,uNight)+.12*uNight,a*.34*uRain);}'), THREE.LineSegments); })();
  const SN = 6000, snowO = (() => { const p = [], k = []; for (let i = 0; i < SN; i++) { p.push(Math.random(), Math.random(), -(2.5 + Math.random() ** 1.3 * 44)); k.push(Math.random(), Math.random()); }
    return put(geo({ position: [p, 3], k: [k, 2] }), mat(`attribute vec2 k;uniform vec3 uFall3;uniform float uT,uPR;varying float a;void main(){float z=-position.z,X=2.4*z;float y=mod(position.y*26.-uFall3.y*(.65+.7*k.x),26.);
     float x=(fract(position.x+uFall3.x*(.7+.6*k.y)/X)-.5)*X+sin(uT*.9+k.x*40.)*(.2+.4*k.y);vec4 v=viewMatrix*vec4(x,y-3.,position.z+cos(uT*.7+k.y*50.)*.4,1.);a=smoothstep(1.5,5.,z)*(.5+.5*k.y);gl_Position=projectionMatrix*v;gl_PointSize=max(1.6,(.03+.04*k.x*k.x)*uPR/-v.z);}`,
    'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(mix(uHor,vec3(1.),.92),vec3(.84,.83,.83),uNight*.7),a*uFall*smoothstep(1.,.35,d)*.92);}'), THREE.Points); })();

  /* камера. Неподвижна точка PIVOT посреди площади: ближнее уходит в одну сторону, мечеть и небо в другую */
  const PIVOT = 34, REACH = 1.1;
  const cam = { x: 0, y: 0, z: calm ? 0 : 6 }, want = { x: 0, y: 0 }, rect = [0, 0, 1, 1]; let ratio = min(devicePixelRatio || 1, phone ? 1.5 : 1.75);
  function size() {
    if (!canvas.clientWidth) return; // наше: снята со страницы и ждёт
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1, pr = min(ratio, sqrt(3.4e6 / (w * h))); renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
    const A = w / h; let du = 0.95, dv = du * 16 / 9 / A; if (dv > 0.95) { dv = 0.95; du = dv * A * 9 / 16; if (du < 0.5) { du = 0.5; dv = du * 16 / 9 / A; } }
    const v1 = dv > 0.95 ? 1 + min(0.94 * dv * min(0.3, S.bottom / h), 0.42) : min(0.985, max(0.21 + dv, 0.9)), uc = du > 0.9 ? 0.5 : 0.5 - 0.013 * min(1, (0.95 - du) * 3);
    rect[0] = uc - du / 2; rect[1] = v1 - dv; rect[2] = uc + du / 2; rect[3] = v1;
    // наше: слева слова сайта, поэтому мечеть правее; на телефоне она мельче, над ней больше неба, на компьютере выше полосы намазов
    if (phone) { du = 0.74; dv = du * 16 / 9 / A; rect[2] = 0.725; rect[0] = rect[2] - du; rect[3] = 0.985; rect[1] = rect[3] - dv; }
    else { rect[0] -= 0.05; rect[2] -= 0.05; rect[1] += 0.05; rect[3] += 0.05; } U.uPR.value = h * pr / (dv * FY);
  }
  function draw() {
    const { x, y, z } = cam, n = 0.5, zf = PIVOT - z, ox = -x / zf, oy = -y / zf; U.uCam.value.set(x, y, -z); camera.position.set(x, y, -z); camera.matrix.makeTranslation(x, y, -z); camera.updateMatrixWorld(true);
    camera.projectionMatrix.makePerspective(((rect[0] - 0.5) * FX + ox) * n, ((rect[2] - 0.5) * FX + ox) * n, ((HZ - rect[1]) * FY + oy) * n, ((HZ - rect[3]) * FY + oy) * n, n, 400); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    U.uView.value.set(...rect); U.uSkyS.value.set(x / zf / FX, -y / zf / FY); const m = 1 / zf - 1 / (Z0 - z); U.uBaseS.value.set(x * m / FX, -y * m / FY); renderer.render(scene, camera);
  }

  /* состояние: к цели идём плавно */
  const S = { phi: 0.5, moon: 0.4, phase: 0.45, weather: 'clear', wind: 5, blue: 0, word: 'SALAM', bottom: 0, q: 1, amount: 1 /* наше: сила дождя и снега, 0..1 */, tilt: false /* наше: двигаться за наклоном телефона */ };
  const W = { ...WEATHER.clear, wind: 5, snowCover: 0, wet: 0.12, blue: 0, amount: 1 }; let clock = 0, first = true, moved = -99;
  function update(dt) {
    const T = WEATHER[S.weather] || WEATHER.clear, k = first ? 1 : 1 - exp(-dt * 0.9); for (const q in WEATHER.clear) W[q] = lerp(W[q], T[q], k);
    W.wind = lerp(W.wind, clamp(S.wind, 0, 20), first ? 1 : 1 - exp(-dt * 1.4)); W.blue = lerp(W.blue, S.blue, k); if (T.rain || T.snow) W.amount = lerp(W.amount, clamp(S.amount), k); W.snowCover = first ? T.snow : clamp(W.snowCover + dt * (T.snow ? 0.09 : -0.14)); W.wet = first ? max(0.12, T.rain) : lerp(W.wet, T.rain ? 1 : T.snow ? 0.3 : 0.12, 1 - exp(-dt * (T.rain ? 0.5 : 0.18)));
    const go = calm ? 0 : dt, w = W.wind / 20; clock += go; U.uT.value = clock; U.uWT.value += go * (0.55 + w * 2.6); U.uW.value = w; U.uSnow.value = W.snowCover; U.uWet.value = W.wet; U.uRain.value = W.rain; U.uFall.value = W.snow; U.uCover.value = W.cover; U.uFog.value = W.fog; U.uBlue.value = W.blue;
    const a = sample(WARM, S.phi), b = sample(BLUE, S.phi), m = (i) => mix3(a[i], b[i], W.blue), si = a[6], amb = a[7], night = a[8], gr = W.grey, lum = lerp(0.10, 1, (1 - night) ** 1.3), G = (i, q) => mul3(mix3(GREY[0][i], GREY[1][i], W.blue), lum * q);
    const zen = mix3(m(1), G(0, 0.95), gr), mid = mix3(m(2), G(1, 0.98), gr), hor = mix3(m(3), G(2, 1), gr * 0.9), glo = mix3(m(4), G(3, 1), gr), sunC = m(5);
    U.uZen.value.fromArray(zen); U.uMid.value.fromArray(mid); U.uHor.value.fromArray(hor); U.uGlo.value.fromArray(glo); U.uSunC.value.fromArray(sunC); U.uNight.value = night; U.uVeil.value = clamp(gr * 1.35); U.uPhase.value = S.phase; U.uSunI.value = clamp(si / 3.2) * W.sun ** 1.2;
    // свет на предметах: оттенок от горизонта, сила от времени суток и туч
    const hm = max(...m(3)), tint = mix3(mix3([1, 1, 1], m(3).map((x) => x / hm), 0.62), mix3([1, 0.955, 0.885], [0.95, 0.98, 1], W.blue), gr * 0.75), ex = lerp(0.66, 1.15, clamp((amb - 0.4) / 0.6)) * (1 - 0.17 * gr);
    U.uAmb.value.fromArray(mul3(tint, ex)); U.uNgt.value.fromArray(mul3(mix3([0.30, 0.235, 0.185], [0.17, 0.215, 0.37], W.blue), 1 - 0.15 * gr));
    // солнце и луна идут дугой между минаретами
    const th = PI * (1 - S.phi), sy = sin(th), mt = PI * (1 - S.moon); U.uSun.value.set(0.36 * cos(th), 0.55 * Math.sign(sy) * abs(sy) ** 0.78, -1); U.uMoon.value.set(0.05 + 0.27 * cos(mt), 0.12 + 0.45 * max(0, sin(mt)), -1);
    U.uOn.value = clamp(max(night ** 0.8, gr * 0.30 * (S.weather === 'clouds' ? 0.3 : 1))); U.uOff.value.x -= go * (0.0012 + w * 0.018);
    // ветер сносит дождь и снег
    const F = U.uFall3.value, rainy = W.rain >= W.snow, vy = rainy ? 19 : 1.7; F.x += W.wind * (rainy ? 0.75 : 0.55) * go; F.y += vy * go; F.z = W.wind * 0.75 / 19;
    rainO.visible = W.rain > 0.01; rainO.geometry.setDrawRange(0, 2 * Math.floor(RN * W.rain * W.amount * S.q)); snowO.visible = W.snow > 0.01; snowO.geometry.setDrawRange(0, Math.floor(SN * W.snow * W.amount * S.q));
    const lf = clamp(0.25 + (w - 0.15) * 1.3) * (1 - W.snowCover); leavesO.visible = lf > 0.01; leavesO.geometry.setDrawRange(0, 6 * Math.floor(LN * lf)); U.uBird.value = clamp((0.6 - night) * 4) * clamp(1 - (W.rain + W.snow) * 2.5) * clamp((0.8 - w) * 8); raysO.visible = U.uSunI.value > 0.02;
    // камера
    const idle = clock - moved > 5, c = first ? 1 : 1 - exp(-dt * (idle ? 0.8 : 3)), tx = idle ? (calm ? 0 : sin(clock * 0.22) * 0.75) : want.x, ty = idle ? (calm ? 0 : sin(clock * 0.17) * 0.3) : -want.y * 0.6;
    cam.x = lerp(cam.x, tx * REACH, c); cam.y = lerp(cam.y, ty * 1.1, c); cam.z *= exp(-dt * 1.1); first = false;
  }
  let running = false, ready = false, dead = false, last = 0, slow = 0, n = 0, shown = null, touchedAt = -1e4, fingerAt = -1e4;
  const frame = (dt = 0) => { if (!ready || dead) return; update(dt); draw(); shown?.(); };
  function loop(t) {
    if (!running || dead) return; requestAnimationFrame(loop);
    // наше: телефон рисует 15 кадров в секунду, под пальцем 30, компьютер не больше 75, иначе греются зря
    if (t - last < (!phone ? 13 : t - touchedAt < 1500 ? 30 : 63)) return;
    const raw = (t - last) / 1000; last = t; if (document.hidden || !ready) return;
    // если устройство слабое, качество снижается само
    if (raw < 0.5) { slow += raw; if (++n === 50) { if (slow / n > (phone ? 0.09 : 0.030) && ratio > 0.7) { ratio = max(0.7, min(ratio, renderer.getPixelRatio()) * 0.82); S.q = max(0.5, S.q * 0.85); size(); } slow = n = 0; } }
    frame(clamp(raw, 0, phone ? 0.1 : 0.05));
  }
  const onMove = (e) => { if (e.pointerType !== 'mouse' && !e.buttons) return; const r = canvas.getBoundingClientRect(); want.x = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); want.y = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1); moved = clock; touchedAt = fingerAt = performance.now(); };
  // наше: наклон телефона двигает сцену, как палец. Берётся направление «вниз», оно не прыгает, когда телефон стоит прямо
  let restX = null, restY = 0, seenX = 0, seenY = 0, tiltAt = 0, listening = false;
  const onTilt = (e) => {
    if (e.beta === null || e.gamma === null) return;
    const now = performance.now(), b = e.beta * PI / 180, g = e.gamma * PI / 180, turn = (screen.orientation?.angle ?? 0) * PI / 180;
    const gx = cos(b) * sin(g), gy = -sin(b), gz = cos(b) * cos(g), sx = gx * cos(turn) - gy * sin(turn), sy = gx * sin(turn) + gy * cos(turn);
    const tx = Math.asin(clamp(sx, -1, 1)), ty = Math.atan2(-sy, sqrt(sx * sx + gz * gz) * (gz < 0 ? -1 : 1));
    // как телефон держат, то и есть середина: она медленно догоняет
    if (restX === null || now - tiltAt > 1000 || abs(ty - restY) > 1.5) { restX = seenX = tx; restY = seenY = ty; }
    const k = 1 - exp(-min(now - tiltAt, 100) / 6000); tiltAt = now; restX += (tx - restX) * k; restY += (ty - restY) * k;
    if (now - fingerAt < 1500) return;
    want.x = clamp(-(tx - restX) / 0.21, -1, 1); want.y = clamp(-(ty - restY) / 0.21, -1, 1);
    // дрожь руки не в счёт, иначе всегда было бы 30 кадров
    if (abs(tx - seenX) + abs(ty - seenY) > 0.026) { seenX = tx; seenY = ty; moved = clock; touchedAt = now; }
  };
  const listen = () => {
    const on = running && S.tilt && !!phone && !calm; if (on === listening) return; listening = on; restX = null;
    if (on) addEventListener('deviceorientation', onTilt); else removeEventListener('deviceorientation', onTilt);
  };
  const onLeave = () => { moved = -99; }; addEventListener('pointermove', onMove, { passive: true }); document.addEventListener('mouseleave', onLeave); canvas.style.touchAction = 'pan-y';
  size(); setWord(S.word); const fit = () => { if (!canvas.clientWidth) return; size(); if (!running) frame(0); }, watch = new ResizeObserver(fit); watch.observe(canvas);
  // наше: картинки и шейдеры готовятся до первого кадра, иначе страница замирает
  async function prepare() {
    await Promise.all(waits); if (dead) return;
    for (const t of texs) { renderer.initTexture(t); await new Promise((r) => setTimeout(r)); if (dead) return; }
    await renderer.compileAsync(scene, camera); ready = !dead;
  }
  return {
    set(o) { const w = S.word, b = S.bottom; Object.assign(S, o); if (S.word !== w) setWord(S.word); if (S.bottom !== b) size(); listen(); },
    start() { if (!running && !dead) { running = true; last = performance.now(); requestAnimationFrame(loop); listen(); } }, stop() { running = false; listen(); }, snap() { first = true; }, frame, prepare, fit, onFrame(f) { shown = f; },
    dispose() { if (dead) return; dead = true; running = false; listen(); watch.disconnect(); removeEventListener('pointermove', onMove); document.removeEventListener('mouseleave', onLeave); scene.traverse((o) => o.geometry?.dispose()); mats.forEach((m) => m.dispose()); texs.forEach((t) => t.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
    S, camera, cam, ctl: { enabled: true, update() {}, dispose() {} }, get ratio() { return ratio; }
  };
}
