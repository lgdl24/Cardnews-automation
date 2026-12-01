import { Suspense, useLayoutEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ACESFilmicToneMapping, OrthographicCamera } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Desk, StudioBuild } from './OfficeFurnishings';
import { OfficeCharacter } from './OfficeCharacter';
import { employees, type EmployeeId, type EmployeeStatus } from './office-model';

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
    const narrow = size.width < 580;
    const framingWidth = overview ? (narrow ? 19.8 : 18) : (narrow ? 11.25 : 10);
    const fit = Math.min(size.width / framingWidth, size.height / (overview ? 14.4 : 8.48));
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

export default function OfficeScene({ room, statuses, select, reset, reducedMotion, fallback }: SceneProps) {
  const active = employees.find((employee) => employee.id === room);
  const overview = active === undefined;
  return (
    <Canvas orthographic shadows frameloop="demand" dpr={[1, 1.5]} camera={{ near: .1, far: 100 }}
      gl={{ toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.03 }} fallback={fallback}>
      <hemisphereLight args={['#fff6ee', '#bd9890', 1.55]} />
      <directionalLight castShadow position={[-3, 9, 5]} color="#ffefdf" intensity={2.3}
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-11} shadow-camera-right={11}
        shadow-camera-top={9} shadow-camera-bottom={-9} shadow-normalBias={.026} />
      <directionalLight position={[5, 3, -2]} color="#eaeaff" intensity={.42} />
      <CameraControls reset={reset} overview={overview} />
      <StudioBuild overview={overview} />
      {(active ? [active] : employees).map((employee) => (
        <group key={`${room}-${employee.id}`}>
          <Desk employee={employee} overview={overview} select={() => select(employee.id)} />
          <Suspense fallback={null}>
            <OfficeCharacter employee={employee} status={statuses[employee.id]} overview={overview} select={() => select(employee.id)} reducedMotion={reducedMotion} />
          </Suspense>
        </group>
      ))}
    </Canvas>
  );
}
