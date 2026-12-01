import { Suspense, useEffect, useMemo } from 'react';
import { extend } from '@react-three/fiber';
import { CanvasTexture, ExtrudeGeometry, Shape, SRGBColorSpace } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import plantUrl from './assets/plant.glb?url';
import { deskSeat, fitOfficeAsset, useOfficeAsset } from './office-assets';
import type { Employee } from './office-model';

type Vec = [number, number, number];
const Rounded = extend(RoundedBoxGeometry);
const oak = '#c8a488';
const ink = '#272a37';

export function Box({ at, size, color, bevel = .035, angle, cast = true }: {
  at: Vec; size: Vec; color: string; bevel?: number; angle?: Vec; cast?: boolean;
}) {
  return (
    <mesh position={at} rotation={angle} castShadow={cast} receiveShadow>
      {bevel > 0 ? <Rounded args={[...size, 1, Math.min(bevel, ...size.map((s) => s / 2))]} /> : <boxGeometry args={size} />}
      <meshStandardMaterial color={color} roughness={.82} />
    </mesh>
  );
}

export function Oval({ at, scale, color, angle }: { at: Vec; scale: Vec; color: string; angle?: Vec }) {
  return (
    <mesh position={at} scale={scale} rotation={angle} castShadow receiveShadow>
      <sphereGeometry args={[1, 20, 14]} />
      <meshStandardMaterial color={color} roughness={.78} />
    </mesh>
  );
}

export function Cylinder({ at, top, bottom, height, color }: { at: Vec; top: number; bottom: number; height: number; color: string }) {
  return (
    <mesh position={at} castShadow receiveShadow>
      <cylinderGeometry args={[top, bottom, height, 24]} />
      <meshStandardMaterial color={color} roughness={.72} />
    </mesh>
  );
}

export function Rug({ at, width, depth, color }: { at: Vec; width: number; depth: number; color: string }) {
  return (
    <mesh position={at} scale={[width, 1, depth]} receiveShadow>
      <cylinderGeometry args={[.5, .5, .019, 64]} />
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  );
}

export function Decor({ url, at, height, turn = 0 }: { url: string; at: Vec; height: number; turn?: number }) {
  const { scene } = useOfficeAsset(url);
  const decor = useMemo(() => {
    const model = scene.clone(true);
    return { model, ...fitOfficeAsset(model, height) };
  }, [scene, height]);
  return (
    <group position={at} rotation={[0, turn, 0]} scale={decor.scale}>
      <group position={decor.offset}><primitive object={decor.model} /></group>
    </group>
  );
}

export function Plant({ x, z, size = 1, y = .009 }: { x: number; z: number; size?: number; y?: number }) {
  return <Suspense fallback={null}><Decor url={plantUrl} at={[x, y, z]} height={size} /></Suspense>;
}

function Paper({ at, color = '#fff9ed', turn = 0 }: { at: Vec; color?: string; turn?: number }) {
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <Box at={[0, 0, 0]} size={[.405, .015, .52]} color={color} bevel={0} cast={false} />
      {[-.11, -.03, .05].map((z) => (
        <Box key={z} at={[-.025, .01, z]} size={[.29, .004, .019]} color="#a9a0aa" bevel={0} cast={false} />
      ))}
    </group>
  );
}

function Scanner() {
  return (
    <group position={[.68, .945, -.03]}>
      <Box at={[0, .065, 0]} size={[.89, .13, .57]} color="#e5deec" bevel={.055} />
      <Box at={[0, .141, 0]} size={[.71, .035, .45]} color="#9c8da7" />
      <Paper at={[.05, .17, .025]} turn={.095} />
      <Box at={[0, .235, -.18]} size={[.91, .071, .53]} angle={[.45, 0, 0]} color="#f0e7f2" />
      <Box at={[.30, .097, .288]} size={[.11, .029, .012]} color="#8b7bac" />
    </group>
  );
}

