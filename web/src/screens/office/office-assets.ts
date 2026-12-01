import { useLoader } from '@react-three/fiber';
import { Box3, Mesh, Vector3, type Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export const deskSeat = { x: -.49, z: 1.12 };

export function useOfficeAsset(url: string) {
  return useLoader(GLTFLoader, url, (loader) => { loader.setMeshoptDecoder(MeshoptDecoder); });
}

export function fitOfficeAsset(model: Object3D, height: number) {
  // Skinned meshes update their inverse bind matrix via updateMatrixWorld.
  model.updateMatrixWorld(true);
  const bounds = new Box3().setFromObject(model, true);
  const center = bounds.getCenter(new Vector3());
  model.traverse((part) => {
    if (part instanceof Mesh) {
      part.castShadow = true;
      part.receiveShadow = true;
    }
  });
  return {
    scale: height / (bounds.max.y - bounds.min.y),
    offset: new Vector3(-center.x, -bounds.min.y, -center.z),
  };
}
