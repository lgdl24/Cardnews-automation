# 오피스 3D 에셋

모델과 텍스처는 아래 CC0 원본을 바탕으로 가공했어요.

| 사용 파일 | 원본 | 바뀐 점 |
| --- | --- | --- |
| `woman.glb`, `plum.webp` | [Grab3D Casual Woman](https://grab3d.com/models/characters/woman/) | 네트워크 전송용 압축, 메시·텍스처 축소, 자주색 재킷 색상 변형 |
| `man.glb`, `slate.webp` | [Grab3D Casual Man](https://grab3d.com/models/characters/man/) | 네트워크 전송용 압축, 메시·텍스처 축소, 청회색 재킷 색상 변형 |
| `chair.glb` | [Poly Haven Modern Arm Chair 01](https://polyhaven.com/a/modern_arm_chair_01) | 메시·텍스처 축소와 압축 |
| `plant.glb` | [Poly Haven Potted Plant 04](https://polyhaven.com/a/potted_plant_04) | 메시·텍스처 축소와 압축 |

캐릭터 모델은 glTF Transform 4.5.1으로 최적화했어요. 메시 약 3.9만 삼각형과 1024px 이하의 텍스처를 사용해요. 재킷 색상은 색상 맵만 바꿔요. 두 기본 모델은 각각 한 번 내려받아 두 역할에서 공유해요. 걷기는 원본 동작을 재생하고, 앉기와 타이핑은 기존 뼈대를 움직여 책상에 맞춰요.

`portrait-*.webp`는 같은 3D 모델에 역할별 재킷과 조명을 적용해 직접 렌더링한 작은 초상 이미지예요. 업무 상세에서만 사용해요.

원본 모델을 교체할 때 `office-avatar-rig.ts`에서 사용하는 뼈 이름과 `walk` 클립을 확인해요. 파일 가공에는 `gltf-transform optimize`의 `--compress meshopt --texture-compress webp --texture-size 1024 --simplify-ratio 0.16 --simplify-error 0.014 --flatten false --join false` 옵션을 사용했어요.
