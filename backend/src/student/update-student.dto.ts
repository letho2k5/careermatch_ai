import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateStudentDto {
  @ApiPropertyOptional({ maxLength: 100, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  firstName?: string | null;
  @ApiPropertyOptional({ maxLength: 100, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  lastName?: string | null;
  @ApiPropertyOptional({ maxLength: 180, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(180)
  university?: string | null;
  @ApiPropertyOptional({ maxLength: 180, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(180)
  major?: string | null;
  @ApiPropertyOptional({ minimum: 1900, maximum: 2200, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(2200)
  graduationYear?: number | null;
  @ApiPropertyOptional({ minimum: 1, maximum: 12, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(12)
  studyYear?: number | null;
  @ApiPropertyOptional({ minimum: 0, maximum: 4, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(4)
  gpa?: number | null;
  @ApiPropertyOptional({ maxLength: 2000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  bio?: string | null;
  @ApiPropertyOptional({ maxLength: 2000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  experience?: string | null;
  @ApiPropertyOptional({ maxLength: 180, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(180)
  location?: string | null;
  @ApiPropertyOptional({ maxLength: 32, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  phone?: string | null;
  @ApiPropertyOptional({ maxLength: 2048, nullable: true })
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(2048)
  avatarUrl?: string | null;
  @ApiPropertyOptional({ maxLength: 2048, nullable: true })
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(2048)
  portfolioUrl?: string | null;
  @ApiPropertyOptional({ maxLength: 2048, nullable: true })
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(2048)
  githubUrl?: string | null;
  @ApiPropertyOptional({ maxLength: 2048, nullable: true })
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(2048)
  linkedinUrl?: string | null;
}
