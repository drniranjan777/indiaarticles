import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  private toDto(c: any) {
    return {
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description,
      isActive: c.isActive,
      isPaused: c.isPaused,
      sortOrder: c.sortOrder,
      dailyTarget: c.dailyTarget,
      parentId: c.parentId,
      articleCount: c._count?.articles ?? 0,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    };
  }

  async list() {
    const cats = await this.prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { articles: true } } },
    });
    return cats.map((c) => this.toDto(c));
  }

  async create(dto: CreateCategoryDto) {
    const existing = await this.prisma.category.findUnique({ where: { slug: dto.slug } });
    if (existing) throw new ConflictException('A category with that slug already exists');
    const c = await this.prisma.category.create({
      data: { ...dto },
      include: { _count: { select: { articles: true } } },
    });
    return this.toDto(c);
  }

  async update(id: string, dto: UpdateCategoryDto) {
    await this.ensure(id);
    if (dto.slug) {
      const clash = await this.prisma.category.findFirst({
        where: { slug: dto.slug, NOT: { id } },
      });
      if (clash) throw new ConflictException('A category with that slug already exists');
    }
    const c = await this.prisma.category.update({
      where: { id },
      data: { ...dto },
      include: { _count: { select: { articles: true } } },
    });
    return this.toDto(c);
  }

  async remove(id: string) {
    await this.ensure(id);
    const articles = await this.prisma.article.count({ where: { categoryId: id } });
    if (articles > 0) {
      throw new BadRequestException(
        `Cannot delete: ${articles} article(s) use this category. Deactivate it instead.`,
      );
    }
    const children = await this.prisma.category.count({ where: { parentId: id } });
    if (children > 0) {
      throw new BadRequestException('Cannot delete: this category has sub-categories.');
    }
    await this.prisma.category.delete({ where: { id } });
    return { deleted: true };
  }

  private async ensure(id: string) {
    const c = await this.prisma.category.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('Category not found');
  }
}
