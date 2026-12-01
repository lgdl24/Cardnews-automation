import { Suspense, useEffect, useMemo } from 'react';
import { extend } from '@react-three/fiber';
import { CanvasTexture, ExtrudeGeometry, Shape, SRGBColorSpace } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import chairUrl from './assets/chair.glb?url';
import plantUrl from './assets/plant.glb?url';
import { deskSeat, fitOfficeAsset, useOfficeAsset } from './office-assets';
import type { Employee } from './office-model';

type Vec = [number, number, number];
const Rounded = extend(RoundedBoxGeometry);
const cream = '#f4eddf';
const oak = '#c5a07c';
const ink = '#423645';

export function Box({ at, size, color, bevel = .035, angle, cast = true }: {
  at: Vec; size: Vec; color: string; bevel?: number; angle?: Vec; cast?: boolean;
}) {
  return (
    <mesh position={at} rotation={angle} castShadow={cast} receiveShadow>
      {bevel > 0 ? <Rounded args={[...size, 2, Math.min(bevel, ...size.map((s) => s / 2))]} /> : <boxGeometry args={size} />}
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

function Cylinder({ at, top, bottom, height, color }: { at: Vec; top: number; bottom: number; height: number; color: string }) {
  return (
    <mesh position={at} castShadow receiveShadow>
      <cylinderGeometry args={[top, bottom, height, 24]} />
      <meshStandardMaterial color={color} roughness={.72} />
    </mesh>
  );
}

function Rug({ at, width, depth, color }: { at: Vec; width: number; depth: number; color: string }) {
  return (
    <mesh position={at} scale={[width, 1, depth]} receiveShadow>
      <cylinderGeometry args={[.5, .5, .019, 64]} />
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  );
}

function OakFloor({ width, depth }: { width: number; depth: number }) {
  const grain = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 768;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const shades = ['#cfac86', '#dabb96', '#d4b18b', '#ddbf9e', '#d7b691', '#cbaa84'];
    for (let row = 0; row < 21; row++) {
      for (let col = -1; col < 5; col++) {
        const x = col * 265 + (row % 3) * 83;
        const y = row * 37;
        ctx.fillStyle = shades[(row * 11 + col + 1) % shades.length]!;
        ctx.fillRect(x, y, 265, 37);
        ctx.fillStyle = 'rgba(104,65,40,.16)';
        ctx.fillRect(x, y, 265, 1);
        ctx.fillRect(x, y, 1, 37);
        ctx.fillStyle = 'rgba(114,75,51,.07)';
        for (let line = 1; line < 7; line++) {
          const offset = (col + 1) * 19 + line * 11;
          ctx.fillRect(x + offset, y + line * 5, 110 + (row + line) % 5 * 13, 1);
        }
      }
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }, []);
  useEffect(() => () => grain?.dispose(), [grain]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .006, 0]} receiveShadow>
      <planeGeometry args={[width, depth]} />
      <meshStandardMaterial map={grain} color={grain ? '#ffffff' : oak} roughness={.86} />
    </mesh>
  );
}

