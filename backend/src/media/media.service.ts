import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from './storage/storage.service';

export interface UploadedImage {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'image/avif',
];

@Injectable()
export class MediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly config: ConfigService,
  ) {}

  private toDto(m: any) {
    return {
      id: m.id,
      url: m.url,
      alt: m.alt,
      provider: m.provider,
      isMock: m.isMock,
      licence: m.licence,
      usageCount: m._count?.articles ?? 0,
      createdAt: m.createdAt,
    };
  }

  async upload(file: UploadedImage | undefined, alt?: string) {
    if (!file) throw new BadRequestException('No file uploaded.');
    if (!ALLOWED_TYPES.includes(file.mimetype)) {
      throw new BadRequestException('Only image uploads are allowed (jpeg, png, webp, gif, svg, avif).');
    }
    const max = this.config.get<number>('media.maxBytes') ?? 5_242_880;
    if (file.size > max) {
      throw new BadRequestException(`File too large (max ${Math.round(max / 1024 / 1024)} MB).`);
    }
    const saved = await this.storage.save(file.buffer, file.originalname, file.mimetype);
    const asset = await this.prisma.mediaAsset.create({
      data: { url: saved.url, alt: alt || null, provider: saved.provider, isMock: false },
      include: { _count: { select: { articles: true } } },
    });
    return this.toDto(asset);
  }

  async list(take?: number, skip?: number) {
    const t = Math.min(Math.max(take ?? 60, 1), 200);
    const s = Math.max(skip ?? 0, 0);
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.mediaAsset.count(),
      this.prisma.mediaAsset.findMany({
        orderBy: { createdAt: 'desc' },
        take: t,
        skip: s,
        include: { _count: { select: { articles: true } } },
      }),
    ]);
    return { total, take: t, skip: s, items: rows.map((m) => this.toDto(m)) };
  }

  async updateAlt(id: string, alt: string) {
    await this.ensure(id);
    const m = await this.prisma.mediaAsset.update({
      where: { id },
      data: { alt },
      include: { _count: { select: { articles: true } } },
    });
    return this.toDto(m);
  }

  async remove(id: string) {
    const m = await this.prisma.mediaAsset.findUnique({
      where: { id },
      include: { _count: { select: { articles: true } } },
    });
    if (!m) throw new NotFoundException('Media asset not found');
    if (m._count.articles > 0) {
      throw new BadRequestException(`Cannot delete: in use by ${m._count.articles} article(s).`);
    }
    await this.storage.remove(m.url);
    await this.prisma.mediaAsset.delete({ where: { id } });
    return { deleted: true };
  }

  private async ensure(id: string) {
    const m = await this.prisma.mediaAsset.findUnique({ where: { id } });
    if (!m) throw new NotFoundException('Media asset not found');
  }
}
