import { Module } from '@nestjs/common';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { StorageService } from './storage/storage.service';
import { LocalDiskStorage } from './storage/local-disk.storage';

@Module({
  controllers: [MediaController],
  providers: [
    MediaService,
    // Local-disk driver bound to the StorageService interface. Swap the
    // useClass for a cloud driver (S3/Cloudinary) selected by MEDIA_DRIVER
    // without touching the service or controller.
    { provide: StorageService, useClass: LocalDiskStorage },
  ],
})
export class MediaModule {}