function Decor({ url, at, height, turn = 0 }: { url: string; at: Vec; height: number; turn?: number }) {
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

function Plant({ x, z, size = 1 }: { x: number; z: number; size?: number }) {
  return <Suspense fallback={null}><Decor url={plantUrl} at={[x, .009, z]} height={size} /></Suspense>;
}

function Window({ x, y, z, width }: { x: number; y: number; z: number; width: number }) {
  return (
    <group position={[x, y, z]}>
      <Box at={[0, 0, 0]} size={[width, 1.68, .08]} color="#b49d87" />
      <mesh position={[0, 0, .051]}>
        <planeGeometry args={[width - .14, 1.52]} />
        <meshBasicMaterial color="#e1e8e3" />
      </mesh>
      <Box at={[0, -.46, .057]} size={[width - .16, .1, .006]} color="#f4eece" bevel={0} cast={false} />
      <Box at={[0, -.86, .145]} size={[width + .18, .10, .37]} color={cream} />
      {[-1, 0, 1].map((bar) => (
        <Box key={bar} at={[bar * (width / 2 - .066), 0, .084]} size={[.087, 1.62, .12]} color={cream} />
      ))}
    </group>
  );
}

function Lounge() {
  return (
    <group position={[0, 0, .16]}>
      <Rug at={[0, .022, 0]} width={3.06} depth={3.30} color="#e5d3d8" />
      <Suspense fallback={null}>
        <Decor url={chairUrl} at={[-.78, .02, .92]} height={.92} turn={2.66} />
        <Decor url={chairUrl} at={[.78, .02, .92]} height={.92} turn={-2.66} />
      </Suspense>
      <Cylinder at={[0, .22, -.27]} top={.17} bottom={.25} height={.4} color="#987a69" />
      <Oval at={[0, .46, -.27]} scale={[.65, .073, .47]} color={oak} />
      <Cylinder at={[.17, .53, -.27]} top={.09} bottom={.115} height={.13} color={cream} />
    </group>
  );
}

function WallPrint({ x, z, color, leaf }: { x: number; z: number; color: string; leaf: string }) {
  return (
    <group position={[x, 1.04, z]} rotation={[0, Math.PI / 2, 0]}>
      <Box at={[0, 0, 0]} size={[.77, .88, .065]} color="#ae8f7c" bevel={.026} />
      <Box at={[0, 0, .037]} size={[.69, .80, .022]} color="#f6eadb" bevel={.011} />
      <Oval at={[-.06, .064, .055]} scale={[.205, .229, .013]} color={color} />
      <Oval at={[.102, -.075, .067]} scale={[.086, .199, .013]} angle={[0, 0, -.59]} color={leaf} />
      <Oval at={[-.13, -.128, .069]} scale={[.065, .137, .013]} angle={[0, 0, .55]} color="#ddc5ae" />
    </group>
  );
}

export function StudioBuild({ overview }: { overview: boolean }) {
  const width = overview ? 13.7 : 7.65;
  const depth = overview ? 10.55 : 6.2;
  const half = depth / 2;
  return <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.60, 0]} receiveShadow>
      <planeGeometry args={[45, 45]} />
      <shadowMaterial opacity={.19} />
    </mesh>
    <Box at={[0, -.33, 0]} size={[width + .27, .49, depth + .30]} color="#75535d" bevel={.12} />
    <Box at={[0, -.102, 0]} size={[width + .17, .205, depth + .12]} color="#d2ae94" bevel={.045} />
    <OakFloor width={width} depth={depth} />
    <Box at={[0, 1.23, -half]} size={[width + .04, 2.45, .22]} color="#edddcf" bevel={.058} />
    <Box at={[-width / 2, .87, -.82]} size={[.19, 1.73, depth - 1.8]} color="#ccb1a6" bevel={.056} />
    <Box at={[0, .105, -half + .145]} size={[width, .21, .08]} color="#bfa994" />
    <Box at={[-width / 2 + .10, .105, -.82]} size={[.075, .21, depth - 1.8]} color="#b99b8d" />
    <WallPrint x={-width / 2 + .113} z={overview ? -2.9 : -1.77} color="#d6b3b9" leaf="#899d80" />
    <WallPrint x={-width / 2 + .113} z={overview ? -1.72 : -.74} color="#c5bbd7" leaf="#b88777" />
    {(overview ? [-4.28, 0, 4.28] : [0]).map((x) => (
      <Window key={x} x={x} y={1.46} z={-half + .15} width={overview ? 3.38 : 4.25} />
    ))}
    <Plant x={-width / 2 + .56} z={-half + .82} size={1.2} />
    {overview && <>
      <Plant x={6.05} z={-4.38} size={1.18} />
      <Plant x={-5.95} z={4.29} size={.9} />
      <Lounge />
    </>}
  </>;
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

export function Desk({ employee, overview, select }: { employee: Employee; overview: boolean; select: () => void }) {
  const [x, z] = overview ? employee.desk : [-.8, -.3];
  return (
    <group position={[x, 0, z]} onClick={(event) => {
      if (event.delta > 5) return;
      event.stopPropagation();
      select();
    }}>
      <Rug at={[0, .022, .42]} width={3.36} depth={3.10} color={employee.color} />
      <Box at={[0, .841, 0]} size={[2.79, .168, 1.42]} color={oak} bevel={.06} />
      {[-1.12, 1.12].flatMap((px) => [-.54, .54].map((pz) => (
        <Box key={`${px},${pz}`} at={[px, .397, pz]} size={[.12, .8, .12]} angle={[0, 0, Math.sign(px) * -.04]} color="#a17d61" />
      )))}
      {employee.id !== 'production' && <>
        <Box at={[-.61, 1.27, -.32]} size={[.93, .56, .095]} color={ink} bevel={.047} />
        <mesh position={[-.61, 1.27, -.269]}>
          <planeGeometry args={[.83, .46]} />
          <meshBasicMaterial color="#ece3ec" />
        </mesh>
        <Box at={[-.70, 1.327, -.266]} size={[.53, .046, .009]} color={employee.color} bevel={0} />
        <Box at={[-.785, 1.218, -.263]} size={[.20, .103, .009]} color="#c7b7c6" bevel={0} />
        <Box at={[-.61, 1.00, -.31]} size={[.105, .16, .13]} color={ink} />
        <Box at={[deskSeat.x, .944, .46]} size={[.53, .037, .16]} color="#ded4ce" />
      </>}
      {employee.id === 'materials' && <Scanner />}
      {employee.id === 'research' && <ReviewBoard />}
      {employee.id === 'compliance' && <Proofs />}
      {employee.id === 'production' && <>
        <PhotoStage />
        <Box at={[deskSeat.x, .948, .43]} size={[.62, .039, .35]} color="#5e454c" />
        <Box at={[deskSeat.x, .974, .42]} size={[.48, .01, .25]} color="#ead9d1" />
      </>}
      <Cylinder at={[deskSeat.x, .19, deskSeat.z]} top={.075} bottom={.14} height={.38} color="#725e69" />
      <Oval at={[deskSeat.x, .41, deskSeat.z]} scale={[.33, .064, .31]} color="#8c706f" />
      <Box at={[deskSeat.x, .65, deskSeat.z + .27]} size={[.58, .40, .105]} color="#ab8c89" bevel={.07} />
    </group>
  );
}