function ReviewBoard() {
  return (
    <group position={[.36, 1.57, -.49]}>
      <Box at={[0, -.56, 0]} size={[.07, .37, .42]} color={oak} />
      <Box at={[0, 0, 0]} size={[1.55, .90, .08]} color="#a08574" />
      <Box at={[0, 0, .049]} size={[1.44, .79, .02]} color="#e8dfcf" />
      {['#edc4b0', '#ddd1e9', '#b4c8ac', '#ecd8a9', '#c6c3dc', '#f1d2be'].map((color, i) => (
        <group key={color} position={[((i % 3) - 1) * .42, i < 3 ? .17 : -.20, .079]} rotation={[0, 0, (i % 2 ? -1 : 1) * .09]}>
          <Box at={[0, 0, 0]} size={[.31, .27, .025]} color={color} />
          <Box at={[0, -.05, .015]} size={[.17, .012, .01]} color="#8e777d" bevel={0} />
        </group>
      ))}
    </group>
  );
}

function Proofs() {
  return (
    <group position={[.53, .955, .15]}>
      <Box at={[0, -.024, 0]} size={[1.04, .04, .63]} color="#9baeaa" bevel={.037} />
      <Paper at={[-.245, .014, -.03]} turn={-.105} />
      <Paper at={[.25, .014, .012]} color="#f0e4f0" turn={.095} />
      <Box at={[.22, .039, -.025]} size={[.225, .009, .025]} color="#bd9088" bevel={0} />
      <Cylinder at={[-.42, .069, -.24]} top={.092} bottom={.077} height={.14} color="#dbc1aa" />
    </group>
  );
}

function Bottle({ at, color }: { at: Vec; color: string }) {
  return (
    <group position={at}>
      <Cylinder at={[0, .13, 0]} top={.106} bottom={.11} height={.26} color={color} />
      <Cylinder at={[0, .27, 0]} top={.068} bottom={.082} height={.055} color="#f0e8da" />
      <Box at={[0, .14, .101]} size={[.11, .082, .012]} color="#f3ebde" bevel={.006} />
    </group>
  );
}

const photoSweep = new Shape();
photoSweep.moveTo(-.43, 0);
photoSweep.lineTo(.16, 0);
photoSweep.quadraticCurveTo(.37, 0, .37, .22);
photoSweep.lineTo(.37, .56);
photoSweep.lineTo(.40, .56);
photoSweep.lineTo(.40, .22);
photoSweep.quadraticCurveTo(.40, -.024, .16, -.024);
photoSweep.lineTo(-.43, -.024);
photoSweep.closePath();
const backdrop = new ExtrudeGeometry(photoSweep, { depth: 1.32, bevelEnabled: false, curveSegments: 18 });

function PhotoStage() {
  return (
    <group position={[.35, .95, -.11]}>
      <mesh geometry={backdrop} position={[-.56, .022, -.04]} rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#c98f8c" roughness={.92} />
      </mesh>
      <Box at={[.10, .75, -.41]} size={[1.48, .46, .06]} color="#a98893" />
      {['#e9d6da', '#f1dfa9', '#dbd0e7', '#e8c3b8', '#cad9c6'].map((color, index) => (
        <group key={color} position={[(index - 2) * .265 + .10, .75, -.37]}>
          <Box at={[0, 0, 0]} size={[.231, .335, .018]} color={color} bevel={.008} />
          <Box at={[0, .026, .015]} size={[.069, .146, .025]} color="#faf4e6" />
          <Box at={[0, -.10, .013]} size={[.13, .015, .012]} color="#8f7482" bevel={0} />
        </group>
      ))}
      <Cylinder at={[.16, .086, .035]} top={.27} bottom={.27} height={.105} color="#f2e4de" />
      <Bottle at={[.20, .142, .035]} color="#8e505d" />
      <Bottle at={[-.03, .142, .071]} color="#bc8f74" />
      <Box at={[.93, .275, -.13]} size={[.05, .55, .05]} color={ink} />
      <Box at={[.93, .535, -.13]} size={[.13, .31, .32]} angle={[0, -.45, -.41]} color="#6f5e72" />
      <Box at={[.877, .535, -.107]} size={[.10, .25, .26]} angle={[0, -.45, -.41]} color="#fbf0d5" />
    </group>
  );
}

const screenPalettes = {
  materials: ['#9edaff', '#5c89ff'],
  research: ['#7ff1d0', '#49bdf5'],
  compliance: ['#c9deff', '#788cf5'],
  production: ['#f1a8ef', '#9295ff'],
} as const;

