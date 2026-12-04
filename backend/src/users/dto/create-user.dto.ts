import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayUnique,
  IsArray,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { RoleName, RoleNameValue } from '../../common/constants/roles';

const ALL_ROLES = Object.values(RoleName);

export class CreateUserDto {
  @ApiProperty({ example: 'editor@indiaarticles.local' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'StrongPass123!' })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiProperty({ example: 'Priya Editor' })
  @IsString()
  displayName!: string;

  @ApiProperty({
    isArray: true,
    enum: ALL_ROLES,
    example: [RoleName.EDITOR],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsIn(ALL_ROLES, { each: true })
  roles?: RoleNameValue[];
}
