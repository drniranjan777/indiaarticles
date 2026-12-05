import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SettingsService } from './settings.service';
import { UpdateSettingDto } from './dto/update-setting.dto';
import { UpdateFlagDto } from './dto/update-flag.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleName } from '../common/constants/roles';

@ApiTags('settings')
@ApiBearerAuth()
@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN)
  @ApiOperation({ summary: 'List application settings and feature flags.' })
  overview() {
    return this.settings.overview();
  }

  @Put(':key')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN)
  @ApiOperation({ summary: 'Create or update an application setting.' })
  setSetting(@Param('key') key: string, @Body() dto: UpdateSettingDto) {
    return this.settings.setSetting(key, dto.value);
  }

  @Put('flags/:key')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN)
  @ApiOperation({ summary: 'Create or update a feature flag.' })
  setFlag(@Param('key') key: string, @Body() dto: UpdateFlagDto) {
    return this.settings.setFlag(key, dto.isEnabled, dto.description);
  }
}
