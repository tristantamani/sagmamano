import { supabase } from '../../lib/supabase'
import { MAX_RECEIPT_PHOTOS } from './receiptImage'

export const RECEIPT_BUCKET = 'receipts'

export class ReceiptUploadLimitError extends Error {
  constructor() {
    super('Daily receipt upload limit reached.')
    this.name = 'ReceiptUploadLimitError'
  }
}

export function createReceiptId(): string {
  return crypto.randomUUID()
}

export function receiptImagePath(receiptId: string, position: number): string {
  if (
    !Number.isInteger(position) ||
    position < 0 ||
    position >= MAX_RECEIPT_PHOTOS
  ) {
    throw new RangeError('Receipt image position must be between 0 and 2.')
  }

  return `${receiptId}/${position + 1}.jpg`
}

export function isFileExistsError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false
  }

  const candidate = error as {
    message?: unknown
    status?: unknown
    statusCode?: unknown
  }
  const message =
    typeof candidate.message === 'string' ? candidate.message.toLowerCase() : ''

  return (
    candidate.status === 409 ||
    candidate.statusCode === 409 ||
    candidate.statusCode === '409' ||
    message.includes('already exists') ||
    message.includes('duplicate')
  )
}

export function isUploadLimitError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false
  }

  const candidate = error as {
    message?: unknown
    status?: unknown
    statusCode?: unknown
  }
  const message =
    typeof candidate.message === 'string' ? candidate.message.toLowerCase() : ''

  return (
    candidate.status === 403 ||
    candidate.statusCode === 403 ||
    candidate.statusCode === '403' ||
    candidate.statusCode === '42501' ||
    message.includes('row-level security')
  )
}

export async function uploadReceiptImage(
  receiptId: string,
  position: number,
  image: Blob,
): Promise<string> {
  const path = receiptImagePath(receiptId, position)
  const { error } = await supabase.storage
    .from(RECEIPT_BUCKET)
    .upload(path, image, {
      contentType: 'image/jpeg',
      upsert: false,
    })

  if (error) {
    if (isFileExistsError(error)) {
      return path
    }

    if (isUploadLimitError(error)) {
      throw new ReceiptUploadLimitError()
    }

    throw error
  }

  return path
}

export async function submitReceipt(
  receiptId: string,
  images: Blob[],
): Promise<void> {
  if (images.length < 1 || images.length > MAX_RECEIPT_PHOTOS) {
    throw new Error('A receipt needs 1 to 3 images.')
  }

  const imagePaths: string[] = []

  for (let index = 0; index < images.length; index += 1) {
    imagePaths.push(await uploadReceiptImage(receiptId, index, images[index]))
  }

  const { error } = await supabase.rpc('submit_receipt', {
    p_id: receiptId,
    p_image_paths: imagePaths,
  })

  if (error) {
    throw error
  }
}
