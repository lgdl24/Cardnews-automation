import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import { Group, SRGBColorSpace, TextureLoader } from 'three';
import manUrl from './assets/man.glb?url';
import womanUrl from './assets/woman.glb?url';
import slateUrl from './assets/slate.webp?url';
import plumUrl from './assets/plum.webp?url';
import { deskSeat, useOfficeAsset } from './office-assets';
import { makeOfficeAvatar } from './office-avatar-rig';
import type { Employee, EmployeeStatus } from './office-model';

const looks = {
  materials: { model: womanUrl, height: 1.84, outfit: plumUrl },
  research: { model: manUrl, height: 1.97, outfit: undefined },
  compliance: { model: manUrl, height: 1.91, outfit: slateUrl },
  production: { model: womanUrl, height: 1.88, outfit: undefined },
};

export function OfficeCharacter({ employee, status, overview, reducedMotion, select }: {
  employee: Employee; status: EmployeeStatus; overview: boolean; reducedMotion: boolean; select: () => void;
}) {
  const body = useRef<Group>(null);
  const motion = useRef({ walking: false, seated: false, transition: 0, time: 0 });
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
  const [x, z] = overview ? employee.desk : [-.8, -.3];
  const seated = status === 'running' || status === 'review';
  const targetX = x + (seated ? deskSeat.x : 1.04);
  const targetZ = z + (seated ? deskSeat.z : 1.68);

  useEffect(() => () => {
    rig.mixer.stopAllAction();
    rig.costume?.dispose();
  }, [rig]);
  useLayoutEffect(() => { invalidate(); }, [invalidate, status, reducedMotion, rig]);
  useFrame((_, delta) => {
    const avatar = body.current;
    if (!avatar) return;
    const step = Math.min(delta, .05);
    const state = motion.current;
    const dx = targetX - avatar.position.x;
    const dz = targetZ - avatar.position.z;
    const distance = Math.hypot(dx, dz);
    const walking = !reducedMotion && distance > .025;
    state.time += step;

    if (walking) {
      if (!state.walking) rig.walk.reset().play();
      state.walking = true;
      const move = Math.min(1, step * 1.75 / distance);
      avatar.position.x += dx * move;
      avatar.position.z += dz * move;
      avatar.rotation.y = Math.atan2(dx, dz);
      rig.mixer.update(step);
      invalidate();
      return;
    }

    if (state.walking || state.seated !== seated) {
      // Stopping the mixer restores its bind pose. Keep the last rendered pose for the transition.
      const previous = rig.bones.map((bone) => [bone.position.clone(), bone.quaternion.clone()] as const);
      rig.walk.stop();
      rig.bones.forEach((bone, i) => {
        bone.position.copy(previous[i]![0]);
        bone.quaternion.copy(previous[i]![1]);
      });
      state.walking = false;
      state.seated = seated;
      state.transition = .22;
    }
    avatar.position.set(targetX, .015, targetZ);
    const typing = !reducedMotion && status === 'running';
    const blend = reducedMotion || state.transition <= step ? 1 : 1 - Math.exp(-step * 18);
    const direction = (seated ? Math.PI : .53) - avatar.rotation.y;
    avatar.rotation.y += Math.atan2(Math.sin(direction), Math.cos(direction)) * blend;
    const pose = seated ? rig.desk : rig.idle;
    rig.bones.forEach((bone, i) => {
      bone.position.lerp(pose[i]!.position, blend);
      bone.quaternion.slerp(pose[i]!.rotation, blend);
    });
    if (typing) {
      rig.typing.forEach(({ index, lifted }, i) => {
        const tap = .5 + .5 * Math.sin(state.time * 16 + i * Math.PI);
        rig.bones[index]!.quaternion.slerp(lifted, tap * blend);
      });
    }
    state.transition = reducedMotion ? 0 : Math.max(0, state.transition - step);
    if (typing || state.transition > 0) invalidate();
  });

  return (
    <group ref={body} name={employee.id} position={[x + 1.04, .015, z + 1.68]} rotation={[0, .53, 0]}>
      <group scale={rig.fit.scale}>
        <group position={rig.fit.offset}><primitive object={rig.scene} /></group>
      </group>
      <mesh position={[0, seated ? .64 : look.height / 2, .02]} onClick={(event) => {
        if (event.delta > 5) return;
        event.stopPropagation();
        select();
      }}>
        <capsuleGeometry args={[.35, seated ? .65 : look.height - .63, 4, 8]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      {(seated || status === 'done' || status === 'failed') && (
        <mesh position={[0, seated ? look.height - .21 : look.height + .22, 0]}>
          <sphereGeometry args={[.063, 12, 8]} />
          <meshBasicMaterial color={status === 'failed' ? '#b95672' : status === 'review' ? '#c47935' : '#568367'} />
        </mesh>
      )}
    </group>
  );
}