function Monitor({ at, turn = 0, employee, small = false }: { at: Vec; turn?: number; employee: Employee; small?: boolean }) {
  const theme = screenPalettes[employee.id];
  const image = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 384;
    canvas.height = 230;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const bg = ctx.createLinearGradient(0, 230, 384, 0);
      bg.addColorStop(0, '#13213c');
      bg.addColorStop(1, '#233d65');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 384, 230);
      ctx.fillStyle = '#131f36';
      ctx.fillRect(0, 0, 384, 27);
      ctx.fillRect(0, 27, 54, 203);
      ctx.fillStyle = theme[0];
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillText('GLOWIF', 14, 18);
      for (let i = 0; i < 5; i++) {
        ctx.globalAlpha = i === 0 ? .9 : .44;
        ctx.fillRect(12, 44 + i * 23, 21 + i % 3 * 4, 4);
      }
      const tile = (x: number, y: number, w: number, h: number) => {
        ctx.globalAlpha = .65;
        ctx.fillStyle = '#344d70';
        ctx.fillRect(x, y, w, h);
        ctx.globalAlpha = 1;
        ctx.fillStyle = theme[0];
        ctx.fillRect(x + 8, y + 9, 26, 3);
      };
      if (employee.id === 'production') {
        for (let i = 0; i < 3; i++) {
          const x = 68 + i * 102;
          tile(x, 45, 90, 139);
          ctx.fillStyle = i % 2 ? '#70679f' : '#405e8e';
          ctx.fillRect(x + 8, 66, 74, 89);
          ctx.fillStyle = i % 2 ? '#e9b8cf' : '#d8e6f9';
          ctx.beginPath();
          ctx.roundRect(x + 32, 81, 25, 55, 7);
          ctx.fill();
        }
      } else {
        tile(67, 41, 300, 99);
        ctx.strokeStyle = theme[1];
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i < 12; i++) ctx.lineTo(80 + i * 24, 117 - i * 3 - Math.sin(i * 1.61) * 14);
        ctx.stroke();
        [67, 218].forEach(x => tile(x, 151, 147, 61));
        ctx.fillStyle = theme[0];
        for (let i = 0; i < 7; i++) ctx.fillRect(80 + i * 15, 197 - (i * 7 % 21), 7, 5 + i * 7 % 21);
      }
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, [employee.id, theme]);
  useEffect(() => () => image.dispose(), [image]);
  return <group position={at} rotation={[0, turn, 0]} scale={small ? .79 : 1}>
    <Box at={[0, .40, 0]} size={[1.10, .66, .075]} color={ink} bevel={.027} />
    <mesh position={[0, .402, .042]}>
      <planeGeometry args={[1.01, .565]} />
      <meshBasicMaterial map={image} toneMapped={false} />
    </mesh>
    <Box at={[0, .04, .034]} size={[.43, .047, .28]} color={ink} bevel={.021} />
    <Box at={[0, .17, -.03]} size={[.074, .235, .085]} color={ink} bevel={.015} />
  </group>;
}

