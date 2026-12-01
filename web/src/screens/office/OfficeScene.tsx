import { useLayoutEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Group, OrthographicCamera } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Box, Desk, Oval, StudioBuild } from './OfficeFurnishings';
import { employees, type Employee, type EmployeeId, type EmployeeStatus } from './office-model';

type SceneProps = {
  room: EmployeeId | 'overview';
  statuses: Record<EmployeeId, EmployeeStatus>;
  select: (id: EmployeeId) => void;
  reset: number;
  reducedMotion: boolean;
  fallback: React.ReactNode;
};

const looks = {
  materials: { skin: '#dea584', hair: '#4b3336', trousers: '#665769', style: 'bun' },
  research: { skin: '#ad765e', hair: '#332d2f', trousers: '#64655b', style: 'short' },
  compliance: { skin: '#ecc4a0', hair: '#714a39', trousers: '#665b69', style: 'bob' },
  production: { skin: '#d79476', hair: '#503039', trousers: '#795a62', style: 'fringe' },
} as const;

function CameraControls({ reset, overview }: { reset: number; overview: boolean }) {
  const { camera, gl, size, invalidate } = useThree();
  const controls = useRef<OrbitControls>(null);
  useLayoutEffect(() => {
    const orbit = new OrbitControls(camera, gl.domElement);
    orbit.maxPolarAngle = Math.PI * .44;
    orbit.minPolarAngle = Math.PI * .13;
    orbit.minAzimuthAngle = -Math.PI / 8;
    orbit.maxAzimuthAngle = Math.PI * .46;
    const onChange = () => invalidate();
    orbit.addEventListener('change', onChange);
    controls.current = orbit;
    return () => {
      orbit.removeEventListener('change', onChange);
      orbit.dispose();
      controls.current = null;
    };
  }, [camera, gl, invalidate]);
  useLayoutEffect(() => {
    const orbit = controls.current;
    if (!orbit || !(camera instanceof OrthographicCamera)) return;
    const narrow = size.width < 580;
    const framingWidth = overview ? (narrow ? 19.8 : 18) : (narrow ? 11.25 : 10);
    const fit = Math.min(size.width / framingWidth, size.height / (overview ? 14.4 : 8));
    camera.position.set(13, 12, 16);
    camera.zoom = fit;
    camera.updateProjectionMatrix();
    orbit.target.set(0, .6, 0);
    orbit.minZoom = fit * .75;
    orbit.maxZoom = fit * 2.4;
    orbit.update();
    invalidate();
  }, [camera, invalidate, overview, reset, size.height, size.width]);
  return null;
}

