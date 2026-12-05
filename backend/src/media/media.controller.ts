import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleName } from '../common/constants/roles';
import { MediaService, UploadedImage } from './media.service';

// Hard cap applied at the multer layer (precise, config-driven limit is
// enforced in the service). 12 MB guards memory before the finer check.
const MULTER_MAX_BYTES = 12 * 1024 * 1024;

@Controller('media')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Post()
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.EDITOR, RoleName.FINANCIAL_EDITOR)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MULTER_MAX_BYTES } }))
  upload(@UploadedFile() file: UploadedImage | undefined, @Body('alt') alt?: string) {
    return this.media.upload(file, alt);
  }

  @Get()
  @Roles(
    RoleName.SUPER_ADMIN,
    RoleName.ADMIN,
    RoleName.EDITOR,
    RoleName.FINANCIAL_EDITOR,
    RoleName.REVIEWER,
    RoleName.ANALYST,
  )
  list(@Query('take') take?: string, @Query('skip') skip?: string) {
    return this.media.list(
      take ? parseInt(take, 10) : undefined,
      skip ? parseInt(skip, 10) : undefined,
    );
  }

  @Patch(':id')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.EDITOR, RoleName.FINANCIAL_EDITOR)
  updateAlt(@Param('id') id: string, @Body('alt') alt: string) {
    return this.media.updateAlt(id, alt ?? '');
  }

  @Delete(':id')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN)
  remove(@Param('id') id: string) {
    return this.media.remove(id);
  }
}
