import { useState } from 'react'
import type { Image } from '@domain/entities/Image'

interface Props {
  image: Image
  onDelete: (id: string) => void
  index: number
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' })
}

function getExt(filename: string): string {
  return filename.split('.').pop()?.toUpperCase() ?? 'IMG'
}

export function ImageCard({ image, onDelete, index }: Props) {
  const [armed, setArmed] = useState(false)
  const [imgError, setImgError] = useState(false)

  const previewUrl = `/api/images/${image.id}/file`

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!armed) {
      setArmed(true)
      setTimeout(() => setArmed(false), 3000)
    } else {
      onDelete(image.id)
    }
  }

  return (
    <article
      className="img-card"
      style={{ animationDelay: `${index * 0.05}s` }}
    >
      {/* preview */}
      <div className="img-card-preview">
        {!imgError ? (
          <img
            src={previewUrl}
            alt={image.filename}
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="img-placeholder">
            <div className="img-placeholder-icon">
              <span className="img-placeholder-ext">{getExt(image.filename)}</span>
            </div>
          </div>
        )}

        {/* hover type badge */}
        <span className="img-type-badge">{image.contentType}</span>

        {/* delete overlay */}
        <div className="img-delete-overlay">
          <button
            className={`img-delete-btn${armed ? ' armed' : ''}`}
            onClick={handleDelete}
          >
            {armed ? 'CONFIRM DELETE' : 'DELETE'}
          </button>
        </div>
      </div>

      {/* info */}
      <div className="img-card-info">
        <p className="img-card-name" title={image.filename}>{image.filename}</p>
        <div className="img-card-meta">
          <span className="img-card-size">{formatSize(image.size)}</span>
          <span className="img-card-date">{formatDate(image.uploadedAt)}</span>
        </div>
      </div>
    </article>
  )
}
