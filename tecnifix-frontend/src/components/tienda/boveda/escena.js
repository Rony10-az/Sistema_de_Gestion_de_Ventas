// Escena 3D de la bóveda de la portada (three.js). Secuencia: puerta metálica → gira la
// rueda y se retraen los cerrojos → se abre → la cámara atraviesa el túnel → sala con tres
// pedestales donde los productos se desintegran y vuelven a armarse.
// Todo se dibuja con geometrías propias; solo las fotos de los productos vienen de fuera.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const SALA = -18; // profundidad de los pedestales
const MAGENTA = 0xe23ad8;
const VIOLETA = 0x7b52ff;
const ORO = 0xd9b46a;

const limitar = (v) => Math.min(1, Math.max(0, v));
const tramo = (t, desde, dura) => limitar((t - desde) / dura);
const suave = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
const mezclar = (a, b, u) => a + (b - a) * u;

/* ---------- Texturas dibujadas ---------- */
function lienzo(lado, pintar) {
  const c = document.createElement('canvas');
  c.width = c.height = lado;
  pintar(c.getContext('2d'), lado);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const texturaResplandor = () =>
  lienzo(128, (x, l) => {
    const g = x.createRadialGradient(l / 2, l / 2, 0, l / 2, l / 2, l / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, l, l);
  });

const texturaLogo = () =>
  lienzo(256, (x, l) => {
    x.translate(l / 2, l / 2);
    x.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 112, Math.sin(a) * 112);
    }
    x.closePath();
    x.fillStyle = 'rgba(30,10,45,0.92)';
    x.fill();
    x.lineWidth = 9;
    x.strokeStyle = '#e85ee8';
    x.stroke();
    x.textAlign = 'center';
    x.fillStyle = '#ffffff';
    x.font = '800 96px "Outfit Variable", Arial, sans-serif';
    x.fillText('TF', 0, 20);
    x.fillStyle = '#d9b46a';
    x.font = '700 22px ui-monospace, Consolas, monospace';
    x.fillText('TECNIFIX', 0, 58);
  });

/* ---------- Materiales de la tarjeta de producto (con desintegración) ---------- */
const RUIDO = `
  float azar(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ruido(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(azar(i), azar(i + vec2(1, 0)), f.x), mix(azar(i + vec2(0, 1)), azar(i + vec2(1, 1)), f.x), f.y);
  }`;

