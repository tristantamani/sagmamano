import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { ReceiptsPage } from './ReceiptsPage'

const imageMocks = vi.hoisted(() => ({
  resizeReceiptImage: vi.fn<(file: File) => Promise<Blob>>(),
  getReceiptImageErrorMessage: vi.fn<(error: unknown) => string>(),
}))

const submissionMocks = vi.hoisted(() => {
  class ReceiptUploadLimitError extends Error {}

  return {
    submitReceipt:
      vi.fn<(receiptId: string, images: Blob[]) => Promise<void>>(),
    createReceiptId: vi.fn<() => string>(),
    ReceiptUploadLimitError,
  }
})

const urlMocks = vi.hoisted(() => ({
  createObjectURL: vi.fn<(blob: Blob) => string>(),
  revokeObjectURL: vi.fn<(url: string) => void>(),
}))

vi.mock('./receiptImage', () => ({
  MAX_RECEIPT_PHOTOS: 3,
  resizeReceiptImage: imageMocks.resizeReceiptImage,
  getReceiptImageErrorMessage: imageMocks.getReceiptImageErrorMessage,
}))

vi.mock('./receiptSubmission', () => submissionMocks)

let objectUrlCount = 0
let photoKeyCount = 0
let receiptIdCount = 0

function setOnline(online: boolean) {
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    value: online,
  })
}

function selectFiles(input: HTMLElement, files: File[]) {
  Object.defineProperty(input, 'files', {
    configurable: true,
    value: files,
  })
  fireEvent.change(input)
}

function jpeg(name: string) {
  return new File(['pixels'], name, { type: 'image/jpeg' })
}

