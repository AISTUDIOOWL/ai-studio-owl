import * as ort from 'onnxruntime-web/wasm'
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import { decode } from './speech.ts'

ort.env.wasm.wasmPaths = { wasm: new URL(wasm, self.location.href).href }
ort.env.wasm.numThreads = 1
let session: ort.InferenceSession | undefined
let tokens: string[]
self.onmessage = async ({ data }: { data: { model: File; vocab: File; video: Float32Array } }) => {
  try {
    if (!session) {
      tokens = JSON.parse(await data.vocab.text())
      if (
        !Array.isArray(tokens) ||
        tokens.length > 65536 ||
        tokens.some((t) => typeof t !== 'string' || t.length > 200 || /[\x00-\x1f\u202A-\u202E]/.test(t))
      )
        throw Error()
      session = await ort.InferenceSession.create(new Uint8Array(await data.model.arrayBuffer()), {
        executionProviders: ['wasm'],
      })
    }
    if (session.inputNames.length !== 1 || session.outputNames.length !== 1) throw Error()
    const tensor = new ort.Tensor('float32', data.video, [1, 1, data.video.length / 7744, 88, 88])
    const result = (await session.run({ [session.inputNames[0]]: tensor }))[session.outputNames[0]]
    try {
      if (
        !(result.data instanceof Float32Array) ||
        result.dims.at(-1) !== tokens.length ||
        result.data.length > 500 * tokens.length
      )
        throw Error()
      postMessage(decode(result.data, tokens))
    } finally {
      tensor.dispose()
      result.dispose()
    }
  } catch {
    postMessage({ error: true })
  }
}
