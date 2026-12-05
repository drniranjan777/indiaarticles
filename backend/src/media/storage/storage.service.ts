/**
 * Storage abstraction. The local-disk driver is the default; a cloud driver
 * (S3 / Cloudinary) can implement this same interface and be swapped in via
 * the MEDIA_DRIVER config without touching the media service or UI.
 */
export interface StoredFile {
  url: string;
  provider: string;
  key: string;
}

export abstract class StorageService {
  abstract save(buffer: Buffer, originalName: string, mimetype: string): Promise<StoredFile>;
  /** Best-effort delete; only removes files this driver owns. */
  abstract remove(url: string): Promise<void>;
}
