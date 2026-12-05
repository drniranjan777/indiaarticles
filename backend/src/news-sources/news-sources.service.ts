import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { SourceType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateNewsSourceDto } from './dto/create-news-source.dto';
import { UpdateNewsSourceDto } from './dto/update-news-source.dto';

@Injectable()
export class NewsSourcesService {
  constructor(private readonly prisma: PrismaService) {}

  private toDto(s: any) {
    return {
      id: s.id,
      name: s.name,
      domain: s.domain,
      sourceType: s.sourceType,
      trustScore: s.trustScore,
      isEnabled: s.isEnabled,
      usageCount: s._count?.articleSources ?? 0,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    };
  }

  async list() {
    const sources = await this.prisma.newsSource.findMany({
      orderBy: [{ isEnabled: 'desc' }, { trustScore: 'desc' }, { name: 'asc' }],
      include: { _count: { select: { articleSources: true } } },
    });
    return sources.map((s) => this.toDto(s));
  }

  async create(dto: CreateNewsSourceDto) {
    if (dto.domain) await this.assertDomainFree(dto.domain);
    const s = await this.prisma.newsSource.create({
      data: {
        name: dto.name,
        domain: dto.domain,
        sourceType: (dto.sourceType ?? 'ai_web_search') as SourceType,
        trustScore: dto.trustScore ?? 0.5,
        isEnabled: dto.isEnabled ?? true,
      },
      include: { _count: { select: { articleSources: true } } },
    });
    return this.toDto(s);
  }

  async update(id: string, dto: UpdateNewsSourceDto) {
    await this.ensure(id);
    if (dto.domain) await this.assertDomainFree(dto.domain, id);
    const s = await this.prisma.newsSource.update({
      where: { id },
      data: {
        ...dto,
        sourceType: dto.sourceType ? (dto.sourceType as SourceType) : undefined,
      },
      include: { _count: { select: { articleSources: true } } },
    });
    return this.toDto(s);
  }

  async remove(id: string) {
    await this.ensure(id);
    // ArticleSource.sourceId is nullable with no cascade delete rule for the parent,
    // so detach references first, then delete.
    await this.prisma.articleSource.updateMany({
      where: { sourceId: id },
      data: { sourceId: null },
    });
    await this.prisma.newsSource.delete({ where: { id } });
    return { deleted: true };
  }

  private async assertDomainFree(domain: string, exceptId?: string) {
    const clash = await this.prisma.newsSource.findFirst({
      where: { domain, ...(exceptId ? { NOT: { id: exceptId } } : {}) },
    });
    if (clash) throw new ConflictException('A source with that domain already exists');
  }

  private async ensure(id: string) {
    const s = await this.prisma.newsSource.findUnique({ where: { id } });
    if (!s) throw new NotFoundException('News source not found');
  }
}
