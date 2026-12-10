import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import { CreateCompanyDto, UpdateCompanyDto } from './company.dto.js';
import { CompanyService } from './company.service.js';

const nullableString = { type: 'string' as const, nullable: true };
const publicCompanySchema = {
  type: 'object' as const,
  required: [
    'id',
    'slug',
    'displayName',
    'logoUrl',
    'websiteUrl',
    'industry',
    'description',
    'headquarters',
    'size',
    'verificationStatus',
  ],
  properties: {
    id: { type: 'string' as const, format: 'uuid' },
    slug: { type: 'string' as const },
    displayName: { type: 'string' as const },
    logoUrl: nullableString,
    websiteUrl: nullableString,
    industry: nullableString,
    description: nullableString,
    headquarters: nullableString,
    size: nullableString,
    verificationStatus: { type: 'string' as const },
  },
};
const privateCompanySchema = {
  ...publicCompanySchema,
  required: [
    ...publicCompanySchema.required,
    'legalName',
    'businessNumber',
    'contactEmail',
    'phone',
  ],
  properties: {
    ...publicCompanySchema.properties,
    legalName: nullableString,
    businessNumber: nullableString,
    contactEmail: nullableString,
    phone: nullableString,
  },
};

@ApiTags('company')
@Controller('employers/me/company')
@RequireRoles('EMPLOYER')
export class OwnCompanyController {
  constructor(private readonly service: CompanyService) {}
  @Get()
  @ApiOperation({
    summary: 'Get associated company',
    description:
      'Returns company details associated with the authenticated employer, including private contact fields.',
  })
  @ApiOkResponse({
    description: 'Associated company.',
    schema: privateCompanySchema,
  })
  @ApiNotFoundResponse({ description: 'Company unavailable.' })
  own(@CurrentUser() user: CurrentPrincipal) {
    return this.service.own(user.id);
  }
  @Post('verification-request')
  @ApiOperation({
    summary: 'Request company verification',
    description:
      'Requests verification of the associated company when its current status and required company details permit it.',
  })
  @ApiCreatedResponse({
    description: 'Company verification request recorded.',
    schema: privateCompanySchema,
  })
  @ApiBadRequestResponse({
    description: 'Legal name and business number are required.',
  })
  @ApiConflictResponse({
    description: 'Company cannot request verification in its current state.',
  })
  @ApiNotFoundResponse({ description: 'Company unavailable.' })
  requestVerification(@CurrentUser() user: CurrentPrincipal) {
    return this.service.requestVerification(user.id);
  }
  @Post()
  @ApiOperation({
    summary: 'Create company',
    description:
      'Creates a company and associates it with the authenticated employer.',
  })
  @ApiCreatedResponse({
    description: 'Created company.',
    schema: privateCompanySchema,
  })
  @ApiNotFoundResponse({ description: 'Employer profile unavailable.' })
  @ApiConflictResponse({
    description:
      'Employer already has a company or company identifier already exists.',
  })
  create(@CurrentUser() user: CurrentPrincipal, @Body() dto: CreateCompanyDto) {
    return this.service.create(user.id, dto);
  }
  @Patch()
  @ApiOperation({
    summary: 'Update associated company',
    description:
      'Updates the company associated with the authenticated employer; changes to identity fields may require reverification.',
  })
  @ApiOkResponse({
    description: 'Updated company.',
    schema: privateCompanySchema,
  })
  @ApiNotFoundResponse({ description: 'Company unavailable.' })
  @ApiConflictResponse({ description: 'Company identifier already exists.' })
  @ApiBadRequestResponse({ description: 'Invalid company fields.' })
  update(@CurrentUser() user: CurrentPrincipal, @Body() dto: UpdateCompanyDto) {
    return this.service.update(user.id, dto);
  }
}
@ApiTags('company')
@Controller('companies')
export class PublicCompanyController {
  constructor(private readonly service: CompanyService) {}
  @Get(':id')
  @ApiOperation({
    summary: 'Get public company',
    description: 'Returns public details for a verified company.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Public company details.',
    schema: publicCompanySchema,
  })
  @ApiNotFoundResponse({ description: 'Company unavailable.' })
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.public(id);
  }
}
