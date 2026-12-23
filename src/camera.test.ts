import { afterEach, describe, expect, it, vi } from 'vitest'

/** A camera whose tracks record whether they were turned off. */
function fakeCamera() {
  const track = { stop: vi.fn() }
  const stream = { getTracks: () => [track] }
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: vi.fn(async () => stream) } })
  return track
}

describe('watching for codes', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.doUnmock('qr/decode.js')
    vi.resetModules()
  })

  it('turns the camera off again when the picture won’t play', async () => {
    const track = fakeCamera()
    vi.doMock('qr/decode.js', () => ({ decodeQR: () => null }))
    const { watchForCodes } = await import('./camera')
    const video = { srcObject: null as unknown, play: vi.fn(async () => Promise.reject(new Error('denied'))) }

    await expect(watchForCodes(video as unknown as HTMLVideoElement, () => {}, new AbortController().signal)).rejects.toThrow('denied')
    expect(track.stop).toHaveBeenCalled()
    expect(video.srcObject).toBeNull()
  })

  it('turns the camera off again when the code reader fails to load', async () => {
    const track = fakeCamera()
    vi.doMock('qr/decode.js', () => {
      throw new Error('offline')
    })
    const { watchForCodes } = await import('./camera')
    const video = { srcObject: null as unknown, play: vi.fn(async () => {}) }

    await expect(watchForCodes(video as unknown as HTMLVideoElement, () => {}, new AbortController().signal)).rejects.toThrow()
    expect(track.stop).toHaveBeenCalled()
    expect(video.play).not.toHaveBeenCalled()
  })
})
