import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react'
import { EmptyState } from '../../components/EmptyState'
import { LoadingState } from '../../components/LoadingState'
import { useOnlineStatus } from '../../lib/useOnlineStatus'
import {
  MAX_RECEIPT_PHOTOS,
  getReceiptImageErrorMessage,
  resizeReceiptImage,
} from './receiptImage'
import {
  ReceiptUploadLimitError,
  createReceiptId,
  submitReceipt,
} from './receiptSubmission'
import styles from './ReceiptsPage.module.css'

type ReceiptPhoto = {
  key: string
  blob: Blob
  previewUrl: string
}

type Notice =
  { kind: 'success'; message: string } | { kind: 'error'; message: string }

export function ReceiptsPage() {
  const [photos, setPhotos] = useState<ReceiptPhoto[]>([])
  const [receiptId, setReceiptId] = useState<string | null>(null)
  const [isPreparing, setIsPreparing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const isOnline = useOnlineStatus()
  const photosRef = useRef<ReceiptPhoto[]>([])

  const isBusy = isPreparing || isSubmitting

  useEffect(() => {
    photosRef.current = photos
  }, [photos])

  useEffect(() => {
    return () => {
      photosRef.current.forEach((photo) =>
        URL.revokeObjectURL(photo.previewUrl),
      )
    }
  }, [])

  async function handleFilesChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? [])
    event.currentTarget.value = ''

    if (files.length === 0) {
      return
    }

    setNotice(null)

    const remaining = MAX_RECEIPT_PHOTOS - photos.length

    if (remaining <= 0) {
      setNotice({
        kind: 'error',
        message: `You can add up to ${MAX_RECEIPT_PHOTOS} photos per receipt.`,
      })
      return
    }

    const selected = files.slice(0, remaining)
    const skippedCount = files.length - selected.length
    setIsPreparing(true)

    try {
      const prepared: ReceiptPhoto[] = []
      let firstError: string | null = null

      for (const file of selected) {
        try {
          const blob = await resizeReceiptImage(file)
          prepared.push({
            key: crypto.randomUUID(),
            blob,
            previewUrl: URL.createObjectURL(blob),
          })
        } catch (error) {
          if (!firstError) {
            firstError = getReceiptImageErrorMessage(error)
          }
        }
      }

      if (prepared.length > 0) {
        setPhotos((current) => [...current, ...prepared])
        setReceiptId(null)
      }

      if (skippedCount > 0) {
        setNotice({
          kind: 'error',
          message: `You can add up to ${MAX_RECEIPT_PHOTOS} photos per receipt. Extra photos were ignored.`,
        })
      } else if (firstError) {
        setNotice({ kind: 'error', message: firstError })
      }
    } finally {
      setIsPreparing(false)
    }
  }

  function handleRemovePhoto(photo: ReceiptPhoto) {
    if (isBusy) {
      return
    }

    URL.revokeObjectURL(photo.previewUrl)
    setPhotos((current) => current.filter((item) => item.key !== photo.key))
    setReceiptId(null)
    setNotice(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isBusy) {
      return
    }

    if (!isOnline) {
      setNotice({
        kind: 'error',
        message: 'You are offline. Reconnect before submitting the receipt.',
      })
      return
    }

    if (photos.length === 0) {
      setNotice({
        kind: 'error',
        message: 'Add at least one receipt photo before submitting.',
      })
      return
    }

    const currentReceiptId = receiptId ?? createReceiptId()

    if (!receiptId) {
      setReceiptId(currentReceiptId)
    }

    setIsSubmitting(true)
    setNotice(null)

    try {
      await submitReceipt(
        currentReceiptId,
        photos.map((photo) => photo.blob),
      )
      photos.forEach((photo) => URL.revokeObjectURL(photo.previewUrl))
      setPhotos([])
      setReceiptId(null)
      setNotice({ kind: 'success', message: 'Receipt submitted.' })
    } catch (error) {
      console.error('Could not submit receipt', error)

      if (error instanceof ReceiptUploadLimitError) {
        setNotice({
          kind: 'error',
          message:
            'Daily upload limit reached. You can upload up to 50 receipt photos per day. Try again tomorrow.',
        })
      } else {
        setNotice({
          kind: 'error',
          message:
            'Could not submit the receipt. Your photos are still here. Check your connection and try again.',
        })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const inputsDisabled = isBusy || photos.length >= MAX_RECEIPT_PHOTOS

  return (
    <section className={styles.page} aria-labelledby="receipts-heading">
      <div className={styles.intro}>
        <h1 id="receipts-heading" className={styles.heading}>
          Receipts
        </h1>
        <p className={styles.description}>
          Photograph or choose 1 to 3 photos of a supplier receipt. Photos are
          resized in your browser and uploaded privately.
        </p>
      </div>

      {!isOnline ? (
        <div className={styles.offline} role="status">
          <strong>You are offline.</strong> You can choose photos now, but
          reconnect before submitting.
        </div>
      ) : null}

      {notice ? (
        <div
          className={`${styles.notice} ${
            notice.kind === 'success'
              ? styles.noticeSuccess
              : styles.noticeError
          }`}
          role={notice.kind === 'success' ? 'status' : 'alert'}
          aria-atomic="true"
        >
          <p>{notice.message}</p>
          <button
            type="button"
            className={styles.noticeDismiss}
            onClick={() => setNotice(null)}
          >
            Dismiss
          </button>
        </div>
      ) : null}

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.inputs}>
          <label
            className={`${styles.fileButton} ${
              inputsDisabled ? styles.fileButtonDisabled : ''
            }`}
          >
            <span>Take photo</span>
            <input
              className={styles.fileInput}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFilesChange}
              disabled={inputsDisabled}
              aria-describedby="receipt-photos-hint"
            />
          </label>
          <label
            className={`${styles.fileButton} ${
              inputsDisabled ? styles.fileButtonDisabled : ''
            }`}
          >
            <span>Choose photos</span>
            <input
              className={styles.fileInput}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFilesChange}
              disabled={inputsDisabled}
              aria-describedby="receipt-photos-hint"
            />
          </label>
        </div>

        <p id="receipt-photos-hint" className={styles.hint}>
          Up to {MAX_RECEIPT_PHOTOS} photos. Each photo is resized to a 2000 px
          long edge and saved as JPEG.
        </p>

        {isPreparing ? <LoadingState label="Preparing photos…" /> : null}

        {photos.length === 0 && !isPreparing ? (
          <EmptyState
            title="No receipt photos selected"
            description="Take or choose 1 to 3 photos of a supplier receipt."
          />
        ) : null}

        {photos.length > 0 ? (
          <ul className={styles.photos} aria-label="Selected receipt photos">
            {photos.map((photo, index) => (
              <li key={photo.key} className={styles.photo}>
                <img
                  src={photo.previewUrl}
                  alt={`Receipt photo ${index + 1} preview`}
                  className={styles.preview}
                />
                <button
                  type="button"
                  className={styles.removeButton}
                  onClick={() => handleRemovePhoto(photo)}
                  disabled={isBusy}
                  aria-label={`Remove photo ${index + 1}`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <div className={styles.actions}>
          <button
            type="submit"
            className={styles.primaryButton}
            disabled={isBusy || photos.length === 0 || !isOnline}
          >
            {isSubmitting ? 'Submitting…' : 'Submit receipt'}
          </button>
        </div>
      </form>
    </section>
  )
}
