import { randomUUID } from 'crypto';
import * as fs from 'fs';
import { basename, extname, isAbsolute, join } from 'path';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StorageService, StoredFile } from './storage.service';

const MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'image/avif': '.avif',
};

@Injectable()
export class LocalDiskStorage extends StorageService {
  private readonly logger = new Logger(LocalDiskStorage.name);
  private readonly dir: string;
  private readonly publicUrl: string;

  constructor(private readonly config: ConfigService) {
    super();
    const configured = this.config.get<string>('media.uploadsDir') ?? 'uploads';
    this.dir = isAbsolute(configured) ? configured : join(process.cwd(), configured);
    this.publicUrl = (this.config.get<string>('media.publicUrl') ?? 'http://localhost:4000').replace(/\/+$/, '');
    fs.mkdirSync(this.dir, { recursive: true });
  }

  async save(buffer: Buffer, originalName: string, mimetype: string): Promise<StoredFile> {
    const ext = (extname(originalName) || MIME_EXT[mimetype] || '').toLowerCase();
    const key = `${Date.now()}-${randomUUID()}${ext}`;
    await fs.promises.writeFile(join(this.dir, key), buffer);
    return { url: `${this.publicUrl}/uploads/${key}`, provider: 'local', key };
  }

  async remove(url: string): Promise<void> {
    const prefix = `${this.publicUrl}/uploads/`;
    if (!url.startsWith(prefix)) return; // not ours (e.g. external/AI image URL)
    const key = basename(url.slice(prefix.length)); // basename guards against path traversal
    try {
      await fs.promises.unlink(join(this.dir, key));
    } catch (err) {
      this.logger.warn(`Could not delete media file ${key}: ${(err as Error).message}`);
    }
  }
}
