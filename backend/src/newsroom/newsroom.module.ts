import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NewsroomController } from './newsroom.controller';
import { AiConfigController } from './ai-config.controller';
import { NewsroomService } from './newsroom.service';
import { AiProvider } from './provider/ai-provider';
import { createAiProvider } from './provider/create-provider';
import { NewsroomRepository } from './repository/newsroom.repository';
import { PrismaNewsroomRepository } from './repository/prisma.repository';

@Module({
  controllers: [NewsroomController, AiConfigController],
  providers: [
    NewsroomService,
    {
      provide: AiProvider,
      useFactory: (config: ConfigService) => createAiProvider(config),
      inject: [ConfigService],
    },
    { provide: NewsroomRepository, useClass: PrismaNewsroomRepository },
  ],
  exports: [NewsroomService],
})
export class NewsroomModule {}
