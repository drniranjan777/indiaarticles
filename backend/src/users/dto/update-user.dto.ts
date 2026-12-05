import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { RoleName, RoleNameValue } from '../../common/constants/roles';

const ALL_ROLES = Object.values(RoleName);

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'Priya Editor' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  displayName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ isArray: true, enum: ALL_ROLES })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsIn(ALL_ROLES, { each: true })
  roles?: RoleNameValue[];

  @ApiPropertyOptional({ description: 'Set a new password for this user.' })
  @IsOptional()
  @IsString()
  @MinLength(8)
  password?: string;
}
