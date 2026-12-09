import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import { CreateCompanyDto, UpdateCompanyDto } from './company.dto.js';
import { CompanyService } from './company.service.js';

@ApiTags('company')
@Controller('employers/me/company')
@RequireRoles('EMPLOYER')
export class OwnCompanyController {
  constructor(private readonly service: CompanyService) {}
  @Get() own(@CurrentUser() user: CurrentPrincipal) {
    return this.service.own(user.id);
  }
  @Post('verification-request') requestVerification(
    @CurrentUser() user: CurrentPrincipal,
  ) {
    return this.service.requestVerification(user.id);
  }
  @Post() create(
    @CurrentUser() user: CurrentPrincipal,
    @Body() dto: CreateCompanyDto,
  ) {
    return this.service.create(user.id, dto);
  }
  @Patch() update(
    @CurrentUser() user: CurrentPrincipal,
    @Body() dto: UpdateCompanyDto,
  ) {
    return this.service.update(user.id, dto);
  }
}
@ApiTags('company')
@Controller('companies')
export class PublicCompanyController {
  constructor(private readonly service: CompanyService) {}
  @Get(':id') get(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.public(id);
  }
}
