import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import { Euler, Group, Quaternion, SRGBColorSpace, TextureLoader, Vector3 } from 'three';
import manUrl from './assets/man.glb?url';
import womanUrl from './assets/woman.glb?url';
import slateUrl from './assets/slate.webp?url';
import plumUrl from './assets/plum.webp?url';
import { deskSeat, useOfficeAsset } from './office-assets';
import { makeOfficeAvatar } from './office-avatar-rig';
import { approachStarts, arrives, handoffRoute, returns, returnStarts, soften, type HandoffProgress, type OfficeHands } from './OfficeHandoffMotion';
import type { Employee, EmployeeStatus, OfficeHandoff } from './office-model';

const looks = {
  materials: { model: womanUrl, height: 1.99, outfit: plumUrl },
  research: { model: manUrl, height: 2.02, outfit: undefined },
  compliance: { model: manUrl, height: 1.98, outfit: slateUrl },
  production: { model: womanUrl, height: 1.98, outfit: undefined },
};

const seat = [deskSeat.x, deskSeat.z] as const;
const aisle = [.87, 1.47] as const;
const approach = [.14, deskSeat.z] as const;
const atDesk = (status: EmployeeStatus) => status !== 'queued' && status !== 'failed' && status !== 'done';
const softAngle = (from: number, to: number, weight: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * weight;

export function OfficeCharacter({ employee, status, reducedMotion, labelAnchor, select, transfer, progress, hands }: {
  employee: Employee; status: EmployeeStatus; reducedMotion: boolean; labelAnchor: RefObject<Group | null>; select: () => void;
  transfer?: OfficeHandoff; progress: HandoffProgress; hands: OfficeHands;
}) {
  const body = useRef<Group>(null);
  const seated = atDesk(status);
  const origin = useRef(seated ? seat : aisle);
  const motion = useRef({ walking: false, seated, destination: seated, besideChair: true, rising: 0, transition: 0, time: 0 });
  const gaze = useRef(new Quaternion());
  const headTurn = useRef(new Euler());
  const courier = useRef<(ReturnType<typeof handoffRoute> & { seated: boolean; angle: number }) | null>(null);
  const point = useRef(new Vector3());
  const { invalidate } = useThree();
  const look = looks[employee.id];
  const asset = useOfficeAsset(look.model);
  const [plum, slate] = useLoader(TextureLoader, [plumUrl, slateUrl]);
  const outfit = look.outfit === plumUrl ? plum : look.outfit === slateUrl ? slate : undefined;
  const rig = useMemo(() => {
    if (outfit) {
      outfit.colorSpace = SRGBColorSpace;
      outfit.flipY = false;
      outfit.needsUpdate = true;
    }
    return makeOfficeAvatar(asset, look.height, outfit);
  }, [asset, look.height, outfit]);

  useEffect(() => () => {
    rig.mixer.stopAllAction();
    rig.costume?.dispose();
  }, [rig]);
  useLayoutEffect(() => {
    hands.current[employee.id] = rig.receivingHand;
    return () => { delete hands.current[employee.id]; };
  }, [employee.id, hands, rig]);
  useLayoutEffect(() => { invalidate(); }, [invalidate, status, reducedMotion, rig]);
  useFrame((_, delta) => {
    const avatar = body.current;
    if (!avatar) return;
    const dt = Math.min(delta, .05);
    const state = motion.current;
    state.time += dt;
    if (transfer) {
      if (courier.current?.id !== transfer.id) {
        courier.current = { ...handoffRoute(employee, transfer, avatar.position.clone()), seated: state.seated, angle: avatar.rotation.y };
      }
      const route = courier.current;
      const moment = progress.current;
      const returning = moment >= returnStarts;
      const walking = moment >= approachStarts && moment < arrives || returning && moment < returns;
      const stand = returning ? 1 - soften(moment, returns, 1) : soften(moment, 0, approachStarts);
      if (labelAnchor.current) labelAnchor.current.position.y = (route.seated ? 1.77 : look.height + .18) + (route.seated ? stand * .40 : 0);
      if (walking) {
        const travel = returning ? 1 - soften(moment, returnStarts, returns) : soften(moment, approachStarts, arrives);
        const firstLeg = travel <= route.split;
        const start = firstLeg ? route.start : route.via;
        const end = firstLeg ? route.via : route.meeting;
        const part = firstLeg ? travel / route.split : (travel - route.split) / (1 - route.split);
        avatar.position.copy(point.current.copy(start).lerp(end, part));
        const direction = Math.atan2(end.x - start.x, end.z - start.z) + (returning ? Math.PI : 0);
        avatar.rotation.y = softAngle(avatar.rotation.y, direction, 1 - Math.exp(-dt * 15));
        if (!state.walking) rig.walk.reset().play();
        state.walking = true;
        rig.mixer.update(dt * 1.36);
      } else {
        if (state.walking) rig.walk.stop();
        state.walking = false;
        const meeting = moment >= arrives && moment < returnStarts;
        avatar.position.copy(meeting ? route.meeting : route.start);
        avatar.rotation.y = softAngle(avatar.rotation.y, meeting ? route.facing : route.angle, 1 - Math.exp(-dt * 16));
        const rest = route.seated ? rig.desk : rig.idle;
        rig.bones.forEach((bone, i) => {
          bone.position.copy(rest[i]!.position).lerp(rig.idle[i]!.position, stand);
          bone.quaternion.copy(rest[i]!.rotation).slerp(rig.idle[i]!.rotation, stand);
        });
        const reach = soften(moment, arrives, .50) * (1 - soften(moment, .57, returnStarts));
        rig.passingArm.forEach(({ bone, reach: arm }) => bone.quaternion.slerp(arm, reach));
      }
      return;
    }
    if (courier.current) {
      courier.current = null;
      state.transition = .24;
    }
    if (labelAnchor.current) labelAnchor.current.position.y = seated ? 1.77 : look.height + .18;
    if (state.destination !== seated) {
      state.destination = seated;
      state.besideChair = false;
      state.transition = .3;
      state.rising = !seated && state.seated && !reducedMotion ? .27 : 0;
    }
    if (reducedMotion) {
      state.rising = 0;
      state.besideChair = true;
    }
    if (state.rising > 0) {
      const blend = state.rising <= dt ? 1 : 1 - Math.exp(-dt * 14);
      rig.bones.forEach((bone, i) => {
        bone.position.lerp(rig.idle[i]!.position, blend);
        bone.quaternion.slerp(rig.idle[i]!.rotation, blend);
      });
      avatar.rotation.y = softAngle(avatar.rotation.y, Math.PI * .5, blend);
      state.rising = Math.max(0, state.rising - dt);
      invalidate();
      return;
    }
    const destination = seated ? seat : aisle;
    const stop = state.besideChair || reducedMotion ? destination : approach;
    const dx = stop[0] - avatar.position.x;
    const dz = stop[1] - avatar.position.z;
    const distance = Math.hypot(dx, dz);
    const moving = !reducedMotion && distance > .055;
    if (moving) {
      if (!state.walking) rig.walk.reset().play();
      state.walking = true;
      const step = Math.min(1, dt * 1.2 / distance);
      avatar.position.x += dx * step;
      avatar.position.z += dz * step;
      avatar.rotation.y = softAngle(avatar.rotation.y, Math.atan2(dx, dz), 1 - Math.exp(-dt * 12));
      rig.mixer.update(dt * .82);
      invalidate();
      return;
    }
    if (!state.besideChair && !reducedMotion) {
      state.besideChair = true;
      invalidate();
      return;
    }
    if (state.walking || state.seated !== seated) {
      const previous = rig.bones.map((bone) => [bone.position.clone(), bone.quaternion.clone()] as const);
      rig.walk.stop();
      rig.bones.forEach((bone, i) => {
        bone.position.copy(previous[i]![0]);
        bone.quaternion.copy(previous[i]![1]);
      });
      state.walking = false;
      state.seated = seated;
      state.transition = .35;
    }
    avatar.position.set(destination[0], .015, destination[1]);
    const typing = !reducedMotion && status === 'running';
    const blend = reducedMotion || state.transition <= dt ? 1 : 1 - Math.exp(-dt * 15);
    avatar.rotation.y = softAngle(avatar.rotation.y, seated ? Math.PI + .06 : .54, blend);
    const pose = seated ? rig.desk : rig.idle;
    rig.bones.forEach((bone, i) => {
      bone.position.lerp(pose[i]!.position, blend);
      bone.quaternion.slerp(pose[i]!.rotation, blend);
    });
    if (typing) {
      rig.typing.forEach(({ index, lifted }, i) => {
        const tap = .45 + .45 * Math.sin(state.time * (i ? 10 : 12.7) + i * Math.PI);
        rig.bones[index]!.quaternion.slerp(lifted, tap * blend);
      });
      headTurn.current.set(Math.sin(state.time * 1.35) * .043, Math.sin(state.time * .73) * .082, 0);
      rig.head?.quaternion.multiply(gaze.current.setFromEuler(headTurn.current));
    } else if (status === 'idle' && rig.head) {
      rig.head.quaternion.multiply(gaze.current.setFromEuler(headTurn.current.set(.055, -.16, -.035)));
    }
    state.transition = reducedMotion ? 0 : Math.max(0, state.transition - dt);
    if (typing || state.transition > 0) invalidate();
  }, -1);

  return (
    <group ref={body} name={employee.id} position={[origin.current[0], .015, origin.current[1]]} rotation={[0, seated ? Math.PI : .54, 0]}>
      <group ref={labelAnchor} position={[0, seated ? 1.77 : look.height + .18, 0]} />
      <group scale={rig.fit.scale}>
        <group position={rig.fit.offset}><primitive object={rig.scene} /></group>
      </group>
      <mesh name={`${employee.id}-interaction`} position={[0, seated ? .74 : look.height / 2, .015]} onClick={(event) => {
        if (event.delta > 5) return;
        event.stopPropagation();
        select();
      }}>
        <capsuleGeometry args={[.39, seated ? .68 : look.height - .65, 4, 8]} />
        <meshBasicMaterial visible={false} />
      </mesh>
    </group>
  );
}
