import type { Image } from '../entities/Image'
import type { ImageRepository } from '../repositories/ImageRepository'

export class ImageUseCases {
  constructor(private readonly repo: ImageRepository) {}

  listImages(): Promise<Image[]> {
    return this.repo.getAll()
  }

  getImage(id: string): Promise<Image> {
    return this.repo.getById(id)
  }

  uploadImage(file: File): Promise<Image> {
    return this.repo.upload(file)
  }

  deleteImage(id: string): Promise<void> {
    return this.repo.remove(id)
  }
}