beforeEach(() => {
  vi.clearAllMocks()
  objectUrlCount = 0
  photoKeyCount = 0
  receiptIdCount = 0
  setOnline(true)
  imageMocks.resizeReceiptImage.mockImplementation(
    async (file) =>
      new File([file.name], `${file.name}.jpg`, { type: 'image/jpeg' }),
  )
  imageMocks.getReceiptImageErrorMessage.mockImplementation((error) =>
    error instanceof Error
      ? error.message
      : 'Could not prepare that image. Try another photo.',
  )
  submissionMocks.submitReceipt.mockResolvedValue(undefined)
  submissionMocks.createReceiptId.mockImplementation(
    () => `receipt-${++receiptIdCount}`,
  )
  urlMocks.createObjectURL.mockImplementation(
    () => `blob:preview-${++objectUrlCount}`,
  )
  vi.stubGlobal('URL', {
    ...URL,
    createObjectURL: urlMocks.createObjectURL,
    revokeObjectURL: urlMocks.revokeObjectURL,
  })
  vi.stubGlobal('crypto', {
    randomUUID: vi.fn(() => `photo-key-${++photoKeyCount}`),
  })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('ReceiptsPage', () => {
  test('shows capture controls and does not promise receipt history', () => {
    render(<ReceiptsPage />)

    expect(screen.getByRole('heading', { name: 'Receipts' })).toBeTruthy()
    expect(screen.getByLabelText('Take photo')).toBeTruthy()
    expect(screen.getByLabelText('Choose photos')).toBeTruthy()
    expect(screen.getByText('No receipt photos selected')).toBeTruthy()
    expect(screen.queryByText(/review status/i)).toBeNull()
    expect(
      screen
        .getByRole('button', { name: 'Submit receipt' })
        .hasAttribute('disabled'),
    ).toBe(true)
  })

  test('previews selected photos and submits them', async () => {
    const blob = new Blob(['resized'], { type: 'image/jpeg' })
    imageMocks.resizeReceiptImage.mockResolvedValue(blob)

    render(<ReceiptsPage />)
    selectFiles(screen.getByLabelText('Choose photos'), [jpeg('receipt')])

    expect(
      await screen.findByAltText('Receipt photo 1 preview'),
    ).toHaveProperty('src', 'blob:preview-1')
    expect(screen.getByRole('button', { name: 'Submit receipt' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Submit receipt' }))

    await waitFor(() => {
      expect(submissionMocks.submitReceipt).toHaveBeenCalledWith('receipt-1', [
        blob,
      ])
    })
    expect(await screen.findByText('Receipt submitted.')).toBeTruthy()
    expect(screen.queryByAltText('Receipt photo 1 preview')).toBeNull()
    expect(screen.getByText('No receipt photos selected')).toBeTruthy()
    expect(urlMocks.revokeObjectURL).toHaveBeenCalledWith('blob:preview-1')
  })

  test('removes a preview and disables submit again', async () => {
    render(<ReceiptsPage />)
    selectFiles(screen.getByLabelText('Take photo'), [jpeg('camera')])

    await screen.findByAltText('Receipt photo 1 preview')
    fireEvent.click(screen.getByRole('button', { name: 'Remove photo 1' }))

    expect(screen.queryByAltText('Receipt photo 1 preview')).toBeNull()
    expect(urlMocks.revokeObjectURL).toHaveBeenCalledWith('blob:preview-1')
    expect(
      screen
        .getByRole('button', { name: 'Submit receipt' })
        .hasAttribute('disabled'),
    ).toBe(true)
  })

  test('limits a receipt to 3 photos and ignores extras', async () => {
    render(<ReceiptsPage />)
    selectFiles(screen.getByLabelText('Choose photos'), [
      jpeg('1'),
      jpeg('2'),
      jpeg('3'),
      jpeg('4'),
    ])

    expect(await screen.findByAltText('Receipt photo 3 preview')).toBeTruthy()
    expect(imageMocks.resizeReceiptImage).toHaveBeenCalledTimes(3)
    expect(await screen.findByText(/Extra photos were ignored/)).toBeTruthy()
    expect(
      screen.getByLabelText('Choose photos').hasAttribute('disabled'),
    ).toBe(true)
    expect(screen.getByLabelText('Take photo').hasAttribute('disabled')).toBe(
      true,
    )
  })

  test('shows an error for a file that cannot be prepared', async () => {
    imageMocks.resizeReceiptImage.mockRejectedValue(
      new Error('Choose an image file.'),
    )

    render(<ReceiptsPage />)
    selectFiles(screen.getByLabelText('Choose photos'), [
      new File(['text'], 'notes.txt', { type: 'text/plain' }),
    ])

    expect(await screen.findByText('Choose an image file.')).toBeTruthy()
    expect(screen.queryByAltText('Receipt photo 1 preview')).toBeNull()
  })

  test('keeps photos and reuses the receipt id for retry', async () => {
    const blob = new Blob(['resized'], { type: 'image/jpeg' })
    imageMocks.resizeReceiptImage.mockResolvedValue(blob)
    submissionMocks.submitReceipt
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(undefined)

    render(<ReceiptsPage />)
    selectFiles(screen.getByLabelText('Choose photos'), [jpeg('receipt')])
    await screen.findByAltText('Receipt photo 1 preview')

    fireEvent.click(screen.getByRole('button', { name: 'Submit receipt' }))

    expect(await screen.findByText(/Your photos are still here/)).toBeTruthy()
    expect(screen.getByAltText('Receipt photo 1 preview')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Submit receipt' }))

    await waitFor(() => {
      expect(submissionMocks.submitReceipt).toHaveBeenCalledTimes(2)
    })
    expect(submissionMocks.submitReceipt).toHaveBeenNthCalledWith(
      1,
      'receipt-1',
      [blob],
    )
    expect(submissionMocks.submitReceipt).toHaveBeenNthCalledWith(
      2,
      'receipt-1',
      [blob],
    )
    expect(submissionMocks.createReceiptId).toHaveBeenCalledTimes(1)
    expect(await screen.findByText('Receipt submitted.')).toBeTruthy()
  })

  test('uses a new receipt id after the photos change', async () => {
    imageMocks.resizeReceiptImage.mockResolvedValue(
      new Blob(['resized'], { type: 'image/jpeg' }),
    )
    submissionMocks.submitReceipt
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(undefined)

    render(<ReceiptsPage />)
    selectFiles(screen.getByLabelText('Choose photos'), [jpeg('first')])
    await screen.findByAltText('Receipt photo 1 preview')
    fireEvent.click(screen.getByRole('button', { name: 'Submit receipt' }))
    await screen.findByText(/Your photos are still here/)

    fireEvent.click(screen.getByRole('button', { name: 'Remove photo 1' }))
    selectFiles(screen.getByLabelText('Choose photos'), [jpeg('second')])
    await screen.findByAltText('Receipt photo 1 preview')
    fireEvent.click(screen.getByRole('button', { name: 'Submit receipt' }))

    await waitFor(() => {
      expect(submissionMocks.submitReceipt).toHaveBeenCalledTimes(2)
    })
    expect(submissionMocks.createReceiptId).toHaveBeenCalledTimes(2)
    expect(submissionMocks.submitReceipt.mock.calls[1][0]).toBe('receipt-2')
  })

  test('disables submit and photo controls while sending', async () => {
    let resolveSubmit: (() => void) | undefined
    submissionMocks.submitReceipt.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveSubmit = resolve
      }),
    )

    render(<ReceiptsPage />)
    selectFiles(screen.getByLabelText('Choose photos'), [jpeg('receipt')])
    await screen.findByAltText('Receipt photo 1 preview')
    fireEvent.click(screen.getByRole('button', { name: 'Submit receipt' }))

    const submittingButton = await screen.findByRole('button', {
      name: 'Submitting…',
    })

    expect(submittingButton.hasAttribute('disabled')).toBe(true)
    expect(
      screen
        .getByRole('button', { name: 'Remove photo 1' })
        .hasAttribute('disabled'),
    ).toBe(true)
    expect(
      screen.getByLabelText('Choose photos').hasAttribute('disabled'),
    ).toBe(true)

    await act(async () => {
      resolveSubmit?.()
    })

    expect(await screen.findByText('Receipt submitted.')).toBeTruthy()
  })

  test('shows the daily limit message and keeps the photos', async () => {
    submissionMocks.submitReceipt.mockRejectedValue(
      new submissionMocks.ReceiptUploadLimitError('limit'),
    )

    render(<ReceiptsPage />)
    selectFiles(screen.getByLabelText('Choose photos'), [jpeg('receipt')])
    await screen.findByAltText('Receipt photo 1 preview')
    fireEvent.click(screen.getByRole('button', { name: 'Submit receipt' }))

    expect(await screen.findByText(/Daily upload limit reached/)).toBeTruthy()
    expect(screen.getByAltText('Receipt photo 1 preview')).toBeTruthy()
  })

  test('shows offline guidance and disables submit', async () => {
    setOnline(false)

    render(<ReceiptsPage />)

    expect(await screen.findByText(/You are offline/)).toBeTruthy()
    selectFiles(screen.getByLabelText('Choose photos'), [jpeg('receipt')])
    await screen.findByAltText('Receipt photo 1 preview')
    expect(
      screen
        .getByRole('button', { name: 'Submit receipt' })
        .hasAttribute('disabled'),
    ).toBe(true)
    expect(submissionMocks.submitReceipt).not.toHaveBeenCalled()
  })
})
