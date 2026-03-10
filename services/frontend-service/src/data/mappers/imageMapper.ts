import type { Image } from '@domain/entities/Image'

export interface ImageDTO {
  id: string
  filename: string
  content_type: string
  size: number
  uploaded_at: string
}

export function toImage(dto: ImageDTO): Image {
  return {
    id: dto.id,
    filename: dto.filename,
    contentType: dto.content_type,
    size: dto.size,
    uploadedAt: dto.uploaded_at,
  }
}
