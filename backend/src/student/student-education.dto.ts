import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateStudentEducationDto {
  @ApiProperty({ maxLength: 180 })
  @IsString()
  @Matches(/\S/)
  @MaxLength(180)
  institution!: string;
  @ApiPropertyOptional({ nullable: true, maxLength: 180 })
  @IsOptional()
  @IsString()
  @MaxLength(180)
  degree?: string | null;
  @ApiPropertyOptional({ nullable: true, maxLength: 180 })
  @IsOptional()
  @IsString()
  @MaxLength(180)
  major?: string | null;
  @ApiPropertyOptional({ nullable: true, maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  period?: string | null;
  @ApiPropertyOptional({ nullable: true, example: '09/2023' })
  @IsOptional()
  @IsString()
  @Matches(/^(0[1-9]|1[0-2])\/(19|20|21)\d{2}$/)
  startMonth?: string | null;
  @ApiPropertyOptional({ nullable: true, example: '06/2027' })
  @IsOptional()
  @IsString()
  @Matches(/^(0[1-9]|1[0-2])\/(19|20|21)\d{2}$/)
  endMonth?: string | null;
  @ApiPropertyOptional({ nullable: true, minimum: 0, maximum: 4 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(4)
  gpa?: number | null;
  @ApiPropertyOptional({ nullable: true, maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  thesis?: string | null;
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  showGpa?: boolean;
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}
export class UpdateStudentEducationDto extends PartialType(
  CreateStudentEducationDto,
) {}
