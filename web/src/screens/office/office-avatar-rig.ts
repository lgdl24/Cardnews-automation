import {
  AnimationMixer, Bone, MeshStandardMaterial, Quaternion, SkinnedMesh, Vector3, type Texture,
} from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { fitOfficeAsset } from './office-assets';

type Pose = { position: Vector3; rotation: Quaternion };

function capture(bone: Bone): Pose {
  return { position: bone.position.clone(), rotation: bone.quaternion.clone() };
}

export function makeOfficeAvatar(asset: GLTF, height: number, outfit: Texture | undefined) {
  const scene = clone(asset.scene);
  const bones: Bone[] = [];
  let costume: MeshStandardMaterial | undefined;
  scene.traverse((part) => {
    if (part instanceof Bone) bones.push(part);
    if (part instanceof SkinnedMesh) {
      // Imported bounds describe the bind pose, while seated limbs can extend further.
      part.frustumCulled = false;
      if (outfit && part.material instanceof MeshStandardMaterial) {
        costume = part.material.clone();
        costume.map = outfit;
        costume.roughness = .88;
        costume.metalness = .15;
        part.material = costume;
      }
    }
  });

  const mixer = new AnimationMixer(scene);
  const walkClip = asset.animations.find(({ name }) => name === 'walk');
  if (!walkClip) throw new Error('Office avatar is missing its walk animation');
  const walk = mixer.clipAction(walkClip);

  // Use the two passing poses to get a balanced standing posture with lowered arms.
  walk.play();
  mixer.setTime(walkClip.duration * .25);
  const halfStep = bones.map(capture);
  mixer.setTime(walkClip.duration * .75);
  const idle = bones.map((bone, i) => ({
    position: bone.position.clone().lerp(halfStep[i]!.position, .5),
    rotation: bone.quaternion.clone().slerp(halfStep[i]!.rotation, .5),
  }));
  walk.stop();
  mixer.update(0);

  function restore(pose: Pose[]) {
    bones.forEach((bone, i) => {
      bone.position.copy(pose[i]!.position);
      bone.quaternion.copy(pose[i]!.rotation);
    });
  }

  restore(idle);
  const named = new Map(bones.map((bone) => [bone.name, bone]));
  const head = named.get('Head');
  head?.scale.multiplyScalar(1.27);
  const fit = fitOfficeAsset(scene, height);
  const hips = named.get('Hips')!;
  const worldHips = hips.getWorldPosition(new Vector3());
  worldHips.y = .56 / fit.scale - fit.offset.y;
  worldHips.z += .079 / fit.scale;
  hips.position.copy(hips.parent!.worldToLocal(worldHips));

  function aim(bone: Bone, tip: Bone, target: Vector3) {
    const direction = tip.getWorldPosition(new Vector3()).sub(bone.getWorldPosition(new Vector3())).normalize();
    const delta = new Quaternion().setFromUnitVectors(direction, target.normalize());
    const worldRotation = delta.multiply(bone.getWorldQuaternion(new Quaternion()));
    const parentRotation = bone.parent!.getWorldQuaternion(new Quaternion());
    bone.quaternion.copy(parentRotation.invert().multiply(worldRotation));
  }

  aim(named.get('Spine02')!, named.get('Spine01')!, new Vector3(0, 1, .18));

  const typing = [];
  for (const side of ['Left', 'Right'] as const) {
    const sign = side === 'Left' ? 1 : -1;
    const limb = (name: string) => named.get(side + name)!;
    const forearm = limb('ForeArm');
    const hand = limb('Hand');
    aim(limb('UpLeg'), limb('Leg'), new Vector3(sign * .16, -.14, 1));
    aim(limb('Leg'), limb('Foot'), new Vector3(0, -1, .1));
    aim(limb('Foot'), limb('ToeBase'), new Vector3(0, -.21, 1));
    const upperArm = limb('Arm');
    const shoulder = upperArm.getWorldPosition(new Vector3());
    const elbow = forearm.getWorldPosition(new Vector3());
    const upperLength = shoulder.distanceTo(elbow);
    const lowerLength = elbow.distanceTo(hand.getWorldPosition(new Vector3()));
    const wrist = new Vector3(sign * .13, 1.01, .58).divideScalar(fit.scale).sub(fit.offset);
    const reach = wrist.clone().sub(shoulder);
    const distance = Math.min(reach.length(), upperLength + lowerLength - .0005);
    reach.normalize();
    const length = (upperLength ** 2 - lowerLength ** 2 + distance ** 2) / (2 * distance);
    const bend = new Vector3(sign * .40, -1, 0);
    bend.addScaledVector(reach, -bend.dot(reach)).normalize();
    const elbowDirection = bend.multiplyScalar(Math.sqrt(Math.max(0, upperLength ** 2 - length ** 2)))
      .addScaledVector(reach, length);
    aim(upperArm, forearm, elbowDirection);
    forearm.getWorldPosition(elbow);
    aim(forearm, hand, wrist.clone().add(new Vector3(0, .027 / fit.scale, 0)).sub(elbow));
    const lifted = forearm.quaternion.clone();
    aim(forearm, hand, wrist.sub(elbow));
    aim(hand, limb('HandMiddle1'), new Vector3(-sign * .10, -.37, 1));
    typing.push({ index: bones.indexOf(forearm), lifted });
  }

  const desk = bones.map(capture);
  restore(idle);
  const receivingHand = named.get('RightHand')!;
  const upperArm = named.get('RightArm')!;
  const forearm = named.get('RightForeArm')!;
  aim(upperArm, forearm, new Vector3(-.33, -.34, .89));
  aim(forearm, receivingHand, new Vector3(.18, .24, .95));
  aim(receivingHand, named.get('RightHandMiddle1')!, new Vector3(.08, -.09, 1));
  const passingArm = [upperArm, forearm, receivingHand].map((bone) => ({ bone, reach: bone.quaternion.clone() }));
  restore(idle);
  return { scene, fit, bones, idle, desk, typing, mixer, walk, costume, head, receivingHand, passingArm };
}