function TaskLamp({ color }: { color: string }) {
  return <group position={[1.3, .93, -.39]}>
    <Cylinder at={[0, .019, 0]} top={.157} bottom={.16} height={.046} color="#6d5654" />
    <Box at={[0, .245, 0]} size={[.038, .47, .04]} color="#7b685f" bevel={.014} />
    <Box at={[-.072, .48, .014]} size={[.22, .11, .15]} color="#383644" angle={[0, 0, -.16]} bevel={.027} />
    <mesh position={[-.082, .43, .011]} rotation={[0, 0, -.16]}>
      <boxGeometry args={[.143, .016, .108]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  </group>;
}

function DeskChair() {
  return <group position={[deskSeat.x, 0, deskSeat.z]}>
    {[0, 1, 2, 3, 4].map((i) => <group key={i} rotation={[0, i * Math.PI * 2 / 5, 0]}>
      <Box at={[0, .095, .17]} size={[.055, .06, .35]} color="#393744" bevel={.016} />
      <Oval at={[0, .052, .33]} scale={[.049, .05, .049]} color="#30313c" />
    </group>)}
    <Cylinder at={[0, .23, 0]} top={.064} bottom={.09} height={.3} color="#54525e" />
    <Box at={[0, .419, 0]} size={[.63, .115, .59]} color="#4b4658" bevel={.074} />
    <Box at={[0, .706, .266]} size={[.565, .575, .107]} color="#524d61" bevel={.075} angle={[-.12, 0, 0]} />
    {[-.324, .324].map(x => <group key={x}>
      <Box at={[x, .54, .07]} size={[.043, .21, .073]} color={ink} bevel={.015} />
      <Box at={[x, .653, .014]} size={[.073, .05, .32]} color="#666071" bevel={.014} />
    </group>)}
  </group>;
}

export function Desk({ employee, active, select }: { employee: Employee; active: boolean; select: () => void }) {
  const [accent] = screenPalettes[employee.id];
  return (
    <group onClick={(event) => {
      if (event.delta > 5) return;
      event.stopPropagation();
      select();
    }}>
      <Rug at={[0, .009, .50]} width={employee.id === 'research' ? 4.9 : 4.44}
        depth={employee.id === 'materials' ? 3.83 : 3.60} color={employee.id === 'materials' ? '#6e6878' : '#827b8a'} />
      <Box at={[0, .86, 0]} size={[3.27, .131, 1.55]} color={oak} bevel={.037} />
      <mesh position={[0, .774, .71]}>
        <boxGeometry args={[2.91, .021, .031]} />
        <meshBasicMaterial color={active ? accent : '#94769e'} toneMapped={false} />
      </mesh>
      {[-1.30, 1.26].map((x) => <group key={x} position={[x, 0, 0]}>
        <Box at={[0, .406, -.03]} size={[.53, .81, 1.28]} color="#ad9788" bevel={.045} />
        <Box at={[0, .415, .62]} size={[.46, .742, .054]} color="#c5b0a0" bevel={.028} />
        {[.275, .534].map(y => <group key={y}>
          <Box at={[0, y, .65]} size={[.45, .017, .009]} color="#8b766b" bevel={0} cast={false} />
          <Box at={[0, y + .08, .677]} size={[.165, .025, .04]} color="#685c60" bevel={.009} />
        </group>)}
      </group>)}
      <Box at={[0, .54, -.63]} size={[2.07, .415, .048]} color="#a18c80" bevel={.028} />
      <Box at={[-.53, .929, .43]} size={[.77, .022, .475]} color="#777184" bevel={.022} />
      <Box at={[deskSeat.x, .956, .45]} size={[.55, .038, .178]} color="#d1c5c2" bevel={.022} />
      <Oval at={[-.081, .951, .43]} scale={[.063, .031, .086]} color="#4a465a" />
      <Monitor employee={employee} at={[-.86, .936, -.367]} turn={.24} />
      <Monitor employee={employee} at={[.13, .936, -.45]} turn={-.21} small />
      {(employee.id === 'production' || employee.id === 'materials') && <group position={[.98, 1.31, -.14]} rotation={[0, -.28, -.08]}>
        <mesh renderOrder={3}><planeGeometry args={[.57, .38]} />
          <meshBasicMaterial color={accent} transparent opacity={active ? .39 : .18} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh position={[0, .19, .007]}><boxGeometry args={[.57, .012, .01]} /><meshBasicMaterial color={accent} toneMapped={false} /></mesh>
        {[0, 1, 2].map((i) => <mesh key={i} position={[-.08, .096 - i * .087, .013]}>
          <planeGeometry args={[.19 + i * .063, .022]} /><meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>)}
      </group>}
      {employee.id === 'materials' && <group position={[.205, 0, .28]} scale={.86}><Scanner /></group>}
      {employee.id === 'research' && <group position={[.50, 0, -.22]} rotation={[0, -.5, 0]} scale={.84}><ReviewBoard /></group>}
      {employee.id === 'compliance' && <group position={[.21, .065, .11]} scale={.94}><Proofs /></group>}
      {employee.id === 'production' && <group position={[.26, .29, .08]} scale={.70}><PhotoStage /></group>}
      <TaskLamp color={accent} />
      <DeskChair />
      <Plant x={-1.56} z={-1.05} size={.66} />
      <Plant x={1.86} z={.79} size={employee.id === 'production' ? 1.19 : .89} />
    </group>
  );
}
