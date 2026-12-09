import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateReportDto {
  @ApiProperty({ enum: ['SPAM', 'FRAUD', 'MISLEADING', 'HARASSMENT', 'OTHER'] })
  @IsIn(['SPAM', 'FRAUD', 'MISLEADING', 'HARASSMENT', 'OTHER'])
  category!: 'SPAM' | 'FRAUD' | 'MISLEADING' | 'HARASSMENT' | 'OTHER';
  @ApiProperty({ enum: ['USER', 'COMPANY', 'JOB', 'APPLICATION'] })
  @IsIn(['USER', 'COMPANY', 'JOB', 'APPLICATION'])
  targetType!: 'USER' | 'COMPANY' | 'JOB' | 'APPLICATION';
  @ApiProperty() @IsUUID() targetId!: string;
  @ApiProperty({ minLength: 10, maxLength: 1000 })
  @IsString()
  @MinLength(10)
  @MaxLength(1000)
  reason!: string;
}
export class UpdateReportDto {
  @ApiProperty({ enum: ['UNDER_REVIEW', 'RESOLVED', 'DISMISSED'] })
  @IsIn(['UNDER_REVIEW', 'RESOLVED', 'DISMISSED'])
  status!: 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';
  @ApiProperty({ minLength: 3, maxLength: 2000 })
  @IsString()
  @MinLength(3)
  @MaxLength(2000)
  note!: string;
}

export class ReportQueryDto {
  @IsOptional()
  @IsIn(['OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED'])
  status?: 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';
  @IsOptional() @IsIn(['USER', 'COMPANY', 'JOB', 'APPLICATION']) targetType?:
    'USER' | 'COMPANY' | 'JOB' | 'APPLICATION';
  @IsOptional() @IsString() @MaxLength(120) search?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(1000000) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
}
