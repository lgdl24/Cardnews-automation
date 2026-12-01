# 오피스 3D 에셋

모델과 텍스처는 아래 CC0 원본을 바탕으로 가공했어요.

| 사용 파일 | 원본 | 바뀐 점 |
| --- | --- | --- |
| `female-athlete.glb` | [Grab3D Female Athlete](https://grab3d.com/models/characters/female-athlete/) | PDF로 시작 캐릭터 · 메시·텍스처 축소와 압축 |
| `man.glb` | [Grab3D Casual Man](https://grab3d.com/models/characters/man/) | 후기로 시작 캐릭터 · 메시·텍스처 축소와 압축 |
| `doctor.glb` | [Grab3D Doctor](https://grab3d.com/models/characters/doctor/) | 표현 검토 캐릭터 · 메시·텍스처 축소와 압축 |
| `woman.glb` | [Grab3D Casual Woman](https://grab3d.com/models/characters/woman/) | 카드 제작 캐릭터 · 메시·텍스처 축소와 압축 |
| `chair.glb` | [Poly Haven Modern Arm Chair 01](https://polyhaven.com/a/modern_arm_chair_01) | 메시·텍스처 축소와 압축 |
| `plant.glb` | [Poly Haven Potted Plant 04](https://polyhaven.com/a/potted_plant_04) | 메시·텍스처 축소와 압축 |

캐릭터 모델은 glTF Transform 4.5.1로 최적화했고, 1024px 이하의 텍스처를 사용해요. 걷기는 원본 동작을 재생하고, 앉기와 타이핑은 기존 뼈대를 움직여 책상에 맞춰요. 손가락 뼈가 없는 모델에서는 손목과 팔로 동작을 만들어요.

`portrait-*.webp`는 각 역할의 3D 모델을 직접 렌더링한 작은 초상 이미지예요. 업무 상세에서 사용해요.

원본 모델을 교체할 때 `office-avatar-rig.ts`에서 사용하는 뼈 이름과 `walk` 클립을 확인해요. 파일 가공에는 `gltf-transform optimize`의 `--compress meshopt --texture-compress webp --texture-size 1024 --simplify-ratio 0.16 --simplify-error 0.014 --flatten false --join false` 옵션을 사용했어요.
