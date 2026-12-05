import { PartialType } from '@nestjs/swagger';
import { CreateNewsSourceDto } from './create-news-source.dto';

export class UpdateNewsSourceDto extends PartialType(CreateNewsSourceDto) {}
