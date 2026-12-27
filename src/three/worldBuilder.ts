import * as THREE from 'three';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldAtlas from 'world-atlas/countries-110m.json';

export function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Matches Three.js SphereGeometry equirectangular UV mapping:
 * u = (lon + 180) / 360, v = (90 - lat) / 180
 */
export function latLonToVec3(
  lat: number,
  lon: number,
  radius: number,
  target: THREE.Vector3 = new THREE.Vector3()
): THREE.Vector3 {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return target.set(x, y, z);
}

const CITY_DOTS: Array<[number, number]> = [
  [28.6, 77.2],
  [19.0, 72.8],
  [12.9, 77.6],
  [22.5, 88.3],
  [13.1, 80.2],
  [17.4, 78.5],
  [26.9, 75.8],
  [15.3, 74.1],
  [9.9, 76.2],
  [34.1, 77.5],
  [27.0, 88.3],
  [25.2, 55.3],
  [1.3, 103.8],
  [13.7, 100.5],
  [35.7, 139.6],
  [51.5, -0.1],
  [48.8, 2.3],
  [40.7, -74.0],
];

type Ring = Array<[number, number]>;

function drawGeoRing(
  ctx: CanvasRenderingContext2D,
  ring: Ring,
  width: number,
  height: number
) {
  if (!ring.length) return;
  let prevLon = ring[0][0];
  ctx.moveTo(((ring[0][0] + 180) / 360) * width, ((90 - ring[0][1]) / 180) * height);
  for (let i = 1; i < ring.length; i++) {
    const [lon, lat] = ring[i];
    const x = ((lon + 180) / 360) * width;
    const y = ((90 - lat) / 180) * height;
    if (Math.abs(lon - prevLon) > 180) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
    prevLon = lon;
  }
}

/**
 * Generates an accurate equirectangular Earth texture from Natural Earth 110m TopoJSON.
 * Day theme: deep teal ocean, warm sand/cream landmasses, terracotta India highlight.
 * Night theme: calm midnight-teal ocean, dark slate-sage land, glowing muted cyan/amber city dots.
 */
