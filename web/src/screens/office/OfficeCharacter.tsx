import { useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  BufferGeometry, Float32BufferAttribute, Group, LatheGeometry, QuadraticBezierCurve3, TubeGeometry, Vector2, Vector3,
} from 'three';
import { Oval } from './OfficeFurnishings';
import type { Employee, EmployeeStatus } from './office-model';

const looks = {
  materials: { skin: '#f0bb95', blush: '#dc8e81', hair: '#63463f', trousers: '#72647f', style: 'bun' },
  research: { skin: '#be8a72', blush: '#b46e64', hair: '#4a3b3a', trousers: '#5b6558', style: 'short' },
  compliance: { skin: '#f2c9a8', blush: '#dfa08d', hair: '#93614e', trousers: '#68758b', style: 'bob' },
  production: { skin: '#e4a483', blush: '#c67972', hair: '#623c49', trousers: '#79576a', style: 'ponytail' },
} as const;

const sweater = new LatheGeometry([
  [0, .45], [.12, .45], [.22, .47], [.253, .52], [.268, .62], [.267, .74],
  [.247, .85], [.212, .93], [.151, .985], [.089, 1], [0, 1],
].map(([radius, height]) => new Vector2(radius, height)), 32);
const smile = new TubeGeometry(new QuadraticBezierCurve3(
  new Vector3(-.034, 0, 0), new Vector3(0, -.035, .012), new Vector3(.034, 0, 0),
), 12, .007, 6, false);

