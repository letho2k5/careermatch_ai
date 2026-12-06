import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import { UpdateEmployerDto } from './employer.dto.js';
import { EmployerService } from './employer.service.js';

@ApiTags('employers')
@Controller('employers/me')
@RequireRoles('EMPLOYER')
export class EmployerController {
  constructor(private readonly service: EmployerService) {}
  @Get() get(@CurrentUser() user: CurrentPrincipal) {
    return this.service.get(user.id);
  }
  @Patch() update(
    @CurrentUser() user: CurrentPrincipal,
    @Body() dto: UpdateEmployerDto,
  ) {
    return this.service.update(user.id, dto);
  }
  @Get('profile-completion') completion(@CurrentUser() user: CurrentPrincipal) {
    return this.service.completion(user.id);
  }
  @Get('verification-status') verification(
    @CurrentUser() user: CurrentPrincipal,
  ) {
    return this.service.verification(user.id);
  }
}
