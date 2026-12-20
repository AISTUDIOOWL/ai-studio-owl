import { FaceLandmarker } from '@mediapipe/tasks-vision'
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.js?url'
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url'
import modelAssetPath from './face_landmarker.task?url'
import { geometry } from './analysis.ts'

// IMAGE mode isolates independent clips, seeks and cuts. Association happens in presentation order.
const ready = FaceLandmarker.createFromOptions(
  { wasmLoaderPath, wasmBinaryPath, crossOriginStorage: false },
  {
    baseOptions: { modelAssetPath, delegate: 'CPU' },
    runningMode: 'IMAGE',
    numFaces: 4,
    minFaceDetectionConfidence: 0.52,
    minFacePresenceConfidence: 0.55,
    outputFaceBlendshapes: true,
  },
)
ready.then(() => postMessage({ ready: true })).catch(() => postMessage({ error: true }))
self.onmessage = async ({ data }: { data: { image: ImageBitmap; w: number; h: number } }) => {
  try {
    const result = (await ready).detect(data.image)
    const faces = result.faceLandmarks.map((p, i) =>
      geometry(
        p,
        Object.fromEntries(result.faceBlendshapes[i].categories.map((c) => [c.categoryName, c.score])),
        data.w,
        data.h,
      ),
    )
    postMessage({ faces })
  } catch {
    postMessage({ error: true })
  } finally {
    data.image.close()
  }
}
