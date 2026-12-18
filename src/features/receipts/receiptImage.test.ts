import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  MAX_RECEIPT_IMAGE_BYTES,
  ReceiptImageError,
  getReceiptImageErrorMessage,
  resizeReceiptImage,
  scaledImageDimensions,
} from './receiptImage'

const createObjectURL = vi.fn(() => 'blob:receipt')
const revokeObjectURL = vi.fn()

function installImage(options: {
  width?: number
  height?: number
  fail?: boolean
}) {
  class FakeImage {
    naturalWidth = options.width ?? 3000
    naturalHeight = options.height ?? 1500
    onload: (() => void) | null = null
    onerror: (() => void) | null = null

    set src(_value: string) {
      Promise.resolve().then(() => {
        if (options.fail) {
          this.onerror?.()
        } else {
          this.onload?.()
        }
      })
    }
  }

  vi.stubGlobal('Image', FakeImage)
}

function installCanvas(options: { blobSize?: number; blobType?: string } = {}) {
  const context = {
    fillStyle: '',
    imageSmoothingEnabled: false,
    imageSmoothingQuality: 'low',
    fillRect: vi.fn(),
    drawImage: vi.fn(),
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  )

  const toBlob = vi.fn(function (
    this: HTMLCanvasElement,
    callback: BlobCallback,
    type?: string,
    quality?: number,
  ) {
    const size = options.blobSize ?? 10
    const blob = new Blob([new Uint8Array(size)], {
      type: options.blobType ?? type ?? 'image/jpeg',
    })
    canvasDims = { width: this.width, height: this.height, type, quality }
    callback(blob)
  })
  Object.defineProperty(HTMLCanvasElement.prototype, 'toBlob', {
    configurable: true,
    value: toBlob,
  })

  return { context, toBlob }
}

let canvasDims: {
  width: number
  height: number
  type?: string
  quality?: number
} | null = null

const originalToBlob = HTMLCanvasElement.prototype.toBlob

beforeEach(() => {
  canvasDims = null
  createObjectURL.mockClear()
  revokeObjectURL.mockClear()
  vi.stubGlobal('URL', {
    ...URL,
    createObjectURL,
    revokeObjectURL,
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  Object.defineProperty(HTMLCanvasElement.prototype, 'toBlob', {
    configurable: true,
    value: originalToBlob,
  })
})

describe('scaledImageDimensions', () => {
  test('scales a landscape image down to a 2000 px long edge', () => {
    expect(scaledImageDimensions(4000, 3000)).toEqual({
      width: 2000,
      height: 1500,
    })
  })

  test('scales a portrait image down to a 2000 px long edge', () => {
    expect(scaledImageDimensions(3000, 4000)).toEqual({
      width: 1500,
      height: 2000,
    })
  })

  test('keeps images that already fit within the long edge', () => {
    expect(scaledImageDimensions(1600, 1200)).toEqual({
      width: 1600,
      height: 1200,
    })
  })

  test('rejects missing image dimensions', () => {
    expect(() => scaledImageDimensions(0, 1200)).toThrow(ReceiptImageError)
  })
})

describe('resizeReceiptImage', () => {
  test('rejects a file that is not an image', async () => {
    const file = new File(['not an image'], 'notes.txt', { type: 'text/plain' })

    await expect(resizeReceiptImage(file)).rejects.toMatchObject({
      code: 'wrong-type',
    })
    expect(createObjectURL).not.toHaveBeenCalled()
  })

  test('rejects an image that cannot be decoded', async () => {
    installImage({ fail: true })
    const file = new File(['bad'], 'receipt.jpg', { type: 'image/jpeg' })

    await expect(resizeReceiptImage(file)).rejects.toMatchObject({
      code: 'unreadable',
    })
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:receipt')
  })

  test('draws the resized image and encodes a JPEG at quality 0.8', async () => {
    installImage({ width: 3000, height: 1500 })
    const { context, toBlob } = installCanvas()
    const file = new File(['receipt'], 'receipt.png', { type: 'image/png' })

    const blob = await resizeReceiptImage(file)

    expect(blob.type).toBe('image/jpeg')
    expect(blob.size).toBe(10)
    expect(canvasDims).toEqual({
      width: 2000,
      height: 1000,
      type: 'image/jpeg',
      quality: 0.8,
    })
    expect(context.drawImage).toHaveBeenCalledWith(
      expect.anything(),
      0,
      0,
      2000,
      1000,
    )
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.8)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:receipt')
  })

  test('rejects a resized image larger than 1 MB', async () => {
    installImage({ width: 1000, height: 1000 })
    installCanvas({ blobSize: MAX_RECEIPT_IMAGE_BYTES + 1 })
    const file = new File(['receipt'], 'receipt.jpg', { type: 'image/jpeg' })

    await expect(resizeReceiptImage(file)).rejects.toMatchObject({
      code: 'too-large',
    })
  })
})

describe('getReceiptImageErrorMessage', () => {
  test('returns the specific message for known errors', () => {
    expect(
      getReceiptImageErrorMessage(
        new ReceiptImageError('wrong-type', 'Choose an image file.'),
      ),
    ).toBe('Choose an image file.')
  })

  test('returns a fallback for unexpected errors', () => {
    expect(getReceiptImageErrorMessage(new Error('boom'))).toBe(
      'Could not prepare that image. Try another photo.',
    )
  })
})
