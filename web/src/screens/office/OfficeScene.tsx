import { Suspense, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ACESFilmicToneMapping, Group, PerspectiveCamera, PMREMGenerator, Spherical, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Desk } from './OfficeFurnishings';
import { OfficeCharacter } from './OfficeCharacter';
import { OfficeArchitecture } from './OfficeArchitecture';
import { OfficeHandoffDocument, type HandoffProgress, type OfficeHands } from './OfficeHandoffMotion';
import { employees, type EmployeeId, type EmployeeStatus, type OfficeHandoff } from './office-model';

type SceneProps = {
  room: EmployeeId | 'overview';
  statuses: Record<EmployeeId, EmployeeStatus>;
  select: (id: EmployeeId) => void;
  labelFor: (id: EmployeeId) => HTMLButtonElement | undefined;
  reset: number;
  reducedMotion: boolean;
  handoff?: OfficeHandoff;
  fallback: ReactNode;
};

function OfficeEnvironment() {
  const { gl, scene, invalidate } = useThree();
  useEffect(() => {
    const studio = new RoomEnvironment();
    const pmrem = new PMREMGenerator(gl);
    const map = pmrem.fromScene(studio, .055);
    scene.environment = map.texture;
    scene.environmentIntensity = .47;
    studio.dispose();
    pmrem.dispose();
    invalidate();
    return () => {
      scene.environment = null;
      map.dispose();
    };
  }, [gl, scene, invalidate]);
  return null;
}

function CameraControls({ reset, room, reducedMotion }: Pick<SceneProps, 'reset' | 'room' | 'reducedMotion'>) {
  const { camera, gl, size, invalidate } = useThree();
  const controls = useRef<OrbitControls>(null);
  const goal = useRef<{ position: Vector3; target: Vector3 } | null>(null);
  const smoothVisit = useRef(false);
  const currentOffset = useRef(new Spherical());
  const goalOffset = useRef(new Spherical());
  const offsetVector = useRef(new Vector3());
  useLayoutEffect(() => {
    const orbit = new OrbitControls(camera, gl.domElement);
    orbit.minPolarAngle = .52;
    orbit.maxPolarAngle = 1.23;
    orbit.maxTargetRadius = 4.5;
    orbit.enablePan = true;
    orbit.panSpeed = .58;
    orbit.zoomSpeed = .76;
    const changed = () => { camera.updateMatrixWorld(); invalidate(); };
    const grabbed = () => { goal.current = null; };
    orbit.addEventListener('change', changed);
    orbit.addEventListener('start', grabbed);
    controls.current = orbit;
    return () => {
      orbit.removeEventListener('change', changed);
      orbit.removeEventListener('start', grabbed);
      orbit.dispose();
      controls.current = null;
      smoothVisit.current = false;
    };
  }, [camera, gl, invalidate]);
  useLayoutEffect(() => {
    const orbit = controls.current;
    if (!orbit || !(camera instanceof PerspectiveCamera)) return;
    const station = employees.find((employee) => employee.id === room);
    const narrow = size.width < 660;
    const target = station ? new Vector3(station.desk[0], 1.15, station.desk[1]) : new Vector3(0, narrow ? .2 : -.56, .85);
    const offset = station
      ? new Vector3(station.desk[0] < 0 ? 3.7 : -3.7, 3.95, -5.45).applyAxisAngle(new Vector3(0, 1, 0), station.turn)
      : new Vector3(8.9, 11.6, narrow ? 16.9 : 18.0);
    if (narrow) offset.multiplyScalar(station ? 1.12 : Math.min(2.26, Math.max(1.11, 1.04 / camera.aspect)));
    else if (!station && camera.aspect < 1.52) offset.multiplyScalar(1.07);
    const position = target.clone().add(offset);
    camera.fov = narrow && !station ? 46 : station ? 40 : 42;
    camera.updateProjectionMatrix();
    orbit.minDistance = 5.8;
    orbit.maxDistance = narrow ? 62 : 38;
    if (!smoothVisit.current || reducedMotion) {
      goal.current = null;
      orbit.target.copy(target);
      orbit.cursor.copy(target);
      camera.position.copy(position);
      orbit.update();
      camera.updateMatrixWorld();
    } else {
      goal.current = { position, target };
    }
    smoothVisit.current = true;
    invalidate();
  }, [camera, invalidate, reducedMotion, reset, room, size.height, size.width]);
  useFrame((_, dt) => {
    const orbit = controls.current;
    const next = goal.current;
    if (!next || !orbit) return;
    const blend = 1 - Math.exp(-Math.min(dt, .06) * 9);
    if (camera.position.distanceToSquared(next.position) < .001 && orbit.target.distanceToSquared(next.target) < .001) {
      camera.position.copy(next.position);
      orbit.target.copy(next.target);
      goal.current = null;
    } else {
      const current = currentOffset.current.setFromVector3(offsetVector.current.copy(camera.position).sub(orbit.target));
      const end = goalOffset.current.setFromVector3(offsetVector.current.copy(next.position).sub(next.target));
      const angle = end.theta - current.theta;
      current.theta += Math.atan2(Math.sin(angle), Math.cos(angle)) * blend;
      current.phi += (end.phi - current.phi) * blend;
      current.radius += (end.radius - current.radius) * blend;
      orbit.target.lerp(next.target, blend);
      camera.position.copy(orbit.target).add(offsetVector.current.setFromSpherical(current));
    }
    orbit.cursor.copy(orbit.target);
    orbit.update();
    if (goal.current) invalidate();
  }, -2);
  return null;
}