// The hair cap follows the head with an uneven rim across the bangs, ears and nape.
function sculptHair(style: (typeof looks)[keyof typeof looks]['style']) {
  const width = 48;
  const height = 18;
  const positions: number[] = [];
  const faces: number[] = [];
  for (let row = 0; row <= height; row++) {
    for (let col = 0; col <= width; col++) {
      const azimuth = col / width * Math.PI * 2;
      const nape = (1 - Math.cos(azimuth)) / 2;
      const side = Math.abs(Math.sin(azimuth));
      const fringe = Math.cos(azimuth * 2 + .85) * .14 * (1 - nape);
      const cut = style === 'bob' ? .87 + nape * 1.16 + side * .54
        : style === 'short' ? .92 + nape * .55 + side * .20 : .88 + nape * .87 + side * .32;
      const tilt = (cut + fringe) * row / height;
      const wave = 1 + Math.sin(azimuth * 6 + .7) * Math.sin(tilt) * .022;
      positions.push(.324 * Math.sin(tilt) * Math.sin(azimuth) * wave,
        .334 * Math.cos(tilt) + .018, .294 * Math.sin(tilt) * Math.cos(azimuth) * wave - .021);
      if (row < height && col < width) {
        const start = row * (width + 1) + col;
        const below = start + width + 1;
        faces.push(start, below, start + 1, start + 1, below, below + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

const hair = {
  bun: sculptHair('bun'), short: sculptHair('short'), bob: sculptHair('bob'), ponytail: sculptHair('ponytail'),
};

export function OfficeCharacter({ employee, status, overview, reducedMotion, select }: {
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
      avatar.position.y = Math.abs(Math.sin(phase)) * .055;
      avatar.rotation.y = Math.atan2(dx, dz);
    } else {
      avatar.position.set(targetX, targetY, targetZ);
      avatar.rotation.y = working ? Math.PI : .53;
    }
    const stride = walk ? Math.sin(phase) * .46 : 0;
    const hands = typing ? Math.sin(phase * 1.23) * .12 : 0;
    if (leftArm.current && rightArm.current && leftLeg.current && rightLeg.current) {
      leftArm.current.rotation.x = walk ? stride : working ? -1.05 + hands : -.11;
      rightArm.current.rotation.x = walk ? -stride : working ? -1.05 - hands : -.08;
      leftLeg.current.rotation.x = walk ? -stride : working ? -.58 : 0;
      rightLeg.current.rotation.x = walk ? stride : working ? -.58 : 0;
    }
    if (walk || typing) invalidate();
  });

  return (
    <group ref={body} position={[x + .98, 0, z + 1.6]} scale={1.15} onClick={(event) => {
      if (event.delta > 5) return;
      event.stopPropagation();
      select();
    }}>
      <mesh geometry={sweater} scale={[1, 1, .76]} castShadow>
        <meshStandardMaterial color={employee.color} roughness={.92} />
      </mesh>
      <Oval at={[0, .98, .054]} scale={[.131, .053, .104]} color="#f6ebdf" />
      <Oval at={[0, 1.035, 0]} scale={[.084, .09, .079]} color={look.skin} />
      {employee.id === 'production' && <Oval at={[0, .65, .171]} scale={[.182, .197, .043]} color="#edd1d7" />}
      {employee.id === 'materials' && <Oval at={[-.113, .82, .171]} scale={[.048, .032, .028]} color="#f3dbc5" />}
      {employee.id === 'compliance' && <Oval at={[.11, .785, .17]} scale={[.063, .048, .029]} color="#f0dec1" />}
      <group position={[0, 1.30, 0]}>
        <Oval at={[0, -.016, 0]} scale={[.305, .305, .264]} color={look.skin} />
        <mesh geometry={hair[look.style]} castShadow>
          <meshStandardMaterial color={look.hair} roughness={.75} />
        </mesh>
        {look.style === 'bun' && <>
          <Oval at={[.052, .255, -.209]} scale={[.163, .152, .139]} color={look.hair} />
          <Oval at={[.184, .123, .186]} scale={[.067, .022, .027]} angle={[.02, 0, -.33]} color="#d3b3df" />
        </>}
        {look.style === 'short' && <Oval at={[.036, .249, .091]} scale={[.239, .113, .17]} angle={[.02, 0, .14]} color={look.hair} />}
        {look.style === 'bob' && <Oval at={[-.215, .124, .135]} scale={[.074, .025, .036]} angle={[.01, .2, .28]} color="#e7bc99" />}
        {look.style === 'ponytail' && <Oval at={[.245, -.079, -.18]} scale={[.129, .238, .124]} angle={[.14, -.25, .32]} color={look.hair} />}
        {[-1, 1].map((side) => (
          <group key={side}>
            <Oval at={[side * .282, -.062, .018]} scale={[.059, .076, .048]} color={look.skin} />
            <Oval at={[side * .111, -.014, .243]} scale={[.037, .051, .026]} color="#38282e" />
            <Oval at={[side * .111 + .011, .003, .266]} scale={[.011, .012, .009]} color="#fff7ed" />
            <Oval at={[side * .166, -.106, .202]} scale={[.063, .027, .018]} angle={[0, side * .52, 0]} color={look.blush} />
          </group>
        ))}
        <Oval at={[0, -.068, .263]} scale={[.035, .031, .028]} color={look.skin} />
        <mesh position={[0, -.139, .236]} geometry={smile}><meshStandardMaterial color="#884f4c" /></mesh>
      </group>
      <group ref={leftArm} position={[-.223, .895, 0]} rotation={[0, 0, -.22]}>
        <Oval at={[-.012, -.125, 0]} scale={[.104, .185, .103]} color={employee.color} />
        <Oval at={[-.010, -.288, .006]} scale={[.084, .093, .074]} color={look.skin} />
      </group>
      <group ref={rightArm} position={[.223, .895, 0]} rotation={[0, 0, .22]}>
        <Oval at={[.012, -.125, 0]} scale={[.104, .185, .103]} color={employee.color} />
        <Oval at={[.010, -.288, .006]} scale={[.084, .093, .074]} color={look.skin} />
      </group>
      <group ref={leftLeg} position={[-.119, .514, 0]}>
        <Oval at={[0, -.169, -.003]} scale={[.114, .231, .119]} color={look.trousers} />
        <Oval at={[0, -.428, .038]} scale={[.125, .085, .166]} color="#f0e2d8" />
      </group>
      <group ref={rightLeg} position={[.119, .514, 0]}>
        <Oval at={[0, -.169, -.003]} scale={[.114, .231, .119]} color={look.trousers} />
        <Oval at={[0, -.428, .038]} scale={[.125, .085, .166]} color="#f0e2d8" />
      </group>
      {(working || status === 'done' || status === 'failed') && (
        <mesh position={[0, 1.87, 0]}>
          <sphereGeometry args={[.067, 16, 12]} />
          <meshBasicMaterial color={status === 'failed' ? '#b95672' : status === 'review' ? '#db9b53' : '#6b9f7d'} />
        </mesh>
      )}
    </group>
  );
}
