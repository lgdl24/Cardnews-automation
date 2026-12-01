import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { BackSide, CanvasTexture, Color, DoubleSide, InstancedMesh, Matrix4, Object3D, PlaneGeometry, RepeatWrapping, SRGBColorSpace, type ShaderMaterial } from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { Box, Cylinder, Decor, Plant, Rug } from './OfficeFurnishings';
import chairUrl from './assets/chair.glb?url';

const frame = '#303645';
const stone = '#d8bda1';
const timber = '#94613f';
const brass = '#c89f67';
const glass = '#b6ddf9';

function Glow({ at, size, color = '#ffc486' }: {
  at: [number, number, number]; size: [number, number, number]; color?: string;
}) {
  return <mesh position={at}><boxGeometry args={size} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>;
}

function Glass({ width, height }: { width: number; height: number }) {
  return <mesh renderOrder={2}>
    <planeGeometry args={[width, height]} />
    <meshStandardMaterial color={glass} transparent opacity={.13} depthWrite={false} side={DoubleSide} roughness={.13} metalness={.27} />
  </mesh>;
}

function WindowWall({ at, width, modules, turn = 0, height = 5.65 }: {
  at: [number, number, number]; width: number; modules: number; turn?: number; height?: number;
}) {
  return <group position={at} rotation={[0, turn, 0]}>
    <group position={[0, height / 2, 0]}><Glass width={width} height={height} /></group>
    {Array.from({ length: modules + 1 }, (_, i) => (
      <Box key={i} at={[(i / modules - .5) * width, height / 2, .05]} size={[.12, height, .17]} color={frame} bevel={.014} cast={false} />
    ))}
    {[.16, height * .46, height - .1].map((y) => (
      <Box key={y} at={[0, y, .05]} size={[width, .113, .17]} color={frame} bevel={.013} cast={false} />
    ))}
  </group>;
}

function Railing({ at, length, turn = 0 }: { at: [number, number, number]; length: number; turn?: number }) {
  const sections = Math.max(2, Math.round(length / 1.65));
  return <group position={at} rotation={[0, turn, 0]}>
    <group position={[0, .51, 0]}><Glass width={length} height={.94} /></group>
    <Box at={[0, 1.015, 0]} size={[length + .08, .058, .075]} color={brass} bevel={.018} cast={false} />
    {Array.from({ length: sections + 1 }, (_, i) => (
      <Box key={i} at={[(i / sections - .5) * length, .53, .015]} size={[.056, 1.01, .061]} color={frame} bevel={.012} cast={false} />
    ))}
  </group>;
}

