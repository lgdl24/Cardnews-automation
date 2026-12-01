import { useLayoutEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Group, OrthographicCamera } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { employees, type Employee, type EmployeeId, type EmployeeStatus } from './office-model';

type Vec = [number, number, number];
type SceneProps = {
  room: EmployeeId | 'overview';
  statuses: Record<EmployeeId, EmployeeStatus>;
  select: (id: EmployeeId) => void;
  reset: number;
  reducedMotion: boolean;
  fallback: React.ReactNode;
};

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
    const fit = Math.min(size.width / (overview ? 18 : 10), size.height / (overview ? 14.4 : 8));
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

function Box({ at, size, color }: { at: Vec; size: Vec; color: string }) {
  return (
    <mesh position={at}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={.72} />
    </mesh>
  );
}

function Plant({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, .24, 0]}>
        <cylinderGeometry args={[.29, .21, .48, 10]} />
        <meshStandardMaterial color="#e8a577" />
      </mesh>
      {[-.22, 0, .22].map((offset, i) => (
        <mesh key={offset} position={[offset, .58 + (i % 2) * .32, offset * -.4]} rotation={[0, 0, offset * -2]}>
          <sphereGeometry args={[.26, 10, 8]} />
          <meshStandardMaterial color={i % 2 ? '#437861' : '#579673'} />
        </mesh>
      ))}
    </group>
  );
}

function Floor() {
  return (
    <>
      <Box at={[0, -.49, 0]} size={[13.8, .58, 10.8]} color="#252b40" />
      <Box at={[0, -.13, 0]} size={[13.55, .26, 10.55]} color="#b5a7a1" />
      {Array.from({ length: 13 }, (_, i) => (
        <Box key={i} at={[i - 6, .001, 0]} size={[.012, .006, 10.48]} color="#9e9092" />
      ))}
      {Array.from({ length: 10 }, (_, i) => (
        <Box key={i} at={[0, .002, i - 4.5]} size={[13.46, .007, .012]} color="#9e9092" />
      ))}
      <Box at={[0, 1.13, -5.29]} size={[13.6, 2.26, .19]} color="#858ba0" />
      <Box at={[-6.71, .78, -1.2]} size={[.19, 1.56, 8.13]} color="#7e839a" />
      <Box at={[0, .14, -5.15]} size={[13.55, .28, .12]} color="#575c74" />
      <Box at={[-6.58, .14, -1.2]} size={[.10, .28, 8.1]} color="#575c74" />
      {[-4.1, 0, 4.1].map((x) => (
        <group key={x} position={[x, 1.33, -5.16]}>
          <Box at={[0, 0, 0]} size={[2.9, 1.42, .07]} color="#454f6d" />
          <Box at={[0, 0, .05]} size={[2.68, 1.2, .045]} color="#99c4d6" />
          <Box at={[0, 0, .09]} size={[.055, 1.24, .045]} color="#647791" />
        </group>
      ))}
      <Box at={[0, .025, .3]} size={[2.6, .035, 3.25]} color="#656d89" />
      <Box at={[0, .29, .21]} size={[1.05, .12, .65]} color="#b78d75" />
      <Box at={[0, .15, .21]} size={[.36, .3, .36]} color="#554a54" />
      <Box at={[0, .26, 1.5]} size={[1.63, .46, .57]} color="#707c9e" />
      <Box at={[0, .55, 1.72]} size={[1.63, .55, .14]} color="#707c9e" />
      <Plant x={-5.99} z={-4.52} /><Plant x={5.95} z={-4.52} /><Plant x={-5.92} z={4.58} />
    </>
  );
}

function Workroom({ employee }: { employee: Employee }) {
  return <>
    <Box at={[0, -.33, 0]} size={[7.8, .66, 6.4]} color="#4e4c65" />
    <Box at={[0, -.06, 0]} size={[7.62, .13, 6.22]} color="#aaa5b7" />
    <Box at={[0, .95, -3.09]} size={[7.62, 1.9, .16]} color={employee.color} />
    <Box at={[-3.74, .7, -.45]} size={[.16, 1.4, 5.17]} color="#77778d" />
    <Box at={[-.25, 1.2, -2.98]} size={[4.6, 1.23, .07]} color="#596581" />
    <Box at={[-.25, 1.2, -2.93]} size={[4.33, .98, .04]} color="#a5cbd9" />
    <Plant x={-3.14} z={-2.52} />
    <group position={[2.12, 0, -.8]}>
      <Box at={[0, .73, 0]} size={[1.5, .17, 1.2]} color="#be9f92" />
      <Box at={[0, .32, 0]} size={[1.3, .65, .91]} color="#747389" />
      {employee.id === 'materials' && [.04, .11, .18].map((height) => (
        <Box key={height} at={[.06, .81 + height, .01]} size={[.67, .04, .76]} color={height === .18 ? employee.color : '#eee5dc'} />
      ))}
      {employee.id === 'research' && [-.34, .34].map((offset) => (
        <Box key={offset} at={[offset, 1.27, -.3]} size={[.58, .88, .12]} color={offset < 0 ? '#44546e' : employee.color} />
      ))}
      {employee.id === 'compliance' && [-.35, 0, .35].map((offset) => (
        <Box key={offset} at={[offset, 1.05, 0]} size={[.25, .47, .64]} color={offset === 0 ? employee.color : '#627796'} />
      ))}
      {employee.id === 'production' && <>
        <Box at={[.05, 1.08, 0]} size={[.43, .54, .4]} color={employee.color} />
        <Box at={[.05, 1.37, 0]} size={[.32, .14, .31]} color="#f1e9e5" />
        <Box at={[-.48, .85, .14]} size={[.43, .07, .45]} color="#bcb0f1" />
      </>}
    </group>
  </>;
}

