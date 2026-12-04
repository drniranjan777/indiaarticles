import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiProvider } from '../newsroom/provider/ai-provider';
import { createAiProvider } from '../newsroom/provider/create-provider';
import { PublishingRepository } from './repository/publishing.repository';
import { PrismaPublishingRepository } from './repository/prisma.publishing.repository';
import { PublishingService } from './publishing.service';

@Module({
  providers: [
    {
      provide: AiProvider,
      useFactory: (config: ConfigService) => createAiProvider(config),
      inject: [ConfigService],
    },
    { provide: PublishingRepository, useClass: PrismaPublishingRepository },
    {
      provide: PublishingService,
      useFactory: (repo: PublishingRepository, provider: AiProvider, config: ConfigService) =>
        new PublishingService(repo, provider, {
          enabledLocales: config.get<string[]>('publishing.enabledLocales') ?? ['en', 'hi', 'te'],
          allowMockPublish: config.get<boolean>('publishing.allowMockPublish') ?? false,
        }),
      inject: [PublishingRepository, AiProvider, ConfigService],
    },
  ],
  exports: [PublishingService],
})
export class PublishingModule {}
