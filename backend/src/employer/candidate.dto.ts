import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApplicationStatus } from '../generated/prisma/enums.js';
export class UpdateCandidateStatusDto {
  @ApiProperty({ enum: ApplicationStatus })
  @IsEnum(ApplicationStatus)
  status!: ApplicationStatus;
  @ApiPropertyOptional({
    maxLength: 1000,
    description: 'Internal reason, not shown to students',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}