function Desk({ employee, overview, select }: { employee: Employee; overview: boolean; select: () => void }) {
  const [x, z] = overview ? employee.desk : [-.8, -.3];
  return (
    <group position={[x, 0, z]} onClick={(event) => {
      if (event.delta > 5) return;
      event.stopPropagation();
      select();
    }}>
      <Box at={[0, .021, .42]} size={[3.03, .033, 2.85]} color={overview ? '#8c8899' : employee.color} />
      <Box at={[0, .83, 0]} size={[2.64, .16, 1.32]} color="#d6b097" />
      <Box at={[-1.11, .41, 0]} size={[.1, .82, 1.18]} color="#394057" />
      <Box at={[1.11, .41, 0]} size={[.1, .82, 1.18]} color="#394057" />
      <Box at={[0, 1.29, -.29]} size={[1.08, .65, .125]} color="#303751" />
      <mesh position={[0, 1.29, -.218]}>
        <planeGeometry args={[.92, .5]} />
        <meshBasicMaterial color={employee.color} />
      </mesh>
      <Box at={[0, 1.29, -.21]} size={[.7, .033, .013]} color="#343d58" />
      <Box at={[0, .99, -.28]} size={[.14, .15, .13]} color="#303751" />
      <Box at={[0, .951, .34]} size={[.62, .047, .22]} color="#596177" />
      <Box at={[.89, .99, -.19]} size={[.22, .14, .23]} color={employee.color} />
      <Box at={[0, .36, 1.08]} size={[.61, .14, .53]} color="#4b516c" />
      <Box at={[0, .62, 1.34]} size={[.63, .56, .11]} color="#626985" />
      <Box at={[0, .17, 1.08]} size={[.13, .28, .13]} color="#394057" />
    </group>
  );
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
    <group ref={body} position={[x + .98, 0, z + 1.6]} onClick={(event) => {
      if (event.delta > 5) return;
      event.stopPropagation();
      select();
    }}>
      <Box at={[0, .85, 0]} size={[.47, .48, .29]} color={employee.color} />
      <mesh position={[0, 1.25, 0]}>
        <sphereGeometry args={[.215, 16, 12]} />
        <meshStandardMaterial color="#ecc4ab" />
      </mesh>
      <Box at={[0, 1.385, -.034]} size={[.34, .143, .275]} color="#424261" />
      <Box at={[0, 1.25, .19]} size={[.23, .065, .036]} color="#424261" />
      <group ref={leftArm} position={[-.28, 1.02, 0]}>
        <Box at={[0, -.17, 0]} size={[.15, .35, .14]} color={employee.color} />
        <Box at={[0, -.36, 0]} size={[.134, .11, .12]} color="#ecc4ab" />
      </group>
      <group ref={rightArm} position={[.28, 1.02, 0]}>
        <Box at={[0, -.17, 0]} size={[.15, .35, .14]} color={employee.color} />
        <Box at={[0, -.36, 0]} size={[.134, .11, .12]} color="#ecc4ab" />
      </group>
      <group ref={leftLeg} position={[-.12, .62, 0]}>
        <Box at={[0, -.26, 0]} size={[.18, .52, .23]} color="#424261" />
        <Box at={[0, -.56, .055]} size={[.21, .12, .31]} color="#30334d" />
      </group>
      <group ref={rightLeg} position={[.12, .62, 0]}>
        <Box at={[0, -.26, 0]} size={[.18, .52, .23]} color="#424261" />
        <Box at={[0, -.56, .055]} size={[.21, .12, .31]} color="#30334d" />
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
    <Canvas orthographic frameloop="demand" dpr={[1, 1.5]} camera={{ near: .1, far: 100 }}
      fallback={fallback}>
      <color attach="background" args={['#1b2033']} />
      <hemisphereLight args={['#f2ecff', '#676477', 2.45]} />
      <directionalLight position={[3, 10, 5]} color="#ffebd1" intensity={2.4} />
      <CameraControls reset={reset} overview={overview} />
      {active ? <Workroom employee={active} /> : <Floor />}
      {(active ? [active] : employees).map((employee) => (
        <group key={`${room}-${employee.id}`}>
          <Desk employee={employee} overview={overview} select={() => select(employee.id)} />
          <Character employee={employee} status={statuses[employee.id]} overview={overview} select={() => select(employee.id)} reducedMotion={reducedMotion} />
        </group>
      ))}
    </Canvas>
  );
}
