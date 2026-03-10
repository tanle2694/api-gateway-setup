import type { Image } from '../entities/Image'

export interface ImageRepository {
  getAll(): Promise<Image[]>
  getById(id: string): Promise<Image>
  upload(file: File): Promise<Image>
  remove(id: string): Promise<void>
}
