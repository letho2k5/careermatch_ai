import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { RoadmapStatus } from '../generated/prisma/enums.js';

export class CreateRoadmapDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() careerGoalId?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() targetJobId?: string;
}
export class UpdateRoadmapDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title?: string;
  @ApiPropertyOptional({ enum: RoadmapStatus })
  @IsOptional()
  @IsEnum(RoadmapStatus)
  status?: RoadmapStatus;
}
export class UpdateRoadmapTaskDto {
  @ApiProperty() @IsBoolean() completed!: boolean;
}
