import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export const ARTICLE_STATUSES = [
  'draft',
  'in_review',
  'approved',
  'scheduled',
  'published',
  'rejected',
  'archived',
] as const;
export type ArticleStatusValue = (typeof ARTICLE_STATUSES)[number];

export class UpdateArticleStatusDto {
  @ApiProperty({ enum: ARTICLE_STATUSES })
  @IsIn(ARTICLE_STATUSES)
  status!: ArticleStatusValue;
}
