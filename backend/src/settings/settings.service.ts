import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async overview() {
    const [settings, flags] = await Promise.all([
      this.prisma.applicationSetting.findMany({ orderBy: { key: 'asc' } }),
      this.prisma.featureFlag.findMany({ orderBy: { key: 'asc' } }),
    ]);
    return {
      settings: settings.map((s) => ({ key: s.key, value: s.value, updatedAt: s.updatedAt })),
      featureFlags: flags.map((f) => ({
        key: f.key,
        isEnabled: f.isEnabled,
        description: f.description,
        updatedAt: f.updatedAt,
      })),
    };
  }

  async setSetting(key: string, value: any) {
    const s = await this.prisma.applicationSetting.upsert({
      where: { key },
      create: { key, value },
      update: { value },
    });
    return { key: s.key, value: s.value, updatedAt: s.updatedAt };
  }

  async setFlag(key: string, isEnabled: boolean, description?: string) {
    const f = await this.prisma.featureFlag.upsert({
      where: { key },
      create: { key, isEnabled, description },
      update: { isEnabled, ...(description !== undefined ? { description } : {}) },
    });
    return { key: f.key, isEnabled: f.isEnabled, description: f.description, updatedAt: f.updatedAt };
  }
}
