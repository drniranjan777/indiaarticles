import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleName } from '../common/constants/roles';

@ApiTags('ai-config')
@ApiBearerAuth()
@Controller('ai')
export class AiConfigController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('agents')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN)
  @ApiOperation({ summary: 'List configured AI agents with their active prompt.' })
  agents() {
    return this.prisma.aiAgent.findMany({
      include: { prompts: { where: { isActive: true }, take: 1 } },
      orderBy: { key: 'asc' },
    });
  }

  @Get('agents/:key')
  @Roles(RoleName.SUPER_ADMIN, RoleName.ADMIN)
  @ApiOperation({ summary: 'Get one agent with all its prompt versions.' })
  async agent(@Param('key') key: string) {
    const agent = await this.prisma.aiAgent.findUnique({
      where: { key },
      include: { prompts: { orderBy: { version: 'desc' } } },
    });
    if (!agent) {
      throw new NotFoundException('Agent not found');
    }
    return agent;
  }
}