function Character({ employee, status, overview, reducedMotion, select }: {
  employee: Employee; status: EmployeeStatus; overview: boolean; reducedMotion: boolean; select: () => void;
}) {
  const body = useRef<Group>(null);
  const leftArm = useRef<Group>(null);
  const rightArm = useRef<Group>(null);
  const leftLeg = useRef<Group>(null);
  const rightLeg = useRef<Group>(null);
  const { invalidate } = useThree();
  const look = looks[employee.id];
  const [x, z] = overview ? employee.desk : [-.8, -.3];
  const working = status === 'running' || status === 'review';
  const targetX = x + (working ? 0 : .98);
  const targetZ = z + (working ? 1.04 : 1.6);
  const targetY = working ? -.12 : 0;

  useLayoutEffect(() => { invalidate(); }, [invalidate, status, reducedMotion]);
  useFrame(({ clock }, delta) => {
    const avatar = body.current;
    if (!avatar) return;
    const dx = targetX - avatar.position.x;
    const dz = targetZ - avatar.position.z;
    const distance = Math.hypot(dx, dz);
    const walk = !reducedMotion && distance > .025;
    const typing = !reducedMotion && status === 'running' && !walk;
    const phase = clock.elapsedTime * 11;
    if (walk) {
      const move = Math.min(1, Math.min(delta, .05) * 1.95 / distance);
      avatar.position.x += dx * move;
      avatar.position.z += dz * move;
      avatar.position.y = Math.abs(Math.sin(phase)) * .06;
      avatar.rotation.y = Math.atan2(dx, dz);
    } else {
      avatar.position.set(targetX, targetY, targetZ);
      avatar.rotation.y = working ? Math.PI : .45;
    }
    if (leftArm.current && rightArm.current && leftLeg.current && rightLeg.current) {
      const stride = walk ? Math.sin(phase) * .5 : 0;
      const hands = typing ? Math.sin(phase * 1.23) * .13 : 0;
      leftArm.current.rotation.x = walk ? stride : working ? -.95 + hands : 0;
      rightArm.current.rotation.x = walk ? -stride : working ? -.95 - hands : 0;
      leftLeg.current.rotation.x = walk ? -stride : working ? -.5 : 0;
      rightLeg.current.rotation.x = walk ? stride : working ? -.5 : 0;
    }
    if (walk || typing) invalidate();
  });
  return (
    <group ref={body} position={[x + .98, 0, z + 1.6]} scale={1.12} onClick={(event) => {
      if (event.delta > 5) return;
      event.stopPropagation();
      select();
    }}>
      <Box at={[0, .85, 0]} size={[.46, .48, .31]} color={employee.color} bevel={.106} />
      <Box at={[0, .91, .147]} size={[.105, .34, .035]} color="#f1e6df" bevel={.024} />
      <Oval at={[0, 1.079, 0]} scale={[.087, .10, .087]} color={look.skin} />
      <Oval at={[0, 1.264, 0]} scale={[.209, .223, .187]} color={look.skin} />
      <Oval at={[0, 1.389, -.060]} scale={[.215, .143, .205]} color={look.hair} />
      {look.style === 'bun' && <Oval at={[0, 1.485, -.143]} scale={[.103, .099, .092]} color={look.hair} />}
      {look.style === 'short' && <Oval at={[0, 1.432, -.019]} scale={[.175, .111, .16]} color={look.hair} />}
      {look.style === 'fringe' && <Oval at={[.058, 1.376, .117]} scale={[.152, .080, .096]} angle={[0, 0, -.27]} color={look.hair} />}
      {look.style === 'bob' && <Oval at={[0, 1.233, -.132]} scale={[.207, .19, .10]} color={look.hair} />}
      {[-.076, .076].map((eye) => <Oval key={eye} at={[eye, 1.273, .176]} scale={[.021, .024, .015]} color="#3b2e32" />)}
      <Oval at={[0, 1.193, .177]} scale={[.033, .012, .013]} color="#9f6258" />
      <group ref={leftArm} position={[-.28, 1.02, 0]}>
        <Box at={[0, -.17, 0]} size={[.159, .35, .155]} color={employee.color} bevel={.078} />
        <Oval at={[0, -.357, 0]} scale={[.069, .078, .063]} color={look.skin} />
      </group>
      <group ref={rightArm} position={[.28, 1.02, 0]}>
        <Box at={[0, -.17, 0]} size={[.159, .35, .155]} color={employee.color} bevel={.078} />
        <Oval at={[0, -.357, 0]} scale={[.069, .078, .063]} color={look.skin} />
      </group>
      <group ref={leftLeg} position={[-.12, .62, 0]}>
        <Box at={[0, -.26, 0]} size={[.177, .52, .218]} color={look.trousers} bevel={.067} />
        <Box at={[0, -.56, .048]} size={[.196, .12, .28]} color="#433a40" bevel={.057} />
      </group>
      <group ref={rightLeg} position={[.12, .62, 0]}>
        <Box at={[0, -.26, 0]} size={[.177, .52, .218]} color={look.trousers} bevel={.067} />
        <Box at={[0, -.56, .048]} size={[.196, .12, .28]} color="#433a40" bevel={.057} />
      </group>
      {(working || status === 'done' || status === 'failed') && (
        <mesh position={[0, 1.67, 0]}>
          <sphereGeometry args={[.08, 10, 8]} />
          <meshBasicMaterial color={status === 'failed' ? '#ff858e' : status === 'review' ? '#efc273' : '#9bffd5'} />
        </mesh>
      )}
    </group>
  );
}

export default function OfficeScene({ room, statuses, select, reset, reducedMotion, fallback }: SceneProps) {
  const active = employees.find((employee) => employee.id === room);
  const overview = active === undefined;
  return (
    <Canvas orthographic shadows frameloop="demand" dpr={[1, 1.5]} camera={{ near: .1, far: 100 }}
      fallback={fallback}>
      <hemisphereLight args={['#f9f1ff', '#a88f86', 1.65]} />
      <directionalLight castShadow position={[4, 12, 1.5]} color="#ffe6bf" intensity={2.1}
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-11} shadow-camera-right={11}
        shadow-camera-top={9} shadow-camera-bottom={-9} shadow-normalBias={.035} />
      <CameraControls reset={reset} overview={overview} />
      <StudioBuild overview={overview} />
      {(active ? [active] : employees).map((employee) => (
        <group key={`${room}-${employee.id}`}>
          <Desk employee={employee} overview={overview} select={() => select(employee.id)} />
          <Character employee={employee} status={statuses[employee.id]} overview={overview} select={() => select(employee.id)} reducedMotion={reducedMotion} />
        </group>
      ))}
    </Canvas>
  );
}
