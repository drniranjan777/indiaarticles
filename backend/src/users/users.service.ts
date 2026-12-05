import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

type UserWithRoles = {
  id: string;
  email: string;
  displayName: string;
  isActive: boolean;
  lastLoginAt?: Date | null;
  createdAt: Date;
  roles: Array<{ role: { name: string } }>;
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  private toDto(user: UserWithRoles) {
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      isActive: user.isActive,
      roles: user.roles.map((ur) => ur.role.name),
      lastLoginAt: user.lastLoginAt ?? null,
      createdAt: user.createdAt,
    };
  }

  async create(dto: CreateUserDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException('Email already in use');
    }
    const passwordHash = await bcrypt.hash(dto.password, 12);
    const roleNames = dto.roles ?? [];
    const roles = await this.prisma.role.findMany({ where: { name: { in: roleNames } } });

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        displayName: dto.displayName,
        roles: { create: roles.map((r) => ({ roleId: r.id })) },
      },
      include: { roles: { include: { role: true } } },
    });
    return this.toDto(user);
  }

  async list() {
    const users = await this.prisma.user.findMany({
      where: { deletedAt: null },
      include: { roles: { include: { role: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return users.map((u) => this.toDto(u));
  }

  async get(id: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: { roles: { include: { role: true } } },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return this.toDto(user);
  }

  async update(id: string, dto: UpdateUserDto, actingUserId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: { roles: { include: { role: true } } },
    });
    if (!user) throw new NotFoundException('User not found');

    const isSelf = id === actingUserId;
    if (isSelf && dto.isActive === false) {
      throw new BadRequestException('You cannot deactivate your own account.');
    }
    if (isSelf && dto.roles) {
      const keepsAdmin = dto.roles.includes('super_admin') || dto.roles.includes('admin');
      if (!keepsAdmin) throw new BadRequestException('You cannot remove your own admin access.');
    }

    // Guard against demoting/deactivating the last active super_admin.
    const isSuperAdmin = user.roles.some((ur) => ur.role.name === 'super_admin');
    const losesSuper =
      (dto.roles && !dto.roles.includes('super_admin')) || dto.isActive === false;
    if (isSuperAdmin && losesSuper) {
      const activeSupers = await this.prisma.user.count({
        where: {
          isActive: true,
          deletedAt: null,
          roles: { some: { role: { name: 'super_admin' } } },
        },
      });
      if (activeSupers <= 1) {
        throw new BadRequestException('At least one active super admin must remain.');
      }
    }

    const data: any = {};
    if (dto.displayName !== undefined) data.displayName = dto.displayName;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;
    if (dto.password) data.passwordHash = await bcrypt.hash(dto.password, 12);
    if (dto.roles) {
      const roles = await this.prisma.role.findMany({ where: { name: { in: dto.roles } } });
      data.roles = { deleteMany: {}, create: roles.map((r) => ({ roleId: r.id })) };
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data,
      include: { roles: { include: { role: true } } },
    });
    return this.toDto(updated);
  }

  /** Soft-delete (deactivate + mark deleted). Never hard-deletes identity rows. */
  async remove(id: string, actingUserId: string) {
    if (id === actingUserId) throw new BadRequestException('You cannot delete your own account.');
    const user = await this.prisma.user.findFirst({ where: { id, deletedAt: null } });
    if (!user) throw new NotFoundException('User not found');
    await this.prisma.user.update({
      where: { id },
      data: { isActive: false, deletedAt: new Date() },
    });
    return { deleted: true };
  }

  /** Role catalogue for the admin UI. */
  async roles() {
    const roles = await this.prisma.role.findMany({ orderBy: { name: 'asc' } });
    return roles.map((r) => ({ name: r.name, description: r.description }));
  }
}
