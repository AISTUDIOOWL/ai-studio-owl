import { FaceLandmarker } from '@mediapipe/tasks-vision'
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.js?url'
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url'
import modelAssetPath from './face_landmarker.task?url'
import { rotation, type Region } from './vision.ts'
import { geometry } from './analysis.ts'

// IMAGE mode isolates independent clips, seeks and cuts. Association happens in presentation order.
const create = (pose: boolean) =>
  FaceLandmarker.createFromOptions(
    { wasmLoaderPath, wasmBinaryPath, crossOriginStorage: false },
    {
      baseOptions: { modelAssetPath, delegate: 'CPU' },
      runningMode: 'IMAGE',
      numFaces: 4,
      minFaceDetectionConfidence: 0.52,
      minFacePresenceConfidence: 0.55,
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: pose,
    },
  )
const ready = create(true).catch(() => create(false))
ready.then(() => postMessage({ ready: true })).catch(() => postMessage({ error: true }))
self.onmessage = async ({
  data,
}: {
  data: { image: ImageBitmap; w: number; h: number; region?: Region }
}) => {
  try {
    const result = (await ready).detect(data.image)
    const roi = data.region
    const faces = result.faceLandmarks.map((p, i) => {
      const face = geometry(
        roi ? p.map(({ x, y }) => ({ x: roi.x + x * roi.w, y: roi.y + y * roi.h })) : p,
        Object.fromEntries(result.faceBlendshapes[i].categories.map((c) => [c.categoryName, c.score])),
        data.w,
        data.h,
      )
      if (
        roi &&
        [33, 263, 61, 291, 152, 10].some((k) => p[k].x <= 0 || p[k].x >= 1 || p[k].y <= 0 || p[k].y >= 1)
      )
        face.quality = 'clipped'
      face.pose = rotation(result.facialTransformationMatrixes?.[i]?.data)
      return face
    })
    postMessage({ faces })
  } catch {
    postMessage({ error: true })
  } finally {
    data.image.close()
  }
}
