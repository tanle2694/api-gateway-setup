import type { Image } from '@domain/entities/Image'
import type { ImageRepository } from '@domain/repositories/ImageRepository'
import apiClient from '../api/apiClient'
import { toImage, type ImageDTO } from '../mappers/imageMapper'

export class ImageRepositoryImpl implements ImageRepository {
  async getAll(): Promise<Image[]> {
    const { data } = await apiClient.get<ImageDTO[]>('/images')
    return data.map(toImage)
  }

  async getById(id: string): Promise<Image> {
    const { data } = await apiClient.get<ImageDTO>(`/images/${id}`)
    return toImage(data)
  }

  async upload(file: File): Promise<Image> {
    const form = new FormData()
    form.append('file', file)
    const { data } = await apiClient.post<ImageDTO>('/images', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return toImage(data)
  }

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/images/${id}`)
  }
}
