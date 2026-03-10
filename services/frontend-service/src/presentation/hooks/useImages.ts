import { useCallback, useEffect, useState } from 'react'
import type { Image } from '@domain/entities/Image'
import { ImageUseCases } from '@domain/usecases/ImageUseCases'
import { ImageRepositoryImpl } from '@data/repositories/ImageRepositoryImpl'

const useCases = new ImageUseCases(new ImageRepositoryImpl())

export function useImages() {
  const [images, setImages] = useState<Image[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchImages = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await useCases.listImages()
      setImages(data)
    } catch {
      setError('Failed to load images')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchImages() }, [fetchImages])

  const upload = useCallback(async (file: File) => {
    setLoading(true)
    setError(null)
    try {
      const newImage = await useCases.uploadImage(file)
      setImages((prev) => [...prev, newImage])
    } catch {
      setError('Failed to upload image')
    } finally {
      setLoading(false)
    }
  }, [])

  const remove = useCallback(async (id: string) => {
    setLoading(true)
    setError(null)
    try {
      await useCases.deleteImage(id)
      setImages((prev) => prev.filter((img) => img.id !== id))
    } catch {
      setError('Failed to delete image')
    } finally {
      setLoading(false)
    }
  }, [])

  return { images, loading, error, upload, remove, refresh: fetchImages }
}
