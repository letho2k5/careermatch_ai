import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import { ApplicationQueryDto } from '../student/application.dto.js';
import { UpdateCandidateStatusDto } from './candidate.dto.js';
import { CandidateService } from './candidate.service.js';

@ApiTags('employer-applications')
@Controller('employers/me')
@RequireRoles('EMPLOYER')
export class CandidateController {
  constructor(private readonly candidates: CandidateService) {}
  @Get('applications') list(
    @CurrentUser() u: CurrentPrincipal,
    @Query() q: ApplicationQueryDto,
  ) {
    return this.candidates.list(u.id, q);
  }
  @Get('jobs/:jobId/applications') jobList(
    @CurrentUser() u: CurrentPrincipal,
    @Param('jobId', ParseUUIDPipe) id: string,
    @Query() q: ApplicationQueryDto,
  ) {
    return this.candidates.list(u.id, q, id);
  }
  @Get('applications/:id') detail(
    @CurrentUser() u: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.candidates.detail(u.id, id);
  }
  @Get('applications/:id/history') history(
    @CurrentUser() u: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.candidates.history(u.id, id);
  }
  @Patch('applications/:id/status') status(
    @CurrentUser() u: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCandidateStatusDto,
  ) {
    return this.candidates.status(u.id, id, dto);
  }
  @Get('applications/:id/cv/download') async download(
    @CurrentUser() u: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cv = await this.candidates.download(u.id, id);
    res.setHeader('Content-Type', cv.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="cv"; filename*=UTF-8''${encodeURIComponent(cv.name)}`,
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return new StreamableFile(cv.data);
  }
}
