import type { decodeQR } from 'qr/decode.js'

/** The square in the middle of the picture is what the viewfinder shows, so it is all that is
 *  read. More pixels than this only make reading slower. */
const MAX_SIDE = 900

/** Shows the back camera in `video` and passes on the text of every QR code it sees, until
 *  stopped. The pictures are read here and thrown away. */
export async function watchForCodes(
  video: HTMLVideoElement,
  onCode: (text: string) => void,
  signal: AbortSignal
): Promise<void> {
  // Settled rather than all: if the camera comes on but the reader fails to load, the camera
  // must still be turned off, or its light stays on with nothing watching.
  const [reader, camera] = await Promise.allSettled([
    import('qr/decode.js'),
    navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }
    })
  ])
  if (camera.status === 'rejected') throw camera.reason
  const stream = camera.value
  const stop = (): void => {
    for (const track of stream.getTracks()) track.stop()
    video.srcObject = null
  }
  if (reader.status === 'rejected') {
    stop()
    throw reader.reason
  }
  const { decodeQR } = reader.value
  if (signal.aborted) return stop()
  signal.addEventListener('abort', stop, { once: true })
  video.srcObject = stream
  try {
    await video.play()
  } catch (err) {
    signal.removeEventListener('abort', stop)
    stop()
    throw err
  }

  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D
  const look = (): void => {
    if (signal.aborted) return
    const text = readFrame(video, canvas, ctx, decodeQR)
    if (text !== null) onCode(text)
    next()
  }
  // One look per new picture where the browser says when there is one.
  const next = (): void => {
    if ('requestVideoFrameCallback' in video) video.requestVideoFrameCallback(look)
    else requestAnimationFrame(look)
  }
  next()
}

function readFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  decode: typeof decodeQR
): string | null {
  const crop = Math.min(video.videoWidth, video.videoHeight)
  if (crop === 0) return null
  const side = Math.min(crop, MAX_SIDE)
  if (canvas.width !== side) canvas.width = canvas.height = side
  const left = (video.videoWidth - crop) / 2
  const top = (video.videoHeight - crop) / 2
  ctx.drawImage(video, left, top, crop, crop, 0, 0, side, side)
  try {
    return decode(ctx.getImageData(0, 0, side, side))
  } catch {
    // No code in this picture.
    return null
  }
}
