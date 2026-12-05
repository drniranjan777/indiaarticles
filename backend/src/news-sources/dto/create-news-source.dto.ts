import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
} from 'class-validator';

export const SOURCE_TYPES = [
  'ai_web_search',
  'official_site',
  'regulator',
  'company_announcement',
  'press_release',
  'rss',
  'other',
] as const;
export type SourceTypeValue = (typeof SOURCE_TYPES)[number];

export class CreateNewsSourceDto {
  @ApiProperty({ example: 'Press Information Bureau' })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiPropertyOptional({ example: 'pib.gov.in' })
  @IsOptional()
  @IsString()
  domain?: string;

  @ApiPropertyOptional({ enum: SOURCE_TYPES, default: 'ai_web_search' })
  @IsOptional()
  @IsEnum(SOURCE_TYPES)
  sourceType?: SourceTypeValue;

  @ApiPropertyOptional({ minimum: 0, maximum: 1, default: 0.5 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  trustScore?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;
}