function Station({ employee, status, select, labelFor, reducedMotion, handoff, hands, progress }: {
  employee: (typeof employees)[number]; status: EmployeeStatus;
  hands: OfficeHands; progress: HandoffProgress;
} & Pick<SceneProps, 'select' | 'labelFor' | 'reducedMotion' | 'handoff'>) {
  const labelAnchor = useRef<Group>(null);
  const hovered = useRef(false);
  const screen = useRef(new Vector3());
  const gl = useThree((state) => state.gl);
  const active = status === 'running' || status === 'review';
  useFrame(({ camera, size }) => {
    const anchor = labelAnchor.current;
    const label = labelFor(employee.id);
    if (!anchor || !label) return;
    const point = anchor.getWorldPosition(screen.current).project(camera);
    const visible = Math.abs(point.x) < .94 && Math.abs(point.y) < .91 && point.z > -1 && point.z < 1;
    label.style.visibility = visible ? 'visible' : 'hidden';
    if (!visible) return;
    const x = Math.round((point.x + 1) * size.width / 2);
    const y = Math.round((1 - point.y) * size.height / 2);
    label.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-100%)`;
  });
  useEffect(() => () => {
    if (hovered.current) gl.domElement.style.cursor = '';
    const label = labelFor(employee.id);
    if (label) label.style.visibility = 'hidden';
  }, [employee.id, gl, labelFor]);
  return <group position={[employee.desk[0], 0, employee.desk[1]]} rotation={[0, employee.turn, 0]}
    onPointerOver={(e) => { e.stopPropagation(); hovered.current = true; gl.domElement.style.cursor = 'pointer'; }}
    onPointerOut={() => { hovered.current = false; gl.domElement.style.cursor = ''; }}>
    <Desk employee={employee} active={active} select={() => select(employee.id)} />
    <Suspense fallback={null}>
      <OfficeCharacter employee={employee} status={status} select={() => select(employee.id)} reducedMotion={reducedMotion}
        labelAnchor={labelAnchor} transfer={handoff} progress={progress} hands={hands} />
    </Suspense>
    <pointLight position={[.34, 1.51, -.28]} intensity={active ? 4.3 : 2.4} color={employee.color} distance={3.1} decay={2} />
  </group>;
}

export default function OfficeScene({ room, statuses, select, labelFor, reset, reducedMotion, fallback, handoff }: SceneProps) {
  const hands = useRef<OfficeHands['current']>({});
  const progress = useRef(0);
  const transfer = reducedMotion ? undefined : handoff;
  return (
    <Canvas shadows="percentage" frameloop="demand" dpr={[1, 1.4]} camera={{ fov: 42, near: .12, far: 225 }}
      gl={{ toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.04 }} fallback={fallback}>
      <color attach="background" args={['#555d85']} />
      <fog attach="fog" args={['#8b92a9', 35, 103]} />
      <hemisphereLight args={['#c7d5ff', '#8b6876', .91]} />
      <directionalLight castShadow position={[-12, 12.5, -5]} color="#ffd1a3" intensity={2.21}
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-19} shadow-camera-right={19}
        shadow-camera-top={17} shadow-camera-bottom={-17} shadow-normalBias={.025} shadow-bias={-.00018} shadow-radius={3.5} />
      <directionalLight position={[8, 6, 6]} color="#91b0ff" intensity={.56} />
      <pointLight position={[-4.2, 2.33, -3.3]} color="#ffbb8c" intensity={46} distance={8} decay={2} />
      <pointLight position={[6.25, 3.44, -5.65]} color="#ffc88d" intensity={48} distance={9.7} decay={2} />
      <pointLight position={[2.9, 2, 5.3]} color="#c3abff" intensity={13} distance={7} decay={2} />
      <OfficeEnvironment />
      <CameraControls reset={reset} room={room} reducedMotion={reducedMotion} />
      <Suspense fallback={null}><OfficeArchitecture /></Suspense>
      {employees.map((employee) => <Station key={employee.id} employee={employee} status={statuses[employee.id]} select={select}
        labelFor={labelFor} reducedMotion={reducedMotion} progress={progress} hands={hands}
        handoff={transfer && (transfer.from === employee.id || transfer.to === employee.id) ? transfer : undefined} />)}
      {transfer && <OfficeHandoffDocument key={transfer.id} transfer={transfer} progress={progress} hands={hands} />}
    </Canvas>
  );
}