export function createGlobeTexture(
  maxAnisotropy: number,
  isCompact: boolean,
  isDark = false
): THREE.CanvasTexture {
  const width = isCompact ? 1024 : 2048;
  const height = isCompact ? 512 : 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  if (isDark) {
    oceanGrad.addColorStop(0, '#071214');
    oceanGrad.addColorStop(0.28, '#0D2124');
    oceanGrad.addColorStop(0.55, '#122C30');
    oceanGrad.addColorStop(0.8, '#0D2124');
    oceanGrad.addColorStop(1, '#071214');
  } else {
    oceanGrad.addColorStop(0, '#0E3B3F');
    oceanGrad.addColorStop(0.28, '#14575C');
    oceanGrad.addColorStop(0.55, '#196268');
    oceanGrad.addColorStop(0.8, '#14575C');
    oceanGrad.addColorStop(1, '#0E3B3F');
  }
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle lat/lon graticule
  ctx.strokeStyle = isDark ? 'rgba(79, 163, 165, 0.14)' : 'rgba(207, 220, 207, 0.14)';
  ctx.lineWidth = isCompact ? 0.6 : 1.0;
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = ((90 - lat) / 180) * height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  for (let lon = -150; lon <= 180; lon += 30) {
    const x = ((lon + 180) / 360) * width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  const topology = worldAtlas as unknown as Topology<{
    countries: GeometryCollection<{ name?: string }>;
  }>;
  const countries = feature(topology, topology.objects.countries);

  // Shallow coastal halo
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineWidth = isCompact ? 2.5 : 4.5;
  ctx.strokeStyle = isDark ? 'rgba(79, 163, 165, 0.22)' : 'rgba(207, 220, 207, 0.28)';
  for (const f of countries.features) {
    ctx.beginPath();
    const geom = f.geometry;
    if (geom.type === 'Polygon') {
      for (const ring of geom.coordinates) drawGeoRing(ctx, ring as Ring, width, height);
    } else if (geom.type === 'MultiPolygon') {
      for (const poly of geom.coordinates) {
        for (const ring of poly) drawGeoRing(ctx, ring as Ring, width, height);
      }
    }
    ctx.stroke();
  }
  ctx.restore();

  // Landmasses
  for (const f of countries.features) {
    const idStr = String(f.id ?? '');
    const isIndia = idStr === '356' || (f.properties?.name || '').toLowerCase() === 'india';

    ctx.beginPath();
    const geom = f.geometry;
    if (geom.type === 'Polygon') {
      for (const ring of geom.coordinates) drawGeoRing(ctx, ring as Ring, width, height);
    } else if (geom.type === 'MultiPolygon') {
      for (const poly of geom.coordinates) {
        for (const ring of poly) drawGeoRing(ctx, ring as Ring, width, height);
      }
    }
    ctx.closePath();

    if (isDark) {
      ctx.fillStyle = isIndia ? '#364F52' : '#21373A';
      ctx.fill();
      ctx.strokeStyle = isIndia ? 'rgba(217, 130, 95, 0.85)' : 'rgba(79, 163, 165, 0.26)';
    } else {
      ctx.fillStyle = isIndia ? '#F1D9C6' : '#E3E7D8';
      ctx.fill();
      ctx.strokeStyle = isIndia ? 'rgba(196, 101, 63, 0.72)' : 'rgba(14, 59, 63, 0.28)';
    }
    ctx.lineWidth = isIndia ? (isCompact ? 1.2 : 2.0) : isCompact ? 0.55 : 0.9;
    ctx.stroke();
  }

  for (const [lat, lon] of CITY_DOTS) {
    const x = ((lon + 180) / 360) * width;
    const y = ((90 - lat) / 180) * height;
    if (isDark) {
      const grad = ctx.createRadialGradient(x, y, 0.5, x, y, isCompact ? 5 : 8);
      grad.addColorStop(0, 'rgba(237, 227, 210, 0.95)');
      grad.addColorStop(0.5, 'rgba(217, 130, 95, 0.45)');
      grad.addColorStop(1, 'rgba(217, 130, 95, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, isCompact ? 5 : 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, isCompact ? 1.8 : 2.8, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(20, 87, 92, 0.62)';
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 1);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Faint soft atmospheric rim glow (sage-teal by day, calm moonlit cyan by night).
 */
export function createSoftGlowMaterial(isDark = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    uniforms: {
      uColor: { value: new THREE.Color(isDark ? '#4FA3A5' : '#8BAFA2') },
      uStrength: { value: isDark ? 0.52 : 0.34 },
    },
    vertexShader: `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uStrength;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float intensity = pow(max(0.0, 0.62 - dot(viewDir, vWorldNormal)), 3.0);
        gl_FragColor = vec4(uColor, intensity * uStrength);
      }
    `,
  });
}

/**
 * Procedural low-poly cloud cluster orbiting smoothly above the globe surface.
 */
export function createCloudCluster(scale = 1, tint = 0xf6f0e4, opacity = 0.9): THREE.Group {
  const cluster = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: tint,
    roughness: 0.92,
    metalness: 0.0,
    flatShading: true,
    transparent: true,
    opacity,
  });

  const puffGeo = new THREE.IcosahedronGeometry(0.11, 0);
  const puffs: Array<[number, number, number, number]> = [
    [0, 0, 0, 1.1],
    [0.09, -0.015, 0.02, 0.85],
    [-0.095, -0.02, -0.01, 0.78],
    [0.02, 0.045, -0.03, 0.72],
  ];

  for (const [x, y, z, s] of puffs) {
    const mesh = new THREE.Mesh(puffGeo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(s * 1.18, s * 0.76, s);
    cluster.add(mesh);
  }
  cluster.scale.setScalar(scale);
  return cluster;
}

/**
 * Multi-part procedural low-poly airplane oriented with +Z nose forward, +Y up.
 */
export function createAirplaneGroup(isDark = false): THREE.Group {
  const plane = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0xede3d2 : 0xf6f0e4,
    roughness: 0.34,
    metalness: 0.12,
    emissive: isDark ? 0x26383b : 0x000000,
    emissiveIntensity: isDark ? 0.35 : 0,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0xd9825f : 0xc4653f,
    roughness: 0.36,
    metalness: 0.1,
    emissive: isDark ? 0xd9825f : 0x000000,
    emissiveIntensity: isDark ? 0.28 : 0,
  });
  const wingAccentMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x4fa3a5 : 0x14575c,
    roughness: 0.38,
    metalness: 0.2,
  });

  const fuselageGeo = new THREE.CylinderGeometry(0.02, 0.024, 0.21, 10);
  fuselageGeo.rotateX(Math.PI / 2);
  plane.add(new THREE.Mesh(fuselageGeo, bodyMat));

  const noseGeo = new THREE.ConeGeometry(0.02, 0.058, 10);
  noseGeo.rotateX(Math.PI / 2);
  const nose = new THREE.Mesh(noseGeo, bodyMat);
  nose.position.z = 0.132;
  plane.add(nose);

  const tailConeGeo = new THREE.ConeGeometry(0.024, 0.06, 10);
  tailConeGeo.rotateX(-Math.PI / 2);
  const tailCone = new THREE.Mesh(tailConeGeo, bodyMat);
  tailCone.position.z = -0.132;
  plane.add(tailCone);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(-0.008, 0.036);
  wingShape.lineTo(0.2, -0.046);
  wingShape.lineTo(0.2, -0.078);
  wingShape.lineTo(-0.008, -0.032);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.008,
    bevelEnabled: false,
  });
  wingGeo.rotateX(Math.PI / 2);
  const rightWing = new THREE.Mesh(wingGeo, wingAccentMat);
  rightWing.position.set(0.008, 0.002, 0.01);
  plane.add(rightWing);

  const leftWing = rightWing.clone();
  leftWing.scale.x = -1;
  plane.add(leftWing);

  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(0.056, 0);
  finShape.lineTo(0.014, 0.07);
  finShape.lineTo(-0.014, 0.07);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.007, bevelEnabled: false });
  finGeo.rotateY(Math.PI / 2);
  const fin = new THREE.Mesh(finGeo, tailMat);
  fin.position.set(-0.0035, 0.012, -0.094);
  plane.add(fin);

  const stabGeo = new THREE.BoxGeometry(0.125, 0.007, 0.028);
  const stab = new THREE.Mesh(stabGeo, bodyMat);
  stab.position.set(0, 0.011, -0.122);
  plane.add(stab);

  return plane;
}

