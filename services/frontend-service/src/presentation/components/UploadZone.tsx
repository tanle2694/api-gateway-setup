import { useRef, useState } from 'react'

interface Props {
  onUpload: (file: File) => void
  loading: boolean
}

export function UploadZone({ onUpload, loading }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const handleFile = (file: File | undefined) => {
    if (file && file.type.startsWith('image/')) onUpload(file)
  }

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(true)
  }

  const onDragLeave = () => setDragging(false)

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files[0])
  }

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFile(e.target.files?.[0])
    e.target.value = ''
  }

  return (
    <div
      className={`upload-zone${dragging ? ' drag-over' : ''}${loading ? ' loading' : ''}`}
      onClick={() => !loading && inputRef.current?.click()}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      role="button"
      aria-label="Upload image"
    >
      {/* corner accents */}
      <span className="corner tl" />
      <span className="corner tr" />
      <span className="corner bl" />
      <span className="corner br" />

      <div className="upload-icon">
        <div className="upload-icon-ring">
          <div className="upload-icon-arrow" />
        </div>
      </div>

      <p className="upload-label">
        {loading ? 'UPLOADING...' : dragging ? 'DROP TO UPLOAD' : 'CLICK OR DRAG IMAGE'}
      </p>
      <p className="upload-sub">JPG · PNG · WEBP · GIF · SVG</p>

      {loading && <span className="upload-bar" />}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={onChange}
        hidden
      />
    </div>
  )
}
