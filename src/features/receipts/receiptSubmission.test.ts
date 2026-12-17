import { beforeEach, describe, expect, test, vi } from 'vitest'
import {
  RECEIPT_BUCKET,
  ReceiptUploadLimitError,
  isFileExistsError,
  isUploadLimitError,
  receiptImagePath,
  submitReceipt,
} from './receiptSubmission'

const supabaseMocks = vi.hoisted(() => ({
  from: vi.fn(),
  upload: vi.fn(),
  rpc: vi.fn(),
}))

vi.mock('../../lib/supabase', () => ({
  supabase: {
    storage: {
      from: supabaseMocks.from,
    },
    rpc: supabaseMocks.rpc,
  },
}))

function jpeg(name: string) {
  return new File([name], `${name}.jpg`, { type: 'image/jpeg' })
}

beforeEach(() => {
  vi.clearAllMocks()
  supabaseMocks.from.mockReturnValue({ upload: supabaseMocks.upload })
  supabaseMocks.upload.mockResolvedValue({ data: { path: 'ok' }, error: null })
  supabaseMocks.rpc.mockResolvedValue({ data: null, error: null })
})

describe('receiptImagePath', () => {
  test('uses numbered JPEG paths under the receipt id', () => {
    expect(receiptImagePath('receipt-1', 0)).toBe('receipt-1/1.jpg')
    expect(receiptImagePath('receipt-1', 2)).toBe('receipt-1/3.jpg')
  })

  test('rejects positions outside 1 to 3', () => {
    expect(() => receiptImagePath('receipt-1', -1)).toThrow(RangeError)
    expect(() => receiptImagePath('receipt-1', 3)).toThrow(RangeError)
    expect(() => receiptImagePath('receipt-1', 1.5)).toThrow(RangeError)
  })
})

describe('upload error detection', () => {
  test('treats conflict errors as an existing file', () => {
    expect(isFileExistsError({ status: 409 })).toBe(true)
    expect(isFileExistsError({ statusCode: '409' })).toBe(true)
    expect(isFileExistsError({ message: 'The resource already exists' })).toBe(
      true,
    )
    expect(isFileExistsError({ message: 'database duplicate key' })).toBe(true)
    expect(isFileExistsError({ status: 500, message: 'boom' })).toBe(false)
  })

  test('detects row-level-security upload limit failures', () => {
    expect(isUploadLimitError({ status: 403 })).toBe(true)
    expect(isUploadLimitError({ statusCode: '42501' })).toBe(true)
    expect(
      isUploadLimitError({
        message: 'new row violates row-level security policy',
      }),
    ).toBe(true)
    expect(isUploadLimitError({ status: 500, message: 'boom' })).toBe(false)
  })
})

describe('submitReceipt', () => {
  test('uploads images before calling submit_receipt with matching paths', async () => {
    const first = jpeg('first')
    const second = jpeg('second')

    await submitReceipt('receipt-1', [first, second])

    expect(supabaseMocks.from).toHaveBeenCalledWith(RECEIPT_BUCKET)
    expect(supabaseMocks.upload).toHaveBeenNthCalledWith(
      1,
      'receipt-1/1.jpg',
      first,
      { contentType: 'image/jpeg', upsert: false },
    )
    expect(supabaseMocks.upload).toHaveBeenNthCalledWith(
      2,
      'receipt-1/2.jpg',
      second,
      { contentType: 'image/jpeg', upsert: false },
    )
    expect(supabaseMocks.rpc).toHaveBeenCalledWith('submit_receipt', {
      p_id: 'receipt-1',
      p_image_paths: ['receipt-1/1.jpg', 'receipt-1/2.jpg'],
    })
    expect(supabaseMocks.upload.mock.invocationCallOrder[1]).toBeLessThan(
      supabaseMocks.rpc.mock.invocationCallOrder[0],
    )
  })

  test('treats an already uploaded image as uploaded on retry', async () => {
    supabaseMocks.upload.mockResolvedValueOnce({
      data: null,
      error: { statusCode: '409', message: 'The resource already exists' },
    })
    const first = jpeg('first')

    await submitReceipt('receipt-1', [first])

    expect(supabaseMocks.rpc).toHaveBeenCalledWith('submit_receipt', {
      p_id: 'receipt-1',
      p_image_paths: ['receipt-1/1.jpg'],
    })
  })

  test('stops before submit_receipt when an upload fails', async () => {
    const failure = { statusCode: '500', message: 'Server error' }
    supabaseMocks.upload.mockResolvedValueOnce({ data: null, error: failure })

    await expect(submitReceipt('receipt-1', [jpeg('first')])).rejects.toBe(
      failure,
    )
    expect(supabaseMocks.rpc).not.toHaveBeenCalled()
  })

  test('throws a daily limit error when the upload policy denies it', async () => {
    supabaseMocks.upload.mockResolvedValueOnce({
      data: null,
      error: {
        statusCode: '403',
        message: 'new row violates row-level security policy',
      },
    })

    await expect(
      submitReceipt('receipt-1', [jpeg('first')]),
    ).rejects.toBeInstanceOf(ReceiptUploadLimitError)
    expect(supabaseMocks.rpc).not.toHaveBeenCalled()
  })

  test('requires 1 to 3 photos', async () => {
    await expect(submitReceipt('receipt-1', [])).rejects.toThrow(
      'A receipt needs 1 to 3 images.',
    )
    await expect(
      submitReceipt('receipt-1', [jpeg('1'), jpeg('2'), jpeg('3'), jpeg('4')]),
    ).rejects.toThrow('A receipt needs 1 to 3 images.')
    expect(supabaseMocks.upload).not.toHaveBeenCalled()
  })
})
