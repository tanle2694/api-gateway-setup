import { useImages } from '../hooks/useImages'
import { ImageCard } from '../components/ImageCard'
import { UploadZone } from '../components/UploadZone'
import { Topbar } from '../components/Topbar'
import '../styles/dashboard.css'

function totalMB(images: { size: number }[]): string {
  const bytes = images.reduce((acc, img) => acc + img.size, 0)
  if (bytes === 0) return '0 KB'
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function ImagesPage() {
  const { images, loading, error, upload, remove } = useImages()

  return (
    <div className="dashboard">
      <Topbar />

      <div className="dashboard-inner">
        {/* ── HERO ── */}
        <section className="dash-hero">
          <div>
            <p className="hero-eyebrow">E-Commerce Management System</p>
            <h1 className="hero-title">
              MEDIA
              <span>VAULT.</span>
            </h1>
          </div>
        </section>

        {/* ── STATS ── */}
        <div className="stats-strip">
          <div className="stat-cell">
            <span className="stat-cell-label">Total Assets</span>
            <span className="stat-cell-value accent">{images.length}</span>
            <span className="stat-cell-sub">images stored</span>
          </div>
          <div className="stat-cell">
            <span className="stat-cell-label">Storage Used</span>
            <span className="stat-cell-value">{totalMB(images)}</span>
            <span className="stat-cell-sub">across all files</span>
          </div>
          <div className="stat-cell">
            <span className="stat-cell-label">Gateway</span>
            <span className="stat-cell-value" style={{ fontSize: '1rem' }}>KONG v3.9</span>
            <span className="stat-cell-sub">api routing active</span>
          </div>
          <div className="stat-cell">
            <span className="stat-cell-label">Status</span>
            <span className="stat-cell-value success" style={{ fontSize: '0.9rem' }}>● ONLINE</span>
            <span className="stat-cell-sub">all systems nominal</span>
          </div>
        </div>

        {/* ── ERROR ── */}
        {error && (
          <div className="error-banner">{error}</div>
        )}

        {/* ── UPLOAD ZONE ── */}
        <UploadZone onUpload={upload} loading={loading} />

        {/* ── GRID ── */}
        <div className="section-header">
          <span className="section-label">Assets</span>
          <span className="section-count">{images.length} ITEMS</span>
        </div>

        {!loading && images.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-code">[ 0 ]</p>
            <p className="empty-state-msg">No assets found — upload an image to begin</p>
          </div>
        ) : (
          <div className="image-grid">
            {images.map((img, i) => (
              <ImageCard key={img.id} image={img} onDelete={remove} index={i} />
            ))}
          </div>
        )}
      </div>

      {/* ── STATUS BAR ── */}
      <footer className="status-bar">
        <span className="status-bar-dot" />
        <div className="status-bar-item">
          <span>REALM</span><span>DEMO</span>
        </div>
        <div className="status-bar-item">
          <span>AUTH</span><span>KEYCLOAK</span>
        </div>
        <div className="status-bar-item">
          <span>ROUTE</span><span>/API/IMAGES</span>
        </div>
      </footer>
    </div>
  )
}