const materialTarjeta = (mapa) =>
  new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { mapa: { value: mapa }, desarme: { value: 1 }, brillo: { value: -1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D mapa; uniform float desarme; uniform float brillo; varying vec2 vUv; ${RUIDO}
      void main() {
        vec2 q = abs(vUv - 0.5) - 0.41;
        float d = length(max(q, 0.0)) - 0.09;           // esquinas redondeadas
        if (d > 0.0) discard;
        float n = ruido(vUv * 6.0) * 0.62 + azar(floor(vUv * 56.0)) * 0.38;
        float corte = desarme * 1.12 - 0.06;
        if (n < corte) discard;
        vec3 c = texture2D(mapa, vUv).rgb;
        float filo = smoothstep(0.09, 0.0, n - corte) * step(0.002, desarme);
        c = mix(c, vec3(1.0, 0.28, 0.9), filo);
        c = mix(c, vec3(0.42, 0.34, 0.58), smoothstep(-0.016, -0.004, d) * 0.85);   // marco metálico
        float franja = vUv.x * 0.8 + vUv.y * 0.35 - brillo;                          // reflector
        c += vec3(0.55, 0.5, 0.62) * smoothstep(0.13, 0.0, abs(franja)) * 0.55;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });

function particulas(mapa) {
  const N = 26;
  const pos = new Float32Array(N * N * 3);
  const uv = new Float32Array(N * N * 2);
  const dir = new Float32Array(N * N * 3);
  for (let i = 0; i < N * N; i += 1) {
    const u = ((i % N) + 0.5) / N;
    const v = (Math.floor(i / N) + 0.5) / N;
    pos.set([(u - 0.5) * 1.95, (v - 0.5) * 1.95, 0.02], i * 3);
    uv.set([u, v], i * 2);
    // Pseudoazar fijo: cada punto sale siempre hacia el mismo lado
    const a = Math.sin(i * 12.9898) * 43758.5453;
    const r = a - Math.floor(a);
    dir.set([(r - 0.5) * 1.6, 0.35 + ((r * 7.3) % 1) * 1.25, ((r * 3.1) % 1) * 0.9], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('direccion', new THREE.BufferAttribute(dir, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { mapa: { value: mapa }, desarme: { value: 0 }, tamano: { value: 6 } },
    vertexShader: `
      attribute vec3 direccion; uniform float desarme; uniform float tamano; varying vec2 vUv; ${RUIDO}
      varying float vAlfa;
      void main() {
        vUv = uv;
        float n = ruido(uv * 6.0) * 0.62 + azar(floor(uv * 56.0)) * 0.38;
        float vuelo = clamp((desarme * 1.12 - 0.06 - n) * 2.2, 0.0, 1.0);
        vAlfa = step(0.001, vuelo) * (1.0 - vuelo);
        vec3 p = position + direccion * vuelo * vuelo;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = tamano * (1.0 - vuelo * 0.6) * (9.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D mapa; varying vec2 vUv; varying float vAlfa;
      void main() {
        if (vAlfa <= 0.01) discard;
        vec3 c = mix(texture2D(mapa, vUv).rgb, vec3(1.0, 0.36, 0.92), 0.55);
        gl_FragColor = vec4(c, vAlfa);
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Points(g, m);
}

/* ---------- La escena ---------- */
export function crearEscena(canvas, { ranuras, alCuadro, alCambiar, alListo, alFallar }) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const escena = new THREE.Scene();
  escena.fog = new THREE.Fog(0x05040a, 17, 36);
  const generador = new THREE.PMREMGenerator(renderer);
  const entorno = generador.fromScene(new RoomEnvironment(), 0.04);
  escena.environment = entorno.texture;
  escena.environmentIntensity = 0.5;
  const camara = new THREE.PerspectiveCamera(34, 1, 0.1, 60);

  const metal = (color, aspereza = 0.3, metalico = 1) => new THREE.MeshStandardMaterial({ color, metalness: metalico, roughness: aspereza });
  const acero = metal(0x6d6680, 0.28);
  const oscuro = metal(0x2a2436, 0.36, 0.92);
  const cromo = metal(0xe6e2f2, 0.12);
  const dorado = metal(ORO, 0.26);
  const negro = metal(0x14101c, 0.16);
  const neon = (color, opacidad = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacidad < 1, opacity: opacidad, toneMapped: false });

  const mapaResplandor = texturaResplandor();
  const resplandor = (color, tamano, opacidad) => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: mapaResplandor, color, opacity: opacidad, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    s.scale.set(tamano, tamano, 1);
    return s;
  };
  const poner = (padre, geometria, material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geometria, material);
    m.position.set(x, y, z);
    padre.add(m);
    return m;
  };
  const luz = (color, intensidad, alcance, x, y, z) => {
    const l = new THREE.PointLight(color, intensidad, alcance, 2);
    l.position.set(x, y, z);
    escena.add(l);
    return l;
  };

  escena.add(new THREE.HemisphereLight(0xcdc2ff, 0x140a1c, 0.55));
  const principal = new THREE.DirectionalLight(0xffffff, 1.5);
  principal.position.set(-5, 6, 8);
  escena.add(principal);
  const luzBoveda = luz(MAGENTA, 26, 14, 3.6, 1.8, 2.6);
  luz(VIOLETA, 18, 14, -3.8, -2.4, 2.2);
  luz(MAGENTA, 70, 20, -4, 3.4, SALA + 3.5);
  luz(VIOLETA, 70, 20, 4, 2.6, SALA + 2.5);

  /* --- Marco --- */
  const boveda = new THREE.Group();
  escena.add(boveda);
  const forma = new THREE.Shape();
  const L = 2.72;
  const R = 0.5;
  forma.moveTo(-L + R, -L);
  forma.lineTo(L - R, -L);
  forma.quadraticCurveTo(L, -L, L, -L + R);
  forma.lineTo(L, L - R);
  forma.quadraticCurveTo(L, L, L - R, L);
  forma.lineTo(-L + R, L);
  forma.quadraticCurveTo(-L, L, -L, L - R);
  forma.lineTo(-L, -L + R);
  forma.quadraticCurveTo(-L, -L, -L + R, -L);
  const hueco = new THREE.Path();
  hueco.absarc(0, 0, 2.13, 0, Math.PI * 2, true);
  forma.holes.push(hueco);
  poner(
    boveda,
    new THREE.ExtrudeGeometry(forma, { depth: 0.55, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.09, bevelSegments: 3, curveSegments: 48 }),
    oscuro,
    0,
    0,
    -0.6,
  );
  poner(boveda, new THREE.TorusGeometry(2.17, 0.1, 18, 120), cromo, 0, 0, 0.05);
  const aro = poner(boveda, new THREE.TorusGeometry(2.36, 0.018, 8, 140), neon(MAGENTA, 0.25), 0, 0, 0.06);
  const perno = new THREE.CylinderGeometry(0.12, 0.12, 0.12, 24);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, y]) => {
    const p = poner(boveda, perno, cromo, x * 2.33, y * 2.33, 0.06);
    p.rotation.x = Math.PI / 2;
  });
  poner(boveda, new THREE.BoxGeometry(0.46, 1.35, 0.2), acero, 3.12, -0.1, -0.25);
  const leds = [0, 1, 2, 3, 4].map((i) => poner(boveda, new THREE.SphereGeometry(0.045, 10, 10), neon(0x3a2f48), 3.12, 0.42 - i * 0.16, -0.12));
  [-0.55, -0.72].forEach((y) => [-0.09, 0.09].forEach((x) => poner(boveda, new THREE.BoxGeometry(0.12, 0.11, 0.05), oscuro, 3.12 + x, y, -0.13)));
  [1.25, -1.25].forEach((y) => poner(boveda, new THREE.CylinderGeometry(0.17, 0.17, 0.95, 24), acero, -2.34, y, 0.12));
  const destello = resplandor(MAGENTA, 9, 0);
  destello.position.set(0, 0, 0.9);
  boveda.add(destello);

  /* --- Puerta (gira sobre la bisagra izquierda) --- */
  const puerta = new THREE.Group();
  puerta.position.set(-2.1, 0, 0.1);
  boveda.add(puerta);
  const hoja = new THREE.Group();
  hoja.position.x = 2.1;
  puerta.add(hoja);
  const disco = poner(hoja, new THREE.CylinderGeometry(2.06, 2.0, 0.48, 96), acero, 0, 0, -0.04);
  disco.rotation.x = Math.PI / 2;
  poner(hoja, new THREE.TorusGeometry(1.84, 0.085, 18, 110), cromo, 0, 0, 0.2);
  const interior = poner(hoja, new THREE.CylinderGeometry(1.52, 1.52, 0.1, 96), oscuro, 0, 0, 0.23);
  interior.rotation.x = Math.PI / 2;
  poner(hoja, new THREE.TorusGeometry(1.5, 0.032, 10, 110), dorado, 0, 0, 0.3);
  const marca = new THREE.BoxGeometry(0.035, 0.14, 0.04);
  for (let i = 0; i < 48; i += 1) {
    const a = (i / 48) * Math.PI * 2;
    poner(hoja, marca, cromo, Math.cos(a) * 1.66, Math.sin(a) * 1.66, 0.22).rotation.z = a - Math.PI / 2;
  }
  const cerrojos = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const c = poner(hoja, new THREE.CylinderGeometry(0.1, 0.1, 0.46, 20), cromo, 0, 0, 0.06);
    c.rotation.z = a - Math.PI / 2;
    return { c, a };
  });
  const rueda = new THREE.Group();
  rueda.position.z = 0.47;
  hoja.add(rueda);
  poner(rueda, new THREE.TorusGeometry(1.02, 0.085, 18, 100), cromo);
  for (let i = 0; i < 4; i += 1) {
    const radio = poner(rueda, new THREE.CylinderGeometry(0.055, 0.055, 2.3, 18), cromo);
    radio.rotation.z = (i / 4) * Math.PI;
  }
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    poner(rueda, new THREE.SphereGeometry(0.125, 20, 16), i % 2 ? dorado : cromo, Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0);
  }
  const cubo = poner(hoja, new THREE.CylinderGeometry(0.58, 0.64, 0.26, 6), oscuro, 0, 0, 0.58);
  cubo.rotation.x = Math.PI / 2;
  const hexNeon = poner(hoja, new THREE.TorusGeometry(0.6, 0.024, 8, 6), neon(MAGENTA, 0.5), 0, 0, 0.72);
  hexNeon.rotation.z = Math.PI / 2;
  const mapaLogo = texturaLogo();
  poner(hoja, new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: mapaLogo, transparent: true, toneMapped: false }), 0, 0, 0.73);

  // Cara interior (se ve al abrir): placa, anillos y barras del mecanismo
  poner(hoja, new THREE.TorusGeometry(1.78, 0.07, 14, 100), cromo, 0, 0, -0.3);
  const placa = poner(hoja, new THREE.CylinderGeometry(1.18, 1.18, 0.12, 80), oscuro, 0, 0, -0.32);
  placa.rotation.x = Math.PI / 2;
  poner(hoja, new THREE.TorusGeometry(1.16, 0.026, 10, 100), neon(MAGENTA, 0.85), 0, 0, -0.39);
  poner(hoja, new THREE.TorusGeometry(0.46, 0.06, 14, 60), dorado, 0, 0, -0.42);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const barra = poner(hoja, new THREE.CylinderGeometry(0.045, 0.045, 1.35, 14), cromo, Math.cos(a) * 1.05, Math.sin(a) * 1.05, -0.4);
    barra.rotation.z = a - Math.PI / 2;
    poner(hoja, new THREE.SphereGeometry(0.1, 14, 10), cromo, Math.cos(a) * 1.72, Math.sin(a) * 1.72, -0.34);
  }

  /* --- Muro invisible: antes de abrir, la sala solo se ve por el hueco --- */
  const muroForma = new THREE.Shape();
  muroForma.moveTo(-40, -30);
  muroForma.lineTo(40, -30);
  muroForma.lineTo(40, 30);
  muroForma.lineTo(-40, 30);
  const muroHueco = new THREE.Path();
  muroHueco.absarc(0, 0, 2.15, 0, Math.PI * 2, true);
  muroForma.holes.push(muroHueco);
  const muro = poner(escena, new THREE.ShapeGeometry(muroForma, 64), new THREE.MeshBasicMaterial({ colorWrite: false }), 0, 0, -0.66);
  muro.renderOrder = -1;

  /* --- Túnel --- */
  const tunel = new THREE.Group();
  escena.add(tunel);
  const pared = new THREE.MeshStandardMaterial({ color: 0x241a34, metalness: 0.85, roughness: 0.34, side: THREE.BackSide });
  const tubo = poner(tunel, new THREE.CylinderGeometry(2.16, 2.16, 6.8, 72, 1, true), pared, 0, 0, -4.05);
  tubo.rotation.x = Math.PI / 2;
  const anillos = Array.from({ length: 9 }, (_, i) => {
    const brilla = i % 2 === 0;
    const m = brilla ? neon(i % 4 === 0 ? MAGENTA : VIOLETA, 0.9) : cromo;
    return poner(tunel, new THREE.TorusGeometry(2.09, brilla ? 0.028 : 0.075, 12, 100), m, 0, 0, -0.95 - i * 0.77);
  });
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    poner(tunel, new THREE.BoxGeometry(0.03, 0.03, 6.7), neon(i % 2 ? VIOLETA : MAGENTA, 0.45), Math.cos(a) * 2.07, Math.sin(a) * 2.07, -4.05);
  }

  /* --- Sala --- */
  const sala = new THREE.Group();
  escena.add(sala);
  const piso = poner(sala, new THREE.PlaneGeometry(60, 26), metal(0x07050d, 0.42, 0.85), 0, -2.32, SALA + 2);
  piso.rotation.x = -Math.PI / 2;
  const lineas = [];
  for (let x = -18; x <= 18; x += 1.8) lineas.push(x, -2.31, SALA + 9, x, -2.31, SALA - 6);
  for (let z = -6; z <= 9; z += 1.8) lineas.push(-18, -2.31, SALA + z, 18, -2.31, SALA + z);
  const rejilla = new THREE.BufferGeometry();
  rejilla.setAttribute('position', new THREE.Float32BufferAttribute(lineas, 3));
  sala.add(new THREE.LineSegments(rejilla, new THREE.LineBasicMaterial({ color: 0x4a2470, transparent: true, opacity: 0.38 })));
  poner(sala, new THREE.PlaneGeometry(60, 26), new THREE.MeshBasicMaterial({ color: 0x0b0716 }), 0, 4, SALA - 5.5);
  const halo = resplandor(VIOLETA, 15, 0.55);
  halo.position.set(0, 0.7, SALA - 4.9);
  sala.add(halo);
  [[3.5, 0.055, VIOLETA], [3.05, 0.02, MAGENTA], [4.1, 0.012, VIOLETA]].forEach(([r, g, c]) => {
    poner(sala, new THREE.TorusGeometry(r, g, 8, 6), neon(c), 0, 0.5, SALA - 4.8).rotation.z = Math.PI / 2;
  });
  const columnas = [];
  [-1, 1].forEach((lado) => {
    [4.9, 6.5, 8.4, 10.6, 13.2].forEach((x, i) => {
      const z = SALA - 4.6 + i * 1.15;
      poner(sala, new THREE.BoxGeometry(0.75, 11, 0.55), oscuro, lado * (x + 0.5), 1, z - 0.15);
      columnas.push(poner(sala, new THREE.BoxGeometry(0.07, 10, 0.07), neon(i % 2 ? VIOLETA : MAGENTA, 0.85), lado * x, 1, z + 0.18));
    });
    [2.4, 6.2].forEach((x) => {
      poner(sala, new THREE.BoxGeometry(0.05, 0.05, 12), neon(VIOLETA, 0.55), lado * x, 4.1, SALA + 0.5);
    });
  });

  /* --- Pedestales y productos --- */
  const cargador = new THREE.TextureLoader();
  cargador.setCrossOrigin('anonymous');
  const vacia = lienzo(8, (x) => {
    x.fillStyle = '#16101f';
    x.fillRect(0, 0, 8, 8);
  });
  const cache = new Map();
  const textura = (url) => {
    if (!cache.has(url)) {
      cache.set(
        url,
        new Promise((resolver) => {
          cargador.load(
            url,
            (t) => {
              t.colorSpace = THREE.SRGBColorSpace;
              t.anisotropy = 4;
              resolver(t);
            },
            undefined,
            () => resolver(vacia),
          );
        }),
      );
    }
    return cache.get(url);
  };

  const puestos = ranuras.map((lista, i) => {
    const x = (i - 1) * 2.62;
    const z = SALA + (i === 1 ? -0.55 : 0.25);
    const grupo = new THREE.Group();
    grupo.position.set(x, 0, z);
    sala.add(grupo);
    poner(grupo, new THREE.CylinderGeometry(0.95, 1.04, 0.78, 72), negro, 0, -1.91, 0);
    poner(grupo, new THREE.CylinderGeometry(0.86, 0.86, 0.06, 72), negro, 0, -1.5, 0);
    // Reflejos verticales sobre el pedestal (dan el aspecto de metal pulido)
    [[-0.78, 0.13, 0.16], [0.5, 0.05, 0.24], [0.95, 0.22, 0.07]].forEach(([desde, largo, opacidad]) => {
      poner(
        grupo,
        new THREE.CylinderGeometry(0.955, 1.045, 0.74, 24, 1, true, desde, largo),
        new THREE.MeshBasicMaterial({ color: 0xcbb8ff, transparent: true, opacity: opacidad, blending: THREE.AdditiveBlending, depthWrite: false }),
        0,
        -1.91,
        0,
      );
    });
    [[0.93, 0.045, cromo, -1.52], [0.975, 0.024, neon(MAGENTA), -1.6], [1.05, 0.015, neon(VIOLETA), -2.28]].forEach(([r, g, m, y]) => {
      poner(grupo, new THREE.TorusGeometry(r, g, 12, 100), m, 0, y, 0).rotation.x = Math.PI / 2;
    });
    const charco = poner(
      grupo,
      new THREE.PlaneGeometry(4.2, 4.2),
      new THREE.MeshBasicMaterial({ map: mapaResplandor, color: MAGENTA, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }),
      0,
      -2.29,
      0,
    );
    charco.rotation.x = -Math.PI / 2;
    const aura = resplandor(MAGENTA, 3.4, 0.22);
    aura.position.set(0, -0.15, -0.4);
    grupo.add(aura);
    const carta = poner(grupo, new THREE.PlaneGeometry(1.95, 1.95), materialTarjeta(vacia), 0, -0.2, 0.1);
    const polvo = particulas(vacia);
    carta.add(polvo);
    const puesto = { lista, indice: 0, carta, polvo, aura, ancla: new THREE.Vector3(x, -2.5, z + 1.12), cambio: null, lista0: false };
    textura(lista[0].imagen).then((t) => {
      carta.material.uniforms.mapa.value = t;
      polvo.material.uniforms.mapa.value = t;
      puesto.lista0 = true;
    });
    return puesto;
  });

  /* --- Tamaño --- */
  let ancho = 1;
  let alto = 1;
  let distancia = 9;
  const ajustar = () => {
    const caja = canvas.parentElement.getBoundingClientRect();
    ancho = Math.max(1, Math.round(caja.width));
    alto = Math.max(1, Math.round(caja.height));
    renderer.setSize(ancho, alto, false);
    camara.aspect = ancho / alto;
    // La escena se corre a la derecha para dejar libre el texto de la portada
    camara.setViewOffset(ancho, alto, -ancho * 0.242, 0, ancho, alto);
    distancia = Math.min(15, Math.max(9.2, 7.5 / (2 * Math.tan(THREE.MathUtils.degToRad(17)) * camara.aspect * 0.475)));
    puestos.forEach((p) => {
      p.polvo.material.uniforms.tamano.value = Math.max(3, alto / 130) * renderer.getPixelRatio();
    });
    previo = 0;
  };

  /* --- Bucle --- */
  let cuadro = 0;
  let inicio = 0;
  let previo = 0;
  let visible = true;
  let turno = 0;
  let proximoCambio = 8.6;
  const raton = { x: 0, y: 0, sx: 0, sy: 0 };
  const objetivo = new THREE.Vector3();
  const proyectado = new THREE.Vector3();

  const dibujar = (ahora) => {
    cuadro = requestAnimationFrame(dibujar);
    if (!visible || document.hidden) return;
    if (!inicio) inicio = ahora;
    const t = (ahora - inicio) / 1000;
    // Durante la entrada, cada cuadro; después basta con ~32 por segundo
    if (t > 6.4 && ahora - previo < 30) return;
    previo = ahora;

    // 1) Puerta
    const giro = suave(tramo(t, 0.75, 1.35));
    rueda.rotation.z = -giro * Math.PI * 1.5;
    leds.forEach((l, i) => l.material.color.setHex(t > 0.8 + i * 0.2 ? 0xf06cf0 : 0x3a2f48));
    const retraer = suave(tramo(t, 1.55, 0.45));
    cerrojos.forEach(({ c, a }) => {
      const r = mezclar(2.08, 1.76, retraer);
      c.position.x = Math.cos(a) * r;
      c.position.y = Math.sin(a) * r;
    });
    const encendido = tramo(t, 1.5, 0.6);
    aro.material.opacity = 0.2 + encendido * 0.8;
    hexNeon.material.opacity = 0.45 + encendido * 0.55;
    destello.material.opacity = Math.exp(-(((t - 2.12) / 0.28) ** 2)) * 0.85;
    luzBoveda.intensity = 26 + destello.material.opacity * 50;
    puerta.rotation.y = -suave(tramo(t, 2.1, 1.35)) * 1.72;

    // 2) Viaje por el túnel
    const viaje = suave(tramo(t, 2.95, 2.6));
    const entrada = suave(tramo(t, 0, 1.1));
    raton.sx += (raton.x - raton.sx) * 0.06;
    raton.sy += (raton.y - raton.sy) * 0.06;
    const dentro = tramo(t, 5.2, 1.2);
    camara.fov = 34 + Math.sin(viaje * Math.PI) * 24;
    camara.position.set(
      raton.sx * mezclar(0.45, 0.7, dentro) + Math.sin(t * 0.28) * 0.14 * dentro,
      mezclar(0, 0.12, viaje) - raton.sy * 0.28 + Math.sin(t * 0.41) * 0.05 * dentro,
      mezclar(mezclar(13.4, 11.4, entrada), SALA + distancia, viaje),
    );
    objetivo.set(0, mezclar(0, -0.92, viaje), mezclar(0, SALA, viaje));
    camara.lookAt(objetivo);
    camara.updateProjectionMatrix();
    anillos.forEach((a, i) => {
      a.rotation.z = t * (i % 2 ? 0.25 : -0.18);
    });
    const pasado = viaje > 0.985;
    boveda.visible = !pasado;
    tunel.visible = !pasado;
    muro.visible = !pasado;

    // 3) Sala viva: columnas que laten, productos que flotan y se transforman
    columnas.forEach((c, i) => {
      c.material.opacity = 0.6 + Math.sin(t * 1.5 + i * 0.9) * 0.3;
    });
    if (t > proximoCambio) {
      const p = puestos[turno % puestos.length];
      const siguiente = (p.indice + 1) % p.lista.length;
      p.cambio = { desde: t, siguiente, textura: null, hecho: false };
      textura(p.lista[siguiente].imagen).then((tx) => {
        if (p.cambio) p.cambio.textura = tx;
      });
      turno += 1;
      proximoCambio = t + 3.1;
    }
    puestos.forEach((p, i) => {
      let desarme = p.lista0 ? 1 - suave(tramo(t, 4.35 + i * 0.28, 1.35)) : 1;
      if (p.cambio) {
        const u = t - p.cambio.desde;
        if (u < 1.25) desarme = suave(limitar(u / 1.25));
        else if (!p.cambio.textura) desarme = 1;
        else {
          if (!p.cambio.hecho) {
            p.cambio.hecho = true;
            p.cambio.armado = t;
            p.indice = p.cambio.siguiente;
            p.carta.material.uniforms.mapa.value = p.cambio.textura;
            p.polvo.material.uniforms.mapa.value = p.cambio.textura;
            alCambiar(i, p.indice);
          }
          desarme = 1 - suave(limitar((t - p.cambio.armado) / 1.25));
          if (desarme <= 0) p.cambio = null;
        }
      }
      p.carta.material.uniforms.desarme.value = desarme;
      p.polvo.material.uniforms.desarme.value = desarme;
      p.polvo.visible = desarme > 0.001 && desarme < 0.999;
      p.carta.material.uniforms.brillo.value = ((t * 0.42 + i * 0.55) % 3.4) - 0.4;
      p.carta.position.y = -0.2 + Math.sin(t * 1.15 + i * 2.1) * 0.07;
      p.carta.rotation.y = Math.sin(t * 0.55 + i * 1.7) * 0.16 + raton.sx * 0.12;
      p.aura.material.opacity = 0.14 + (1 - desarme) * 0.12 + Math.sin(t * 2 + i) * 0.03;
    });

    renderer.render(escena, camara);

    // Posición en pantalla de las etiquetas (HTML) bajo cada pedestal
    const rotulos = tramo(t, 5.5, 0.8);
    alCuadro(
      rotulos,
      puestos.map((p) => {
        proyectado.copy(p.ancla).project(camara);
        return [((proyectado.x + 1) / 2) * ancho, ((1 - proyectado.y) / 2) * alto];
      }),
    );
  };

  const vigiaTamano = new ResizeObserver(ajustar);
  vigiaTamano.observe(canvas.parentElement);
  const vigiaVista = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
  });
  vigiaVista.observe(canvas.parentElement);
  const alMover = (e) => {
    raton.x = (e.clientX / window.innerWidth) * 2 - 1;
    raton.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', alMover, { passive: true });
  const alPerder = (e) => {
    e.preventDefault();
    alFallar();
  };
  canvas.addEventListener('webglcontextlost', alPerder);

  ajustar();
  let activa = true;
  // Compila los materiales y espera las primeras fotos antes de empezar la secuencia
  Promise.all([
    ...ranuras.map((l) => textura(l[0].imagen)),
    document.fonts?.ready ?? Promise.resolve(),
  ])
    .then(() => {
      if (!activa) return;
      mapaLogo.needsUpdate = true;
      renderer.compile(escena, camara);
      cuadro = requestAnimationFrame(dibujar);
      alListo();
    })
    .catch(alFallar);

  return function destruir() {
    activa = false;
    cancelAnimationFrame(cuadro);
    vigiaTamano.disconnect();
    vigiaVista.disconnect();
    window.removeEventListener('pointermove', alMover);
    canvas.removeEventListener('webglcontextlost', alPerder);
    escena.traverse((o) => {
      o.geometry?.dispose();
      const materiales = Array.isArray(o.material) ? o.material : [o.material];
      materiales.forEach((m) => m?.dispose());
    });
    cache.forEach((promesa) => promesa.then((t) => t.dispose()));
    [mapaResplandor, mapaLogo, vacia, entorno].forEach((t) => t.dispose());
    generador.dispose();
    renderer.dispose();
  };
}
