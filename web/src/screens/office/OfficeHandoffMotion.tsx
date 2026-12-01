import { useLayoutEffect, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Group, MathUtils, Vector3, type Object3D } from 'three';
import { employees, HANDOFF_MS, type Employee, type EmployeeId, type OfficeHandoff } from './office-model';

export type OfficeHands = RefObject<Partial<Record<EmployeeId, Object3D>>>;
export type HandoffProgress = RefObject<number>;

const exits: Record<EmployeeId, number> = { materials: 1, research: -1, compliance: 1, production: -1 };
export const soften = MathUtils.smootherstep;
export const approachStarts = .095;
export const arrives = .415;
export const returnStarts = .648;
export const returns = .935;

export function handoffRoute(employee: Employee, transfer: OfficeHandoff, start: Vector3) {
  const from = employees.find(({ id }) => id === transfer.from)!;
  const to = employees.find(({ id }) => id === transfer.to)!;
  const direction = new Vector3(to.desk[0] - from.desk[0], 0, to.desk[1] - from.desk[1]).normalize();
  const isSender = employee.id === transfer.from;
  const offset = direction.clone().multiplyScalar(isSender ? -.42 : .42);
  const meeting = new Vector3(offset.x - employee.desk[0], .015, 1.3 + offset.z - employee.desk[1]);
  const cos = Math.cos(employee.turn);
  const sin = Math.sin(employee.turn);
  meeting.set(meeting.x * cos - meeting.z * sin, meeting.y, meeting.x * sin + meeting.z * cos);
  const exit = exits[employee.id] * 2.06;
  const points = [start, new Vector3(exit, .015, 1.48), new Vector3(exit, .015, -.98), meeting];
  const facing = Math.atan2(direction.x, direction.z) - employee.turn + (isSender ? 0 : Math.PI);
  const legs = points.slice(1).map((end, i) => {
    const begin = points[i]!;
    return { begin, end, length: begin.distanceTo(end), angle: Math.atan2(end.x - begin.x, end.z - begin.z) };
  });
  return { id: transfer.id, start, meeting, facing, legs, length: legs.reduce((length, leg) => length + leg.length, 0) };
}

export function OfficeHandoffDocument({ transfer, hands, progress }: {
  transfer: OfficeHandoff; hands: OfficeHands; progress: HandoffProgress;
}) {
  const packet = useRef<Group>(null);
  const start = useRef<number>(null);
  const sender = useRef(new Vector3());
  const receiver = useRef(new Vector3());
  const invalidate = useThree((state) => state.invalidate);
  useLayoutEffect(() => {
    progress.current = 0;
    invalidate();
  }, [invalidate, progress]);

  useFrame(() => {
    const now = performance.now();
    start.current ??= now;
    progress.current = Math.min(1, (now - start.current) / (HANDOFF_MS - 150));
    if (progress.current < 1) invalidate();
  }, -1.5);

  useFrame(() => {
    const paper = packet.current;
    const from = hands.current[transfer.from];
    const to = hands.current[transfer.to];
    if (!paper) return;
    const moment = progress.current;
    paper.visible = !!from && !!to && moment > .06 && moment < .94;
    if (!paper.visible || !from || !to) return;
    from.getWorldPosition(sender.current);
    to.getWorldPosition(receiver.current);
    const pass = soften(moment, .50, .57);
    paper.position.copy(sender.current).lerp(receiver.current, pass);
    paper.position.y += .10 + Math.sin(pass * Math.PI) * .12;
    paper.rotation.set(-.18 + Math.sin(moment * 14) * .12, MathUtils.lerp(-.48, .36, pass), -.17);
  }, -.5);

  return <group ref={packet} name="handoff-document" visible={false}>
    <mesh castShadow>
      <boxGeometry args={[.31, .04, .24]} />
      <meshStandardMaterial color="#f8bd5d" emissive="#bc7435" emissiveIntensity={.35} roughness={.46} />
    </mesh>
    <mesh position={[0, .027, -.005]}><boxGeometry args={[.27, .015, .205]} /><meshBasicMaterial color="#fff7df" /></mesh>
    <mesh position={[.092, .034, .091]}><boxGeometry args={[.078, .012, .045]} /><meshBasicMaterial color="#e79347" /></mesh>
  </group>;
}
