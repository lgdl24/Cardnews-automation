import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { BackSide, CanvasTexture, Color, DoubleSide, InstancedMesh, Object3D, Shape, SRGBColorSpace } from 'three';
import { Box, Cylinder } from './OfficeFurnishings';

const street = -4.32;
const frame = '#414755';
const skyVertex = 'varying vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const skyFragment = `
  varying vec3 dir;
  void main() {
    vec3 d = normalize(dir);
    vec3 base = mix(vec3(.62, .60, .70), vec3(.22, .32, .53), smoothstep(-.05, .64, d.y));
    float dusk = pow(max(dot(d, normalize(vec3(-.84, .01, -.54))), 0.0), 7.0);
    base += dusk * vec3(.26, .12, .065);
    base = mix(base, vec3(.25, .33, .46), smoothstep(.08, .7, -d.y));
    gl_FragColor = vec4(base, 1.0);
  }`;

const bank = [
  [-120, -31], [-67, -31], [-43, -27], [-23, -24], [-5, -25],
  [16, -31], [42, -42], [71, -48], [120, -49],
] as const;
const river = new Shape();
bank.forEach(([x, z], i) => i ? river.lineTo(x, -z) : river.moveTo(x, -z));
[...bank].reverse().forEach(([x, z]) => river.lineTo(x, -z + 17));
river.closePath();

const towers = [
  { x: -58, z: -53, w: 7, d: 5, h: 5.6, tone: '#9d94a5' },
  { x: -45, z: -52, w: 4.1, d: 3.2, h: 9.1, tone: '#8f9ab2' },
  { x: -35, z: -50, w: 6.7, d: 5.2, h: 6.3, tone: '#b2a1a4' },
  { x: -21, z: -49, w: 3.8, d: 4.8, h: 11.4, tone: '#a1a8bc' },
  { x: -15, z: -53, w: 5.1, d: 6.2, h: 8.8, tone: '#aaa3b4' },
  { x: -4, z: -54, w: 8.6, d: 4, h: 4.3, tone: '#9f95a9' },
  { x: 11, z: -55, w: 5.3, d: 5.8, h: 7.6, tone: '#a2acc0' },
  { x: 16.2, z: -58, w: 3.7, d: 3.5, h: 12.7, tone: '#8c98b4' },
  { x: 30, z: -63, w: 9.1, d: 5.2, h: 6.2, tone: '#ad9db2' },
  { x: -26, z: 5, w: 5.7, d: 8, h: 5.3, tone: '#b5a6a1' },
  { x: -26.8, z: 17, w: 6.3, d: 5, h: 3.9, tone: '#a9a1ac' },
  { x: 28, z: 23, w: 7.7, d: 5.5, h: 5.7, tone: '#a09da9' },
  { x: 35, z: 9, w: 5.2, d: 7, h: 8.6, tone: '#9b9bae' },
];

function Neighbourhood() {
  const windows = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#46516a';
      ctx.fillRect(0, 0, 128, 128);
      for (let col = 0; col < 5; col++) for (let row = 0; row < 8; row++) {
        ctx.fillStyle = ['#8d96a7', '#66718c', '#c2a592', '#63728c', '#57617c'][(row * (col + 4) + col) % 5]!;
        ctx.fillRect(col * 25 + 5, row * 16 + 4, col % 2 ? 12 : 15, 7);
      }
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, []);
  useEffect(() => () => windows.dispose(), [windows]);
  return <>{towers.map(({ x, z, w, d, h, tone }, i) => <group key={x} position={[x, street, z]}>
    <Box at={[0, h / 2, 0]} size={[w, h, d]} color={tone} cast={false} bevel={0} />
    {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((turn, side) => <group key={turn} rotation={[0, turn, 0]}>
      <mesh position={[0, h * .53, (side % 2 ? w : d) / 2 + .012]}>
        <planeGeometry args={[(side % 2 ? d : w) * .84, h * .77]} />
        <meshBasicMaterial color={tone} map={windows} />
      </mesh>
    </group>)}
    <Box at={[0, h + .115, 0]} size={[w + .14, .23, d + .14]} color={tone} cast={false} bevel={0} />
    {i % 3 === 1 && <Box at={[-w * .11, h + .57, 0]} size={[w * .59, .91, d * .62]} color={tone} cast={false} bevel={0} />}
  </group>)}</>;
}

const trees = [
  [-12.6, 1.0, .85], [-13.2, 6.5, 1.15], [11.8, 4.2, 1.0], [11.7, -4.2, .9],
  [-17.1, -7.6, 1.25], [-13.4, -11, 1.32], [-20.6, -13.6, 1.44], [-18.3, -17, 1.13],
  [-22.6, -17.2, 1.35], [-11.7, -20.3, 1.28], [-6.0, -21.5, 1.14], [-1.0, -22.3, .95],
  [5.3, -22.7, .85], [10.5, -23.1, 1.25], [20.6, -26.4, 1.42],
  [19.2, 14.3, 1.15], [20.3, 20.4, 1.33], [15.7, 24, 1.08],
  [-12.8, 19.3, 1.01], [-14.5, 21.7, 1.35], [-19.4, 23.5, 1.11],
  [-9.1, 20.3, 1.04], [-5.6, 23.9, 1.38], [-2.8, 27.4, 1.21], [2.2, 23.5, .94],
  [6.27, 20.5, 1.16], [9.35, 23.4, 1.21], [10.8, 27.3, 1.38],
] as const;

const canopies = [
  [0, 1.96, 0, .70, .99, .69], [-.38, 1.72, .13, .52, .61, .53], [.37, 1.74, -.19, .48, .66, .45],
] as const;
function Trees() {
  const trunks = useRef<InstancedMesh>(null);
  const crowns = useRef<InstancedMesh>(null);
  const invalidate = useThree(state => state.invalidate);
  useLayoutEffect(() => {
    if (!trunks.current || !crowns.current) return;
    const stem = trunks.current;
    const leaves = crowns.current;
    const part = new Object3D();
    const palette = ['#536f66', '#63785d', '#6b8475'].map(hex => new Color(hex));
    trees.forEach(([x, z, scale], i) => {
      part.position.set(x, street + .77 * scale, z);
      part.scale.setScalar(scale);
      part.updateMatrix();
      stem.setMatrixAt(i, part.matrix);
      canopies.forEach(([dx, dy, dz, sx, sy, sz], j) => {
        part.position.set(x + dx * scale, street + dy * scale, z + dz * scale);
        part.scale.set(sx * scale, sy * scale, sz * scale);
        part.updateMatrix();
        leaves.setMatrixAt(i * canopies.length + j, part.matrix);
        leaves.setColorAt(i * canopies.length + j, palette[(i + j) % palette.length]!);
      });
    });
    stem.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = true;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
    stem.computeBoundingSphere();
    leaves.computeBoundingSphere();
    invalidate();
  }, [invalidate]);
  return <>
    <instancedMesh ref={trunks} args={[undefined, undefined, trees.length]} castShadow>
      <cylinderGeometry args={[.058, .104, 1.54, 8]} /><meshStandardMaterial color="#7b675f" />
    </instancedMesh>
    <instancedMesh ref={crowns} args={[undefined, undefined, trees.length * canopies.length]} castShadow receiveShadow>
      <sphereGeometry args={[1, 13, 9]} /><meshStandardMaterial roughness={.9} />
    </instancedMesh>
  </>;
}

function StreetLight({ x, z }: { x: number; z: number }) {
  return <group position={[x, street, z]}>
    <Cylinder at={[0, 1.08, 0]} top={.035} bottom={.057} height={2.16} color={frame} />
    <Box at={[.17, 2.14, 0]} size={[.42, .069, .17]} color={frame} bevel={.025} cast={false} />
    <mesh position={[.235, 2.098, 0]}>
      <boxGeometry args={[.28, .025, .095]} /><meshBasicMaterial color="#ffe0a2" />
    </mesh>
  </group>;
}

function Lobby() {
  return <group>
    <Box at={[0, street + .12, 0]} size={[20.5, .24, 15.7]} color="#978982" bevel={.045} />
    <Box at={[-.10, -2.29, -1.55]} size={[5.8, 3.4, 3.85]} color="#806963" bevel={.04} />
    <Box at={[-2.42, -3.67, 4.24]} size={[4.7, 1, 1.07]} color="#b98b75" bevel={.09} />
    <Box at={[-2.42, -3.14, 4.24]} size={[4.77, .15, 1.17]} color="#e5ccac" bevel={.042} />
    {[-5.7, 5.7].map(x => <group key={x}>
      <Box at={[x, -3.60, 5.43]} size={[2.35, .82, .61]} color="#a68576" bevel={.075} />
      <Box at={[x, -3.74, 5.75]} size={[2.35, .40, .91]} color="#c3a38d" bevel={.075} />
      <mesh position={[x, -.55, 5.43]}>
        <boxGeometry args={[2.27, .035, .32]} /><meshBasicMaterial color="#ffdfad" toneMapped={false} />
      </mesh>
    </group>)}
    <Box at={[0, -1.42, 8.17]} size={[6.7, .21, 2.05]} color="#bea595" bevel={.036} />
    <pointLight position={[0, -1.03, 4.25]} intensity={51} color="#ffc794" decay={2} distance={9} />
    <pointLight position={[0, -1.13, -4.45]} intensity={42} color="#ffcd9a" decay={2} distance={8} />
    {([ [0, 7.77, 20.3, 0], [0, -7.77, 20.3, 0], [10.16, 0, 15.5, Math.PI / 2], [-10.16, 0, 15.5, Math.PI / 2] ] as const)
      .map(([x, z, width, turn]) => <group key={`${x}-${z}`} position={[x, -2.28, z]} rotation={[0, turn, 0]}>
        <mesh renderOrder={2}>
          <planeGeometry args={[width, 3.54]} />
          <meshStandardMaterial color="#b4cfdf" transparent opacity={.24} roughness={.21} metalness={.27} depthWrite={false} side={DoubleSide} />
        </mesh>
        {[-.5, -.35, -.19, -.07, .07, .19, .35, .5].map((part) =>
          <Box key={part} at={[width * part, 0, 0]} size={[.117, 3.62, .12]} color={frame} bevel={.014} cast={false} />)}
        {[-1.79, 1.78].map(y => <Box key={y} at={[0, y, 0]} size={[width, .11, .13]} color={frame} bevel={.019} cast={false} />)}
      </group>)}
    {[-8.98, 8.98].flatMap(x => [-6.75, 6.75].map(z => <Box key={`${x}-${z}`} at={[x, -2.23, z]} size={[.53, 3.7, .53]} color="#91827f" bevel={.05} />))}
  </group>;
}

function PocketPark() {
  return <group position={[0, street, 23]}>
    <Box at={[0, .032, 0]} size={[24, .064, 11.2]} color="#83927d" bevel={.032} cast={false} />
    <Box at={[0, .073, -3.45]} size={[23.97, .031, 1.36]} color="#b1a198" bevel={0} cast={false} />
    <Box at={[-.05, .073, 0]} size={[2.35, .031, 11.18]} color="#b9aaa5" bevel={0} cast={false} />
    <Box at={[0, .075, 2.9]} size={[20.4, .031, 1.25]} color="#b9aaa5" bevel={0} cast={false} />
    {[-6.6, 6.6].map(x => <group key={x} position={[x, 0, -1.2]}>
      <Box at={[0, .208, 0]} size={[4.1, .38, 1.9]} color="#a59793" bevel={.08} />
      <Box at={[0, .406, 0]} size={[3.82, .061, 1.61]} color="#657d67" bevel={.027} />
      <Box at={[0, .412, -1.09]} size={[2.32, .093, .36]} color="#886959" bevel={.026} />
    </group>)}
    <Cylinder at={[0, .23, 2.95]} top={.93} bottom={.93} height={.33} color="#a79da5" />
    <Cylinder at={[0, .403, 2.95]} top={.83} bottom={.83} height={.038} color="#637f90" />
    {[-9, 9].map(x => <StreetLight key={x} x={x} z={20.5} />)}
  </group>;
}

export function OfficeSurroundings() {
  return <>
    <mesh renderOrder={-5}>
      <sphereGeometry args={[157, 32, 18]} />
      <shaderMaterial side={BackSide} depthWrite={false} fog={false} vertexShader={skyVertex} fragmentShader={skyFragment} />
    </mesh>
    <mesh position={[0, street - .01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[284, 278]} /><meshBasicMaterial color="#667178" />
    </mesh>
    <mesh position={[0, street + .005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <shapeGeometry args={[river]} /><meshStandardMaterial color="#547b91" roughness={.31} metalness={.29} />
    </mesh>
    <Box at={[0, street + .008, 0]} size={[25.8, .05, 23.8]} color="#b29fa1" bevel={.024} cast={false} />
    <Box at={[0, street + .001, 14.7]} size={[151, .034, 4.75]} color="#474e61" cast={false} bevel={0} />
    <Box at={[16.35, street - .004, -2.6]} size={[4.25, .030, 44.5]} color="#4b5263" cast={false} bevel={0} />
    <Box at={[0, street + .023, -15.4]} size={[27.7, .056, 1.58]} color="#a9948b" cast={false} bevel={0} />
    <Box at={[-5.2, street + .027, -18.9]} size={[15.2, .062, 8.7]} color="#778674" bevel={.029} cast={false} />
    {Array.from({ length: 12 }, (_, i) => <Box key={i} at={[(i - 5.5) * 4.9, street + .022, 14.7]} size={[1.86, .011, .045]} color="#c4aea2" cast={false} bevel={0} />)}
    {Array.from({ length: 7 }, (_, i) => <Box key={i} at={[-1.65 + i * .55, street + .029, 14.72]} size={[.27, .014, 3.69]} color="#d6cbc6" cast={false} bevel={0} />)}
    {[-9.9, 9.9, 21, -21].map(x => <StreetLight key={x} x={x} z={12} />)}
    <StreetLight x={15} z={-11} /><StreetLight x={-10} z={-15.15} />
    <Trees />
    <PocketPark />
    <Neighbourhood />
    <Lobby />
  </>;
}