function surfaceTexture(draw: (ctx: CanvasRenderingContext2D, size: number) => void, size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, size);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function Limestone() {
  const texture = useMemo(() => {
    const map = surfaceTexture((ctx, size) => {
      ctx.fillStyle = '#bb9a82';
      ctx.fillRect(0, 0, size, size);
      for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) {
        const w = size / 3;
        const tone = (x * 11 + y * 7) % 8;
        const tile = ctx.createLinearGradient(x * w, y * w, (x + 1) * w, (y + 1) * w);
        tile.addColorStop(0, `rgb(${218 + tone},${197 + tone},${178 + tone})`);
        tile.addColorStop(.6, '#c8ab97');
        tile.addColorStop(1, '#d7bba4');
        ctx.fillStyle = tile;
        ctx.fillRect(x * w + 1.4, y * w + 1.4, w - 2.8, w - 2.8);
      }
      for (let i = 0; i < 41500; i++) {
        const x = ((i * 73 + 17) * (i % 17 + 1)) % size;
        const y = ((i * 27 + 75) * (i % 23 + 1)) % size;
        ctx.fillStyle = i % 2 ? 'rgba(82,58,43,.07)' : 'rgba(255,239,225,.09)';
        ctx.fillRect(x + .32, y + .36, 1 + i % 3, 1);
      }
    });
    map.wrapS = map.wrapT = RepeatWrapping;
    map.repeat.set(6, 4);
    return map;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <planeGeometry args={[20.5, 15.8]} />
    <meshStandardMaterial map={texture} color="#ead5c6" roughness={.32} metalness={.12} bumpMap={texture} bumpScale={.014} />
  </mesh>;
}

function FloorReflection() {
  const wide = useThree(({ size }) => size.width > 820);
  const reflection = useMemo(() => {
    if (!wide) return null;
    const surface = new Reflector(new PlaneGeometry(20.47, 15.77), {
      textureWidth: 576, textureHeight: 408, multisample: 0, clipBias: .001,
      shader: {
        name: 'LimestoneReflection',
        uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
        vertexShader: `
          uniform mat4 textureMatrix;
          varying vec4 vUv;
          #include <common>
          #include <logdepthbuf_pars_vertex>
          void main() {
            vUv = textureMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            #include <logdepthbuf_vertex>
          }`,
        fragmentShader: `
          uniform sampler2D tDiffuse;
          varying vec4 vUv;
          #include <logdepthbuf_pars_fragment>
          void main() {
            #include <logdepthbuf_fragment>
            vec2 uv = vUv.xy / vUv.w;
            vec2 shift = vec2(.0036, .006);
            vec3 reflection = texture2D(tDiffuse, uv).rgb * .34
              + texture2D(tDiffuse, uv + shift).rgb * .165 + texture2D(tDiffuse, uv - shift).rgb * .165
              + texture2D(tDiffuse, uv + shift * vec2(-1., 1.)).rgb * .165
              + texture2D(tDiffuse, uv + shift * vec2(1., -1.)).rgb * .165;
            gl_FragColor = vec4(reflection, .22);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      },
    });
    const material = surface.material as ShaderMaterial;
    material.transparent = true;
    material.depthWrite = false;
    surface.rotation.x = -Math.PI / 2;
    surface.position.y = .002;
    const render = surface.onBeforeRender.bind(surface);
    const lastView = new Matrix4();
    let previous = -Infinity;
    surface.onBeforeRender = (...args) => {
      const now = performance.now();
      const view = args[2].matrixWorld;
      if (now - previous < (view.equals(lastView) ? 380 : 85)) return;
      previous = now;
      lastView.copy(view);
      render(...args);
    };
    return surface;
  }, [wide]);
  useEffect(() => () => {
    reflection?.dispose();
    reflection?.geometry.dispose();
  }, [reflection]);
  return reflection ? <primitive object={reflection} /> : null;
}

const skyVertex = 'varying vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const skyFragment = `
  varying vec3 dir;
  void main() {
    vec3 d = normalize(dir);
    vec3 horizon = vec3(.51, .52, .67);
    vec3 zenith = vec3(.14, .22, .40);
    vec3 base = mix(horizon, zenith, smoothstep(-.08, .6, d.y));
    float afterglow = pow(max(dot(d, normalize(vec3(-.86, .03, -.48))), 0.0), 10.0);
    base += afterglow * vec3(.29, .17, .095);
    base = mix(base, vec3(.15, .19, .31), smoothstep(.05, .62, -d.y));
    gl_FragColor = vec4(base, 1.0);
  }`;

const cityColours = ['#9899bc', '#c6b9d1', '#c2c9e4', '#aea6c2'];
const city = [0, 1, 2, 3].flatMap((layer) => Array.from({ length: 24 }, (_, i) => ({
  roof: -6.1 + ((i * 127 + layer * 57) % 57) / 4 + layer * .33,
  width: 1.12 + ((i * 19 + layer * 7) % 27) / 11,
  x: -38 + i * 3.28 + layer * 1.27 + ((i * 7) % 13) / 10,
  z: -16 - layer * 8.4 - ((i * 7) % 5),
  turn: (i % 4 - 1.5) * .09,
  color: cityColours[(i + layer) % cityColours.length]!,
}))).concat(Array.from({ length: 11 }, (_, i) => ({
  roof: -7 + (i * 7 % 15), width: 1.38 + i % 4 * .31,
  x: -14.9 - i * .65, z: -11 + i * 2.65, turn: .04, color: '#aaaac9',
})));

function Skyline() {
  const facades = useRef<InstancedMesh>(null);
  const caps = useRef<InstancedMesh>(null);
  const invalidate = useThree((state) => state.invalidate);
  const windows = useMemo(() => surfaceTexture((ctx, size) => {
    ctx.fillStyle = '#37435e';
    ctx.fillRect(0, 0, size, size);
    const width = size / 7;
    const height = size / 53;
    for (let x = 0; x < 7; x++) for (let y = 0; y < 53; y++) {
      const lit = (x * 29 + y * 7 + x * y * 2) % 25;
      ctx.fillStyle = lit > 18 ? (lit % 2 ? '#f0c4a2' : '#9dc7eb') : lit < 7 ? '#6d7b99' : '#4e5f7c';
      ctx.fillRect(x * width + width * .22, y * height + height * .23, width * .50, height * .43);
    }
  }), []);
  useEffect(() => () => windows.dispose(), [windows]);
  useLayoutEffect(() => {
    const front = facades.current;
    const top = caps.current;
    if (!front || !top) return;
    const transform = new Object3D();
    city.forEach((tower, i) => {
      const height = tower.roof + 28.5;
      transform.rotation.y = tower.turn;
      transform.scale.set(tower.width, height, tower.width * .82);
      transform.position.set(tower.x, tower.roof - height / 2, tower.z);
      transform.updateMatrix();
      front.setMatrixAt(i, transform.matrix);
      front.setColorAt(i, new Color(tower.color));
      transform.scale.set(tower.width * 1.035, .14, tower.width * .86);
      transform.position.y = tower.roof + .04;
      transform.updateMatrix();
      top.setMatrixAt(i, transform.matrix);
    });
    front.instanceMatrix.needsUpdate = true;
    if (front.instanceColor) front.instanceColor.needsUpdate = true;
    top.instanceMatrix.needsUpdate = true;
    front.computeBoundingSphere();
    top.computeBoundingSphere();
    invalidate();
  }, [invalidate]);
  return <group>
    <mesh renderOrder={-5}>
      <sphereGeometry args={[126, 28, 14]} />
      <shaderMaterial side={BackSide} depthWrite={false} fog={false} vertexShader={skyVertex} fragmentShader={skyFragment} />
    </mesh>
    <mesh position={[0, -28.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[215, 220]} /><meshBasicMaterial color="#25344c" />
    </mesh>
    <instancedMesh ref={facades} args={[undefined, undefined, city.length]}>
      <boxGeometry /><meshBasicMaterial map={windows} />
    </instancedMesh>
    <instancedMesh ref={caps} args={[undefined, undefined, city.length]}>
      <boxGeometry /><meshBasicMaterial color="#4f5973" />
    </instancedMesh>
  </group>;
}

function Stairs() {
  const count = 14;
  const rise = 2.9 / count;
  const tread = .355;
  return <group position={[-8.65, 0, -.95]}>
    {Array.from({ length: count }, (_, i) => (
      <group key={i} position={[0, rise * (i + 1), -i * tread]}>
        <Box at={[0, -.104, 0]} size={[1.86, .215, tread + .033]} color={i % 2 ? '#bc9677' : '#c6a88e'} bevel={.018} />
        <Glow at={[0, -.067, tread / 2 + .015]} size={[1.75, .027, .009]} />
        {i % 3 === 0 && [-.92, .92].map((x) => (
          <Box key={x} at={[x, .51, 0]} size={[.043, 1.02, .048]} color={frame} bevel={.008} />
        ))}
      </group>
    ))}
    {[-.92, .92].map((x) => <group key={x} position={[x, 2.51, -(count - 1) * tread / 2]} rotation={[Math.atan2(2.7, (count - 1) * tread), 0, 0]}>
      <Box at={[0, 0, 0]} size={[.068, .068, 5.62]} color={brass} bevel={.016} />
      <mesh position={[0, -.47, 0]} rotation={[0, Math.PI / 2, 0]} renderOrder={2}>
        <planeGeometry args={[5.52, .82]} />
        <meshStandardMaterial color={glass} side={DoubleSide} transparent opacity={.16} depthWrite={false} roughness={.15} />
      </mesh>
    </group>)}
  </group>;
}

function Mezzanine() {
  return <>
    <Box at={[-6.87, 2.81, -6.32]} size={[6.73, .32, 2.95]} color={stone} bevel={.06} />
    <Box at={[-9.27, 2.81, -3.69]} size={[1.88, .32, 2.39]} color={stone} bevel={.045} />
    <Glow at={[-6.87, 2.78, -4.829]} size={[6.60, .047, .021]} color="#ffc284" />
    <Railing at={[-6.18, 2.97, -4.86]} length={4.92} />
    <Railing at={[-3.67, 2.97, -6.29]} length={2.91} turn={Math.PI / 2} />
    <Plant x={-5.02} z={-6.77} y={2.975} size={1.38} />
    <Plant x={-7.42} z={-6.85} y={2.975} size={1.58} />
    <Box at={[-4.14, 3.15, -6.92]} size={[1.3, .35, .46]} color="#747b68" />
    <Stairs />
  </>;
}

function OfficeSign() {
  const map = useMemo(() => surfaceTexture((ctx, size) => {
    ctx.translate(size / 2, 0);
    ctx.lineWidth = 9;
    ctx.strokeStyle = '#95e3ff';
    ctx.fillStyle = '#d6f6ff';
    ctx.shadowColor = '#39acff';
    ctx.shadowBlur = 25;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 61); ctx.lineTo(88, 113); ctx.lineTo(88, 214); ctx.lineTo(0, 267);
    ctx.lineTo(-88, 214); ctx.lineTo(-88, 113); ctx.closePath(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-88, 113); ctx.lineTo(0, 168); ctx.lineTo(88, 113);
    ctx.moveTo(0, 168); ctx.lineTo(0, 267); ctx.stroke();
    ctx.font = '700 53px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AI OFFICE', 0, 366);
  }), []);
  useEffect(() => () => map.dispose(), [map]);
  return <mesh position={[-.65, 3.35, -7.095]}><planeGeometry args={[3.13, 3.13]} />
    <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} />
  </mesh>;
}

function Lounge() {
  return <group position={[-.25, 0, -5.95]}>
    <Rug at={[0, .01, .56]} width={5} depth={2.59} color="#7c737d" />
    <Box at={[0, .26, -.25]} size={[3.35, .43, .96]} color="#a4988b" bevel={.12} />
    <Box at={[0, .7, -.66]} size={[3.33, .72, .29]} color="#c2b3a1" bevel={.13} />
    {[-1.51, 1.51].map((x) => <Box key={x} at={[x, .54, -.25]} size={[.31, .53, 1.08]} color="#cdc0b0" bevel={.105} />)}
    {[-.94, 0, .94].map((x) => <group key={x}>
      <Box at={[x, .51, -.18]} size={[.88, .16, .74]} color="#e0c9b3" bevel={.075} />
      <Box at={[x, .79, -.51]} size={[.89, .49, .16]} color="#d4c0af" bevel={.075} angle={[.14, 0, 0]} />
    </group>)}
    <Box at={[-1.06, .77, -.28]} size={[.43, .46, .17]} color="#8d818c" angle={[.28, .25, -.26]} bevel={.078} />
    <Box at={[1.04, .77, -.28]} size={[.40, .43, .17]} color="#bc9370" angle={[.22, -.24, .22]} bevel={.072} />
    <Cylinder at={[.29, .22, 1.1]} top={.18} bottom={.33} height={.40} color={frame} />
    <Cylinder at={[.29, .45, 1.1]} top={.63} bottom={.63} height={.082} color="#816349" />
    <Box at={[.40, .507, 1.19]} size={[.32, .03, .23]} color="#bbaa9d" bevel={.012} />
    <Cylinder at={[.08, .57, .99]} top={.075} bottom={.055} height={.16} color="#e7c4a3" />
  </group>;
}

function Boardroom() {
  return <group position={[6.2, 0, -5.13]}>
    <WindowWall at={[0, 0, 2.02]} width={5.9} height={3.64} modules={3} />
    <WindowWall at={[-2.95, 0, 0]} width={4.04} height={3.64} modules={2} turn={Math.PI / 2} />
    {[-2.96, -.98, .98, 2.96].map((x) => <Box key={x} at={[x, 3.66, 0]} size={[.095, .09, 4.14]} color={frame} bevel={.02} />)}
    {[-2.035, 0, 2.035].map((z) => <Box key={z} at={[0, 3.66, z]} size={[5.99, .09, .095]} color={frame} bevel={.02} />)}
    <group position={[0, 3.65, 0]} rotation={[-Math.PI / 2, 0, 0]}><Glass width={5.9} height={4.05} /></group>
    <Glow at={[0, 3.6, -.60]} size={[3.96, .043, .15]} color="#fff0c2" />
    <Box at={[0, 1.97, -1.97]} size={[3.48, 1.43, .098]} color="#dbc7b1" bevel={.024} />
    <Box at={[0, 1.97, -1.909]} size={[3.36, 1.27, .039]} color="#f4e4d1" bevel={.015} />
    {Array.from({ length: 8 }, (_, i) => (
      <Box key={i} at={[(i - 3.5) * .37, 2.19 - (i % 3) * .23, -1.884]} size={[.26, .045, .01]} color={['#8ba9ac', '#c78e7d', '#c5ab81'][i % 3]!} bevel={0} cast={false} />
    ))}
    <Box at={[0, .89, -.05]} size={[3.61, .124, 1.29]} color="#b78662" bevel={.05} />
    {[-1.22, 1.22].map((x) => <Box key={x} at={[x, .42, -.05]} size={[.13, .84, .89]} color={frame} bevel={.018} />)}
    {[-1.18, 0, 1.18].map((x) => <Decor key={x} url={chairUrl} at={[x, .019, 1.03]} height={.84} turn={Math.PI} />)}
    <Decor url={chairUrl} at={[.82, .019, -1.14]} height={.84} />
    <Decor url={chairUrl} at={[-.82, .019, -1.14]} height={.84} />
    {[-.9, .6, 1.24].map((x) => <Cylinder key={x} at={[x, 1.008, .24]} top={.062} bottom={.052} height={.115} color="#e9d6c3" />)}
  </group>;
}

function Shelf({ x, z, turn = 0 }: { x: number; z: number; turn?: number }) {
  return <group position={[x, 0, z]} rotation={[0, turn, 0]}>
    <Box at={[0, .78, -.235]} size={[2.06, 1.55, .08]} color="#835537" bevel={.024} />
    {[-1.01, 0, 1.01].map((x) => <Box key={x} at={[x, .78, 0]} size={[.075, 1.56, .48]} color="#be936e" bevel={.014} />)}
    {[.064, .5, .99, 1.56].map((y) => <Box key={y} at={[0, y, 0]} size={[2.1, .067, .48]} color="#ca9c76" bevel={.015} />)}
    <Glow at={[0, 1.51, .05]} size={[1.92, .016, .082]} />
    {Array.from({ length: 22 }, (_, i) => {
      const h = .16 + (i % 7) * .027;
      const row = i % 3;
      return <Box key={i} at={[-.88 + Math.floor(i / 3) * .224, [.102, .537, 1.026][row]! + h / 2, .015]}
        size={[.107 + i % 3 * .02, h, .239]} color={['#dbccc2', '#738b90', '#bbc1d2', '#c28d78', '#a99673'][i % 5]!} bevel={.009} />;
    })}
  </group>;
}

export function OfficeArchitecture() {
  return <>
    <Skyline />
    <Box at={[0, -.22, 0]} size={[20.66, .42, 15.9]} color="#a79591" bevel={.055} />
    <WindowWall at={[0, 0, -7.84]} width={20.45} modules={9} />
    <WindowWall at={[-10.22, 0, -1]} width={13.69} modules={6} turn={Math.PI / 2} />
    <WindowWall at={[0, -3.05, 7.83]} width={20.6} modules={10} height={2.8} />
    <Limestone />
    <FloorReflection />
    <Railing at={[.28, 0, 7.75]} length={20.02} />
    <Railing at={[10.2, 0, 2.34]} length={10.9} turn={Math.PI / 2} />
    <Mezzanine />
    <Box at={[-.65, 2.37, -7.52]} size={[6.28, 4.72, .38]} color="#523d3d" bevel={.043} />
    {Array.from({ length: 39 }, (_, i) => <Box key={i} at={[-3.68 + i * .159, 2.35, -7.27]} size={[.088, 4.69, .204]} color={i % 3 === 0 ? '#986141' : timber} bevel={.011} cast={false} />)}
    <Box at={[-.65, 3.35, -7.146]} size={[3.82, 2.46, .07]} color="#343547" bevel={.042} />
    <OfficeSign />
    {[-3.2, 1.84].map((x) => <group key={x}>
      <Glow at={[x, 2.08, -7.12]} size={[.042, 2.67, .036]} />
      <pointLight position={[x, 2.1, -6.73]} color="#ffad70" intensity={10} distance={3} decay={2} />
    </group>)}
    <Lounge />
    <Boardroom />
    <Shelf x={-5.45} z={-6.84} />
    <Shelf x={-7.72} z={3.53} turn={.14} />
    {([[-9.25, 3.6, 1.73], [-8.84, -5.5, 1.55], [-3.45, -5.5, 1.8], [2.04, -6.2, 1.8], [8.5, -2.2, 1.65],
      [9.25, 4.0, 1.86], [7.7, 6.42, 1.29], [-5.9, 6.12, 1.35], [-8.62, 5.84, 1.5], [2.86, 6.15, 1.27]] as const)
      .map(([x, z, size]) => <Plant key={x} x={x} z={z} size={size} />)}
  </>;
}