/**
 * Multi-car stylized procedural train oriented with +Z locomotive forward, +Y up.
 */
export function createTrainGroup(isDark = false): THREE.Group {
  const train = new THREE.Group();

  const engineMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0xd9825f : 0xc4653f,
    roughness: 0.35,
    metalness: 0.18,
  });
  const bodyMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x4fa3a5 : 0x14575c,
    roughness: 0.4,
    metalness: 0.2,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xede3d2,
    roughness: 0.45,
    metalness: 0.1,
  });
  const windowMat = new THREE.MeshBasicMaterial({
    color: isDark ? 0xffe4a8 : 0xddebe8,
  });
  const wheelMat = new THREE.MeshStandardMaterial({
    color: 0x1f2a2e,
    roughness: 0.7,
    metalness: 0.4,
  });

  // Locomotive
  const engine = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.13, 0.28), engineMat);
  engine.position.set(0, 0.09, 0.18);
  train.add(engine);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.06), stripeMat);
  nose.position.set(0, 0.07, 0.34);
  train.add(nose);

  const headlamp = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), windowMat);
  headlamp.position.set(0, 0.1, 0.375);
  train.add(headlamp);

  // Passenger cars
  const carOffsets = [-0.14, -0.42];
  for (const cz of carOffsets) {
    const car = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.12, 0.24), bodyMat);
    car.position.set(0, 0.085, cz);
    train.add(car);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.136, 0.022, 0.244), stripeMat);
    roof.position.set(0, 0.15, cz);
    train.add(roof);

    const winBand = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.036, 0.19), windowMat);
    winBand.position.set(0, 0.098, cz);
    train.add(winBand);
  }

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.16, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const wz of [0.24, 0.1, -0.06, -0.22, -0.34, -0.5]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(0, 0.025, wz);
    train.add(w);
  }

  return train;
}

/**
 * Procedural compass dial texture for the floating 3D AuthModal compass (light & dark themes).
 */
export function createCompassDialTexture(isDark = false): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = isDark ? '#172A2D' : '#F6F0E4';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = isDark ? 'rgba(79, 163, 165, 0.35)' : 'rgba(20, 87, 92, 0.25)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = isDark ? 'rgba(217, 130, 95, 0.4)' : 'rgba(196, 101, 63, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 184, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2;
    const isMajor = i % 9 === 0;
    const isMid = i % 3 === 0;
    const inner = isMajor ? 186 : isMid ? 200 : 210;
    ctx.strokeStyle = isMajor
      ? isDark
        ? '#D9825F'
        : '#C4653F'
      : isDark
        ? 'rgba(237, 227, 210, 0.48)'
        : 'rgba(31, 42, 46, 0.5)';
    ctx.lineWidth = isMajor ? 5 : isMid ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * 222, cy + Math.sin(angle) * 222);
    ctx.stroke();
  }

  ctx.fillStyle = isDark ? 'rgba(79, 163, 165, 0.2)' : 'rgba(20, 87, 92, 0.14)';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? 132 : 84;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.lineTo(cx + Math.cos(a + 0.22) * 26, cy + Math.sin(a + 0.22) * 26);
    ctx.lineTo(cx + Math.cos(a - 0.22) * 26, cy + Math.sin(a - 0.22) * 26);
    ctx.closePath();
    ctx.fill();
  }

  ctx.font = 'bold 46px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isDark ? '#D9825F' : '#C4653F';
  ctx.fillText('N', cx, cy - 148);
  ctx.fillStyle = isDark ? '#EDE3D2' : '#14575C';
  ctx.fillText('S', cx, cy + 150);
  ctx.fillText('E', cx + 148, cy + 2);
  ctx.fillText('W', cx - 148, cy + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
