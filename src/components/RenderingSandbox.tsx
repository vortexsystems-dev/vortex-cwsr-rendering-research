import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Play, Pause, RotateCcw, StepForward, Layers } from 'lucide-react';
import {
  type RenderingMode,
  computeNyquistWaveletOctave,
  computePixelAngularSpread,
  evalSceneSDF,
  estimateSceneNormal,
  hash2D,
} from '../research/cwsrMath';

interface SandboxReadout {
  nyquistOctaves: number;
  nyquistFeatureMm: number;
  prunedPercent: number;
  sampleLabel: string;
}

const MODE_LABELS: { id: RenderingMode; label: string; caption: string }[] = [
  {
    id: 'cwsr',
    label: 'Vortex-CWSR (Novel)',
    caption: 'Nyquist frequency-gated wavelet cone marching with analytic soft shadows and zero LOD popping.',
  },
  {
    id: 'raster',
    label: 'Triangle Raster',
    caption: 'Discrete icosahedral/box mesh rasterization with faceted normals and visible polygon silhouettes.',
  },
  {
    id: 'splats',
    label: 'Gaussian Splats',
    caption: 'Depth-sorted anisotropic 2D elliptical splats alpha-composited across the surface volume.',
  },
  {
    id: 'pathtrace',
    label: 'Path Tracing',
    caption: 'Progressive Monte Carlo cosine-hemisphere bounce sampling showing stochastic convergence.',
  },
];

// Precompute deterministic 3D splats on the monument surface for Gaussian Splatting mode
interface SplatPoint {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  rx: number;
  ry: number;
  r: number;
  g: number;
  b: number;
}

function generateMonumentSplats(): SplatPoint[] {
  const splats: SplatPoint[] = [];
  const count = 420;
  for (let i = 0; i < count; i++) {
    // Fibonacci sphere + box projection hybrid
    const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const dx = Math.sin(phi) * Math.cos(theta);
    const dy = Math.cos(phi);
    const dz = Math.sin(phi) * Math.sin(theta);

    const isCore = i % 5 === 0;
    const scale = isCore ? 0.44 : 0.68 / Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz), 0.72);
    const x = dx * scale;
    const y = dy * scale;
    const z = dz * scale;

    splats.push({
      x,
      y,
      z,
      nx: dx,
      ny: dy,
      nz: dz,
      rx: isCore ? 0.09 : 0.14,
      ry: isCore ? 0.06 : 0.09,
      r: isCore ? 29 : 212,
      g: isCore ? 78 : 196,
      b: isCore ? 216 : 168,
    });
  }
  return splats;
}

const STATIC_SPLATS = generateMonumentSplats();

