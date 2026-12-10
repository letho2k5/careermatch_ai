import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProperty,
  ApiTags,
} from '@nestjs/swagger';
import {
  IsString,
  MaxLength,
  MinLength,
  registerDecorator,
  type ValidationOptions,
} from 'class-validator';
import type { Response } from 'express';
import {
  CurrentUser,
  RequireRoles,
  type CurrentPrincipal,
} from '../auth/authorization.js';
import { isSafeCvName, MAX_CV_SIZE, type CvUpload } from './cv-validation.js';
import { CvService } from './cv.service.js';

const cvSchema = {
  type: 'object' as const,
  required: [
    'id',
    'name',
    'mimeType',
    'size',
    'isDefault',
    'createdAt',
    'updatedAt',
  ],
  properties: {
    id: { type: 'string' as const, format: 'uuid' },
    name: { type: 'string' as const },
    mimeType: { type: 'string' as const },
    size: { type: 'integer' as const, description: 'File size in bytes.' },
    isDefault: { type: 'boolean' as const },
    createdAt: { type: 'string' as const, format: 'date-time' },
    updatedAt: { type: 'string' as const, format: 'date-time' },
  },
};

function IsSafeName(options?: ValidationOptions): PropertyDecorator {
  return (target, property) =>
    registerDecorator({
      name: 'isSafeCvName',
      target: target.constructor,
      propertyName: String(property),
      options,
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && isSafeCvName(value),
      },
    });
}

class RenameCvDto {
  @ApiProperty({ maxLength: 180 })
  @IsString()
  @MinLength(1)
  @MaxLength(180)
  @IsSafeName()
  name!: string;
}

@ApiTags('student-cvs')
@Controller('students/me/cvs')
@RequireRoles('STUDENT')
export class CvController {
  constructor(private readonly cvs: CvService) {}
  @Get()
  @ApiOperation({
    summary: 'List CVs',
    description: 'Returns CV metadata belonging to the authenticated student.',
  })
  @ApiOkResponse({
    description: 'Student CV metadata.',
    schema: { type: 'array', items: cvSchema },
  })
  @ApiNotFoundResponse({ description: 'Student profile unavailable.' })
  list(@CurrentUser() user: CurrentPrincipal) {
    return this.cvs.list(user.id);
  }
  @Post()
  @ApiOperation({
    summary: 'Upload CV',
    description:
      'Uploads a PDF or DOCX file up to 10 MiB for the authenticated student; file contents are validated.',
  })
  @ApiCreatedResponse({
    description: 'Uploaded CV metadata.',
    schema: cvSchema,
  })
  @ApiBadRequestResponse({
    description: 'Missing, invalid or unsupported file.',
  })
  @ApiNotFoundResponse({ description: 'Student profile unavailable.' })
  @UseInterceptors(
    FileInterceptor('file', {
      preservePath: true,
      limits: {
        fileSize: MAX_CV_SIZE,
        files: 1,
        fields: 0,
        parts: 2,
        fieldNameSize: 100,
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  upload(
    @CurrentUser() user: CurrentPrincipal,
    @UploadedFile() file: CvUpload,
  ) {
    return this.cvs.upload(user.id, file);
  }
  @Get(':id')
  @ApiOperation({
    summary: 'Get CV metadata',
    description:
      'Returns metadata for a CV owned by the authenticated student.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ description: 'CV metadata.', schema: cvSchema })
  @ApiNotFoundResponse({ description: 'Student profile or CV unavailable.' })
  get(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.cvs.get(user.id, id);
  }
  @Patch(':id')
  @ApiOperation({
    summary: 'Rename CV',
    description:
      'Changes the display name of a CV owned by the authenticated student.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ description: 'Updated CV metadata.', schema: cvSchema })
  @ApiNotFoundResponse({ description: 'Student profile or CV unavailable.' })
  rename(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RenameCvDto,
  ) {
    return this.cvs.rename(user.id, id, dto.name);
  }
  @Patch(':id/default')
  @ApiOperation({
    summary: 'Set default CV',
    description:
      'Sets an owned CV as the student’s default and clears any previous default.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Updated default CV metadata.',
    schema: cvSchema,
  })
  @ApiNotFoundResponse({ description: 'Student profile or CV unavailable.' })
  setDefault(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.cvs.setDefault(user.id, id);
  }
  @Get(':id/download')
  @ApiOperation({
    summary: 'Download CV',
    description:
      'Downloads the original file for a CV owned by the authenticated student.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Original PDF or DOCX file.',
    content: {
      'application/pdf': { schema: { type: 'string', format: 'binary' } },
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        { schema: { type: 'string', format: 'binary' } },
    },
  })
  @ApiNotFoundResponse({ description: 'Student profile or CV unavailable.' })
  async download(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const item = await this.cvs.download(user.id, id);
    res.setHeader('Content-Type', item.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="cv"; filename*=UTF-8''${encodeURIComponent(item.name)}`,
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return new StreamableFile(item.data);
  }
  @Delete(':id')
  @ApiOperation({
    summary: 'Delete CV',
    description:
      'Deletes an owned CV if it is not referenced by an application.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiNoContentResponse({ description: 'CV deleted.' })
  @ApiNotFoundResponse({ description: 'Student profile or CV unavailable.' })
  @ApiConflictResponse({ description: 'CV is used by an application.' })
  @HttpCode(204)
  remove(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.cvs.remove(user.id, id);
  }
}
