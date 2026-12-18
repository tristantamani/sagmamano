export const MAX_RECEIPT_PHOTOS = 3
export const MAX_RECEIPT_IMAGE_BYTES = 1024 * 1024
export const RECEIPT_IMAGE_MAX_EDGE = 2000
export const RECEIPT_IMAGE_QUALITY = 0.8

export type ReceiptImageErrorCode =
  | 'wrong-type'
  | 'unreadable'
  | 'too-large'
  | 'canvas-unavailable'
  | 'encoding-failed'

export class ReceiptImageError extends Error {
  readonly code: ReceiptImageErrorCode

  constructor(code: ReceiptImageErrorCode, message: string) {
    super(message)
    this.name = 'ReceiptImageError'
    this.code = code
  }
}

export function getReceiptImageErrorMessage(error: unknown): string {
  if (error instanceof ReceiptImageError) {
    return error.message
  }

  return 'Could not prepare that image. Try another photo.'
}

export function scaledImageDimensions(
  width: number,
  height: number,
  maxEdge = RECEIPT_IMAGE_MAX_EDGE,
): { width: number; height: number } {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new ReceiptImageError(
      'unreadable',
      'Could not read that image. Try another photo.',
    )
  }

  if (width <= maxEdge && height <= maxEdge) {
    return { width: Math.round(width), height: Math.round(height) }
  }

  const scale = maxEdge / Math.max(width, height)

  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

function validateReceiptImageFile(file: File) {
  if (!file.type.startsWith('image/')) {
    throw new ReceiptImageError('wrong-type', 'Choose an image file.')
  }
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(image)
    }

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(
        new ReceiptImageError(
          'unreadable',
          'Could not read that image. Try another photo.',
        ),
      )
    }

    image.src = objectUrl
  })
}

function canvasToJpegBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(
              new ReceiptImageError(
                'encoding-failed',
                'Could not prepare that image. Try another photo.',
              ),
            )
            return
          }

          resolve(blob)
        },
        'image/jpeg',
        RECEIPT_IMAGE_QUALITY,
      )
    } catch {
      reject(
        new ReceiptImageError(
          'encoding-failed',
          'Could not prepare that image. Try another photo.',
        ),
      )
    }
  })
}

export async function resizeReceiptImage(file: File): Promise<Blob> {
  validateReceiptImageFile(file)

  const image = await loadImage(file)
  const dimensions = scaledImageDimensions(
    image.naturalWidth,
    image.naturalHeight,
  )
  const canvas = document.createElement('canvas')
  canvas.width = dimensions.width
  canvas.height = dimensions.height

  const context = canvas.getContext('2d')

  if (!context) {
    throw new ReceiptImageError(
      'canvas-unavailable',
      'Could not prepare that image. Try another photo.',
    )
  }

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, 0, 0, canvas.width, canvas.height)

  const blob = await canvasToJpegBlob(canvas)

  if (blob.size > MAX_RECEIPT_IMAGE_BYTES) {
    throw new ReceiptImageError(
      'too-large',
      'That photo is larger than 1 MB after resizing. Try cropping it.',
    )
  }

  return blob
}