export const RenderingSandbox: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [mode, setMode] = useState<RenderingMode>('cwsr');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [maxOctaves, setMaxOctaves] = useState<number>(5.0);
  const [cameraDist, setCameraDist] = useState<number>(3.4);
  const [lightAzimuth, setLightAzimuth] = useState<number>(38);
  const [showNyquistOverlay, setShowNyquistOverlay] = useState<boolean>(false);

  const [readout, setReadout] = useState<SandboxReadout>({
    nyquistOctaves: 4.1,
    nyquistFeatureMm: 4.8,
    prunedPercent: 48,
    sampleLabel: 'Cones: 26,400',
  });

  // Mutable simulation refs so rAF loop never triggers React teardown
  const simTimeRef = useRef<number>(0.4);
  const frameCountRef = useRef<number>(0);
  const accumBufferRef = useRef<Float32Array | null>(null);
  const lastReadoutUpdateRef = useRef<number>(0);

  const paramsRef = useRef({
    mode,
    isPlaying,
    maxOctaves,
    cameraDist,
    lightAzimuth,
    showNyquistOverlay,
  });

  useEffect(() => {
    const prevMode = paramsRef.current.mode;
    const prevDist = paramsRef.current.cameraDist;
    const prevLight = paramsRef.current.lightAzimuth;
    paramsRef.current = {
      mode,
      isPlaying,
      maxOctaves,
      cameraDist,
      lightAzimuth,
      showNyquistOverlay,
    };
    if (prevMode !== mode || prevDist !== cameraDist || prevLight !== lightAzimuth) {
      frameCountRef.current = 0;
      if (accumBufferRef.current) {
        accumBufferRef.current.fill(0);
      }
    }
  }, [mode, isPlaying, maxOctaves, cameraDist, lightAzimuth, showNyquistOverlay]);

  const renderFrame = useCallback((advanceTime: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const {
      mode: curMode,
      maxOctaves: curOctaves,
      cameraDist: curDist,
      lightAzimuth: curAzimuth,
      showNyquistOverlay: curOverlay,
    } = paramsRef.current;

    if (advanceTime) {
      simTimeRef.current += 0.032;
    }
    const time = simTimeRef.current;
    frameCountRef.current += 1;

    // Fast internal pixel buffer for deterministic CPU rendering & crisp visualization
    const W = 280;
    const H = 168;
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }

    const azRad = (curAzimuth * Math.PI) / 180;
    const lx = Math.cos(azRad) * 0.72;
    const ly = 0.65;
    const lz = Math.sin(azRad) * 0.72;
    const lLen = Math.hypot(lx, ly, lz);
    const lightDir = { x: lx / lLen, y: ly / lLen, z: lz / lLen };

    const camPos = { x: 0, y: 0.35, z: curDist };
    const fov = 52;
    const tanHalfFov = Math.tan(((fov * Math.PI) / 180) * 0.5);
    const aspect = W / H;
    const pixelSpread = computePixelAngularSpread(fov, 720);

    // Camera slight pitch down toward origin
    const pitch = -0.11;
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    if (curMode === 'splats') {
      // Clear warm gallery paper sky backdrop
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#EFECE4');
      grad.addColorStop(0.65, '#E4DFD3');
      grad.addColorStop(1, '#CFC8B8');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Ground contact shadow disc
      ctx.fillStyle = 'rgba(24, 24, 27, 0.14)';
      ctx.beginPath();
      ctx.ellipse(W * 0.5, H * 0.78, W * 0.18 * (3.4 / curDist), H * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();

      const cosT = Math.cos(-time * 0.45);
      const sinT = Math.sin(-time * 0.45);
      const yFloat = 0.08 * Math.sin(time * 1.2);

      // Transform, project, and sort splats back-to-front
      const projected = STATIC_SPLATS.map((s) => {
        const wx = s.x * cosT - s.z * sinT;
        const wz = s.x * sinT + s.z * cosT;
        const wy = s.y + yFloat;

        const nwx = s.nx * cosT - s.nz * sinT;
        const nwz = s.nx * sinT + s.nz * cosT;

        const dx = wx - camPos.x;
        const dy = wy - camPos.y;
        const dz = wz - camPos.z;

        const ry = dy * cosP - dz * sinP;
        const rz = dy * sinP + dz * cosP;
        const depth = -rz;

        const ndotl = Math.max(0.15, nwx * lightDir.x + s.ny * lightDir.y + nwz * lightDir.z);
        return {
          sx: (dx / (depth * tanHalfFov * aspect) + 1) * 0.5 * W,
          sy: (1 - ry / (depth * tanHalfFov)) * 0.5 * H,
          depth,
          radX: (s.rx / Math.max(0.5, depth * tanHalfFov)) * H * 0.55,
          radY: (s.ry / Math.max(0.5, depth * tanHalfFov)) * H * 0.55,
          angle: Math.atan2(s.ny, nwx),
          r: Math.min(255, Math.round(s.r * (0.45 + 0.7 * ndotl))),
          g: Math.min(255, Math.round(s.g * (0.45 + 0.7 * ndotl))),
          b: Math.min(255, Math.round(s.b * (0.45 + 0.7 * ndotl))),
        };
      })
        .filter((p) => p.depth > 0.4)
        .sort((a, b) => b.depth - a.depth);

      for (const sp of projected) {
        const g = ctx.createRadialGradient(sp.sx, sp.sy, 0, sp.sx, sp.sy, Math.max(2, sp.radX));
        g.addColorStop(0, `rgba(${sp.r},${sp.g},${sp.b},0.88)`);
        g.addColorStop(0.55, `rgba(${sp.r},${sp.g},${sp.b},0.42)`);
        g.addColorStop(1, `rgba(${sp.r},${sp.g},${sp.b},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(sp.sx, sp.sy, Math.max(2, sp.radX), Math.max(1.5, sp.radY), sp.angle, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (curMode === 'raster') {
      // Classic Triangle / Meshlet Rasterizer representation (discrete triangles + wireframe edges)
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#F1EFE9');
      grad.addColorStop(0.62, '#E5E0D5');
      grad.addColorStop(1, '#CFC8BA');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Perspective ground grid lines
      ctx.strokeStyle = 'rgba(24, 24, 27, 0.12)';
      ctx.lineWidth = 1;
      for (let gx = -5; gx <= 5; gx++) {
        const x1 = W * 0.5 + (gx * 24) / Math.max(1.2, curDist * 0.35);
        const x2 = W * 0.5 + gx * 48;
        ctx.beginPath();
        ctx.moveTo(x1, H * 0.62);
        ctx.lineTo(x2, H);
        ctx.stroke();
      }

      // Build coarse discrete box-mesh triangles (rotating)
      const s = 0.68;
      const verts: [number, number, number][] = [
        [-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s],
        [-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s],
      ];
      const tris: [number, number, number][] = [
        [0, 1, 2], [0, 2, 3],
        [4, 6, 5], [4, 7, 6],
        [0, 4, 5], [0, 5, 1],
        [3, 2, 6], [3, 6, 7],
        [0, 3, 7], [0, 7, 4],
        [1, 5, 6], [1, 6, 2],
      ];

      const cosT = Math.cos(-time * 0.45);
      const sinT = Math.sin(-time * 0.45);
      const yFloat = 0.08 * Math.sin(time * 1.2);

      const tVerts = verts.map(([vx, vy, vz]) => {
        const wx = vx * cosT - vz * sinT;
        const wz = vx * sinT + vz * cosT;
        const wy = vy + yFloat;
        const dx = wx - camPos.x;
        const dy = wy - camPos.y;
        const dz = wz - camPos.z;
        const ry = dy * cosP - dz * sinP;
        const rz = dy * sinP + dz * cosP;
        const depth = -rz;
        return {
          wx,
          wy,
          wz,
          depth,
          sx: (dx / (depth * tanHalfFov * aspect) + 1) * 0.5 * W,
          sy: (1 - ry / (depth * tanHalfFov)) * 0.5 * H,
        };
      });

      const sortedTris = tris
        .map(([i0, i1, i2], idx) => {
          const v0 = tVerts[i0];
          const v1 = tVerts[i1];
          const v2 = tVerts[i2];
          // Face normal
          const ux = v1.wx - v0.wx;
          const uy = v1.wy - v0.wy;
          const uz = v1.wz - v0.wz;
          const vx = v2.wx - v0.wx;
          const vy = v2.wy - v0.wy;
          const vz = v2.wz - v0.wz;
          const nx = uy * vz - uz * vy;
          const ny = uz * vx - ux * vz;
          const nz = ux * vy - uy * vx;
          const nLen = Math.hypot(nx, ny, nz) || 1;
          const avgDepth = (v0.depth + v1.depth + v2.depth) / 3;
          const cross2d = (v1.sx - v0.sx) * (v2.sy - v0.sy) - (v1.sy - v0.sy) * (v2.sx - v0.sx);
          const ndotl = Math.max(0.18, (nx / nLen) * lightDir.x + (ny / nLen) * lightDir.y + (nz / nLen) * lightDir.z);
          return { v0, v1, v2, avgDepth, cross2d, ndotl, idx };
        })
        .filter((t) => t.cross2d < 0)
        .sort((a, b) => b.avgDepth - a.avgDepth);

      // Contact shadow
      ctx.fillStyle = 'rgba(24, 24, 27, 0.14)';
      ctx.beginPath();
      ctx.ellipse(W * 0.5, H * 0.78, W * 0.16 * (3.4 / curDist), H * 0.05, 0, 0, Math.PI * 2);
      ctx.fill();

      for (const tri of sortedTris) {
        const shade = Math.round(140 + 95 * tri.ndotl);
        ctx.fillStyle = `rgb(${shade}, ${Math.round(shade * 0.94)}, ${Math.round(shade * 0.84)})`;
        ctx.strokeStyle = '#1D4ED8';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(tri.v0.sx, tri.v0.sy);
        ctx.lineTo(tri.v1.sx, tri.v1.sy);
        ctx.lineTo(tri.v2.sx, tri.v2.sy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else {
      // Pixel-buffer Raymarcher for CWSR (Novel) and Stochastic Path Tracing
      const imgData = ctx.createImageData(W, H);
      const data = imgData.data;

      if (!accumBufferRef.current || accumBufferRef.current.length !== W * H * 3) {
        accumBufferRef.current = new Float32Array(W * H * 3);
      }
      const accum = accumBufferRef.current;
      const sampleCount = curMode === 'pathtrace' ? Math.min(24, frameCountRef.current) : 1;

      for (let py = 0; py < H; py++) {
        const ny = (1 - (2 * (py + 0.5)) / H) * tanHalfFov;
        for (let px = 0; px < W; px++) {
          const nx = ((2 * (px + 0.5)) / W - 1) * tanHalfFov * aspect;

          // Ray direction rotated by camera pitch
          const rdx = nx;
          const rdy = ny * cosP - -1 * sinP;
          const rdz = ny * sinP + -1 * cosP;
          const rLen = Math.hypot(rdx, rdy, rdz);
          const rd = { x: rdx / rLen, y: rdy / rLen, z: rdz / rLen };

          let t = 0.05;
          let hitMat = -1;
          let hitOctave = curOctaves;
          const maxSteps = curMode === 'cwsr' ? 38 : 34;

          for (let step = 0; step < maxSteps; step++) {
            const p = {
              x: camPos.x + rd.x * t,
              y: camPos.y + rd.y * t,
              z: camPos.z + rd.z * t,
            };

            const nyq =
              curMode === 'cwsr'
                ? computeNyquistWaveletOctave(t, pixelSpread, 0.08, curOctaves)
                : { activeOctaves: curOctaves, nyquistFeatureSize: 0.002, prunedRatio: 0, pixelAngularSpread: pixelSpread };

            hitOctave = nyq.activeOctaves;
            const res = evalSceneSDF(p, hitOctave, time);
            const hitEps = curMode === 'cwsr' ? Math.max(0.002, t * pixelSpread * 0.6) : 0.004;

            if (Math.abs(res.dist) < hitEps) {
              hitMat = res.materialId;
              break;
            }
            t += res.dist * 0.92;
            if (t > 14.0) break;
          }

          let rCol = 240;
          let gCol = 236;
          let bCol = 228;

          if (hitMat >= 0) {
            const hp = {
              x: camPos.x + rd.x * t,
              y: camPos.y + rd.y * t,
              z: camPos.z + rd.z * t,
            };
            const n = estimateSceneNormal(hp, hitOctave, time);

            // Soft shadow / AO check
            let shadow = 1.0;
            let st = 0.04;
            for (let s = 0; s < 10; s++) {
              const sp = {
                x: hp.x + lightDir.x * st,
                y: hp.y + lightDir.y * st,
                z: hp.z + lightDir.z * st,
              };
              const sd = evalSceneSDF(sp, Math.min(3, hitOctave), time).dist;
              if (sd < 0.002) {
                shadow = 0.2;
                break;
              }
              shadow = Math.min(shadow, (8.0 * sd) / st);
              st += Math.max(0.05, sd);
            }
            shadow = Math.max(0.22, Math.min(1.0, shadow));

            let ndotl = Math.max(0, n.x * lightDir.x + n.y * lightDir.y + n.z * lightDir.z);

            // Stochastic Path Tracing adds Monte Carlo cosine bounce noise when moving or early frames
            if (curMode === 'pathtrace') {
              const jitter = hash2D(px, py, frameCountRef.current * 0.37) - 0.5;
              const bounceNoise = jitter * 0.42;
              ndotl = Math.max(0, Math.min(1, ndotl + bounceNoise));
            }

            // Base material albedo
            let matR = 218;
            let matG = 212;
            let matB = 198;

            if (hitMat === 0) {
              // Ground checker / limestone floor
              const checker = (Math.floor(hp.x * 1.5) + Math.floor(hp.z * 1.5)) & 1;
              matR = checker ? 220 : 204;
              matG = checker ? 215 : 198;
              matB = checker ? 204 : 186;
            } else if (hitMat === 2) {
              // Deep Lapis inner core
              matR = 29;
              matG = 78;
              matB = 216;
            } else {
              // Carved architectural stone
              matR = 214;
              matG = 198;
              matB = 172;
            }

            // Warm key + cool sky bounce
            const skyFill = 0.25 + 0.15 * (n.y * 0.5 + 0.5);
            const lit = ndotl * shadow * 0.85 + skyFill;
            rCol = Math.min(255, matR * lit);
            gCol = Math.min(255, matG * lit);
            bCol = Math.min(255, matB * (lit + 0.04));

            // CWSR Nyquist Octave Heatmap visualization overlay
            if (curMode === 'cwsr' && curOverlay) {
              const octRatio = Math.max(0, Math.min(1, (hitOctave - 1.5) / Math.max(1, curOctaves - 1.5)));
              // High octaves (near) = Deep Lapis blue; low octaves (far) = Warm Terracotta
              rCol = rCol * 0.4 + (1 - octRatio) * 210;
              gCol = gCol * 0.4 + octRatio * 75 + (1 - octRatio) * 65;
              bCol = bCol * 0.4 + octRatio * 225;
            }

            // Distance fog blend into archival paper horizon
            const fog = Math.max(0, Math.min(1, (t - 6.0) / 8.0));
            rCol = rCol * (1 - fog) + 236 * fog;
            gCol = gCol * (1 - fog) + 232 * fog;
            bCol = bCol * (1 - fog) + 224 * fog;
          } else {
            // Sky gradient
            const skyT = py / H;
            rCol = 242 - skyT * 16;
            gCol = 238 - skyT * 16;
            bCol = 230 - skyT * 18;
          }

          const idx = (py * W + px) * 3;
          if (curMode === 'pathtrace' && !paramsRef.current.isPlaying) {
            // Progressive temporal accumulation when paused in Path Tracing mode
            accum[idx] = (accum[idx] * (sampleCount - 1) + rCol) / sampleCount;
            accum[idx + 1] = (accum[idx + 1] * (sampleCount - 1) + gCol) / sampleCount;
            accum[idx + 2] = (accum[idx + 2] * (sampleCount - 1) + bCol) / sampleCount;
            rCol = accum[idx];
            gCol = accum[idx + 1];
            bCol = accum[idx + 2];
          }

          const pIdx = (py * W + px) * 4;
          data[pIdx] = rCol;
          data[pIdx + 1] = gCol;
          data[pIdx + 2] = bCol;
          data[pIdx + 3] = 255;
        }
      }
      ctx.putImageData(imgData, 0, 0);
    }

    // Throttle React telemetry readout updates to <= 8 Hz
    const now = performance.now();
    if (now - lastReadoutUpdateRef.current > 130 || !advanceTime) {
      lastReadoutUpdateRef.current = now;
      const nyq = computeNyquistWaveletOctave(curDist, pixelSpread, 0.08, curOctaves);
      let sampleLabel = `Wavelet Cones: ${(W * H).toLocaleString()}`;
      if (curMode === 'raster') sampleLabel = 'Mesh Triangles: 12 (Coarse)';
      if (curMode === 'splats') sampleLabel = `3D Splats Sorted: ${STATIC_SPLATS.length}`;
      if (curMode === 'pathtrace') sampleLabel = `MC Rays/px: 1 spp (Frame ${frameCountRef.current})`;

      setReadout({
        nyquistOctaves: Number(nyq.activeOctaves.toFixed(1)),
        nyquistFeatureMm: Number((nyq.nyquistFeatureSize * 1000).toFixed(2)),
        prunedPercent: Math.round(nyq.prunedRatio * 100),
        sampleLabel,
      });
    }
  }, []);

  useEffect(() => {
    let rafId = 0;
    let cancelled = false;

    // Render initial frame immediately
    renderFrame(false);

    const tick = () => {
      if (cancelled) return;
      if (paramsRef.current.isPlaying) {
        renderFrame(true);
        rafId = requestAnimationFrame(tick);
      }
    };

    if (isPlaying) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [isPlaying, mode, maxOctaves, cameraDist, lightAzimuth, showNyquistOverlay, renderFrame]);

  const activeModeInfo = MODE_LABELS.find((m) => m.id === mode) ?? MODE_LABELS[0];

  return (
    <section id="sandbox" className="py-16 border-b border-[#DFDBD2]">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-mono tracking-wide text-[#57534E] mb-2">
              03. Interactive Rendering Comparison
            </p>
            <h2 className="font-serif text-3xl md:text-4xl font-semibold text-[#18181B]">
              Live Pipeline &amp; Vortex-CWSR Sandbox
            </h2>
          </div>
          <p className="text-sm text-[#57534E] max-w-md leading-relaxed">
            Switch between classical rasterization, Gaussian splats, Monte Carlo path tracing, and Ilija Veljkovic&apos;s{' '}
            <strong className="text-[#18181B] font-medium">Vortex-CWSR</strong>{' '}
            (funded by Vortex Systems) on the same live 3D scene.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Stage: Interactive Canvas (7/12) */}
          <div className="lg:col-span-7 flex flex-col bg-[#F2EFE9] border border-[#DFDBD2] rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[#DFDBD2]">
              <div className="flex items-center gap-1 p-1 bg-[#E7E3DA] rounded-lg overflow-x-auto">
                {MODE_LABELS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMode(item.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      mode === item.id
                        ? 'bg-[#FAF8F4] text-[#18181B] shadow-sm'
                        : 'text-[#57534E] hover:text-[#18181B]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <span className="text-xs font-mono tabular-nums text-[#57534E]">
                {readout.sampleLabel}
              </span>
            </div>

            <div className="relative w-full aspect-[5/3] bg-[#E8E4DA] rounded-lg overflow-hidden border border-[#DFDBD2]">
              <canvas
                ref={canvasRef}
                data-testid="rendering-sandbox-canvas"
                aria-label={`Live rendering preview in ${activeModeInfo.label} mode`}
                className="w-full h-full object-cover"
                style={{ imageRendering: mode === 'cwsr' ? 'auto' : 'pixelated' }}
              />
            </div>

            <p className="mt-3 text-sm text-[#57534E] leading-relaxed">
              <span className="font-semibold text-[#18181B]">{activeModeInfo.label}:</span> {activeModeInfo.caption}
            </p>
          </div>

          {/* Right Control & Concept Deck (5/12) */}
          <div className="lg:col-span-5 flex flex-col justify-between bg-[#FAF8F4] border border-[#DFDBD2] rounded-xl p-6 gap-6">
            <div>
              <h3 className="font-serif text-xl font-semibold text-[#18181B] mb-4">
                Pipeline Controls &amp; Nyquist Parameters
              </h3>

              {/* Playback controls */}
              <div className="flex items-center gap-2 mb-6">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-[#18181B] text-[#FAF8F4] hover:bg-[#27272A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {isPlaying ? 'Pause' : 'Play'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    renderFrame(true);
                  }}
                  className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-[#DFDBD2] bg-[#F2EFE9] text-[#18181B] hover:bg-[#E7E3DA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <StepForward className="w-3.5 h-3.5" />
                  Step Frame
                </button>
                <button
                  type="button"
                  onClick={() => {
                    simTimeRef.current = 0.4;
                    frameCountRef.current = 0;
                    setMaxOctaves(5.0);
                    setCameraDist(3.4);
                    setLightAzimuth(38);
                    renderFrame(false);
                  }}
                  aria-label="Reset simulation parameters"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#DFDBD2] bg-[#FAF8F4] text-[#57534E] hover:text-[#18181B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </div>

              {/* Parameter Sliders */}
              <div className="space-y-5">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="octave-slider" className="font-medium text-[#18181B]">
                      Max Wavelet Octaves (CWSR Detail)
                    </label>
                    <span className="font-mono tabular-nums text-[#1D4ED8] font-medium">
                      {maxOctaves.toFixed(1)} oct
                    </span>
                  </div>
                  <input
                    id="octave-slider"
                    type="range"
                    min="1"
                    max="7"
                    step="0.5"
                    value={maxOctaves}
                    onChange={(e) => setMaxOctaves( parseFloat(e.target.value) )}
                    className="w-full accent-[#1D4ED8] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="distance-slider" className="font-medium text-[#18181B]">
                      Camera Distance (Nyquist Cutoff)
                    </label>
                    <span className="font-mono tabular-nums text-[#18181B] font-medium">
                      {cameraDist.toFixed(1)} m
                    </span>
                  </div>
                  <input
                    id="distance-slider"
                    type="range"
                    min="2.2"
                    max="7.5"
                    step="0.2"
                    value={cameraDist}
                    onChange={(e) => setCameraDist(parseFloat(e.target.value))}
                    className="w-full accent-[#1D4ED8] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="light-slider" className="font-medium text-[#18181B]">
                      Key Light Azimuth
                    </label>
                    <span className="font-mono tabular-nums text-[#18181B] font-medium">
                      {lightAzimuth}°
                    </span>
                  </div>
                  <input
                    id="light-slider"
                    type="range"
                    min="-160"
                    max="160"
                    step="2"
                    value={lightAzimuth}
                    onChange={(e) => setLightAzimuth(parseInt(e.target.value, 10))}
                    className="w-full accent-[#1D4ED8] cursor-pointer"
                  />
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowNyquistOverlay((v) => !v)}
                    aria-pressed={showNyquistOverlay}
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      showNyquistOverlay
                        ? 'bg-[#1D4ED8]/10 border-[#1D4ED8] text-[#1E3A8A]'
                        : 'bg-[#F2EFE9] border-[#DFDBD2] text-[#18181B] hover:bg-[#E7E3DA]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Layers className="w-3.5 h-3.5" />
                      Visualize CWSR Nyquist Octave Gate
                    </span>
                    <span className="font-mono">{showNyquistOverlay ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Live Quantitative Readouts */}
            <div className="pt-4 border-t border-[#DFDBD2] grid grid-cols-3 gap-3">
              <div>
                <div className="text-[11px] text-[#57534E]">Active Octaves</div>
                <div className="font-mono text-base font-semibold tabular-nums text-[#18181B]">
                  {readout.nyquistOctaves.toFixed(1)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#57534E]">Nyquist Limit</div>
                <div className="font-mono text-base font-semibold tabular-nums text-[#18181B]">
                  {readout.nyquistFeatureMm} mm
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#57534E]">Freq. Pruned</div>
                <div className="font-mono text-base font-semibold tabular-nums text-[#1D4ED8]">
                  {readout.prunedPercent}%
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
