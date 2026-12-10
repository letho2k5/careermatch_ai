import { Body, Controller, Get, Patch } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import { UpdateEmployerDto } from './employer.dto.js';
import { EmployerService } from './employer.service.js';
import {
  completionSchema,
  employerProfileSchema,
} from '../auth/profile-swagger.js';

@ApiTags('employers')
@Controller('employers/me')
@RequireRoles('EMPLOYER')
export class EmployerController {
  constructor(private readonly service: EmployerService) {}
  @Get()
  @ApiOperation({
    summary: 'Get employer profile',
    description:
      'Returns the employer profile owned by the authenticated employer.',
  })
  @ApiOkResponse({
    description: 'Employer profile.',
    schema: employerProfileSchema,
  })
  @ApiNotFoundResponse({ description: 'Employer profile unavailable.' })
  get(@CurrentUser() user: CurrentPrincipal) {
    return this.service.get(user.id);
  }
  @Patch()
  @ApiOperation({
    summary: 'Update employer profile',
    description:
      'Updates the authenticated employer’s profile and name; changes to identity or contact details may require reverification.',
  })
  @ApiOkResponse({
    description: 'Updated employer profile.',
    schema: employerProfileSchema,
  })
  @ApiNotFoundResponse({ description: 'Employer profile unavailable.' })
  update(
    @CurrentUser() user: CurrentPrincipal,
    @Body() dto: UpdateEmployerDto,
  ) {
    return this.service.update(user.id, dto);
  }
  @Get('profile-completion')
  @ApiOperation({
    summary: 'Get employer profile completion',
    description:
      'Counts populated employer profile fields and returns a rounded percentage.',
  })
  @ApiOkResponse({
    description: 'Profile completion.',
    schema: completionSchema,
  })
  @ApiNotFoundResponse({ description: 'Employer profile unavailable.' })
  completion(@CurrentUser() user: CurrentPrincipal) {
    return this.service.completion(user.id);
  }
  @Get('verification-status')
  @ApiOperation({
    summary: 'Get company verification status',
    description:
      'Returns the verification status of the company associated with the authenticated employer; both fields are null if no company is associated.',
  })
  @ApiOkResponse({
    description: 'Associated company verification status.',
    schema: {
      type: 'object',
      required: ['companyId', 'verificationStatus'],
      properties: {
        companyId: { type: 'string', format: 'uuid', nullable: true },
        verificationStatus: { type: 'string', nullable: true },
      },
    },
  })
  @ApiNotFoundResponse({ description: 'Employer profile unavailable.' })
  verification(@CurrentUser() user: CurrentPrincipal) {
    return this.service.verification(user.id);
  }
}
