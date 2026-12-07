import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { CareerGoalStatus } from '../generated/prisma/enums.js';

export class StartAssessmentDto {
  @ApiProperty() @IsUUID() assessmentId!: string;
}
export class AssessmentAnswerDto {
  @ApiProperty() @IsUUID() questionId!: string;
  @ApiProperty() @IsUUID() optionId!: string;
}
export class SaveAnswersDto {
  @ApiProperty({ type: [AssessmentAnswerDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => AssessmentAnswerDto)
  answers!: AssessmentAnswerDto[];
}
export class CreateCareerGoalDto {
  @ApiProperty({ maxLength: 180 })
  @IsString()
  @MinLength(1)
  @MaxLength(180)
  title!: string;
  @ApiPropertyOptional({ maxLength: 2000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsUUID() categoryId?:
    string | null;
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsDateString()
  targetDate?: string | null;
}
export class UpdateCareerGoalDto extends PartialType(CreateCareerGoalDto) {
  @ApiPropertyOptional({ enum: CareerGoalStatus })
  @IsOptional()
  @IsEnum(CareerGoalStatus)
  status?: CareerGoalStatus;
}
