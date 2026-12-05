import { Module } from '@nestjs/common';
import { NewsSourcesService } from './news-sources.service';
import { NewsSourcesController } from './news-sources.controller';

@Module({
  controllers: [NewsSourcesController],
  providers: [NewsSourcesService],
  exports: [NewsSourcesService],
})
export class NewsSourcesModule {}
