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
import { ApiBody, ApiConsumes, ApiProperty, ApiTags } from '@nestjs/swagger';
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
  @Get() list(@CurrentUser() user: CurrentPrincipal) {
    return this.cvs.list(user.id);
  }
  @Post()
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
  @Get(':id') get(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.cvs.get(user.id, id);
  }
  @Patch(':id') rename(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RenameCvDto,
  ) {
    return this.cvs.rename(user.id, id, dto.name);
  }
  @Patch(':id/default') setDefault(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.cvs.setDefault(user.id, id);
  }
  @Get(':id/download') async download(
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
  @Delete(':id') @HttpCode(204) remove(
    @CurrentUser() user: CurrentPrincipal,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.cvs.remove(user.id, id);
  }
}
