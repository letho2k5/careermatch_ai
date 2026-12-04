import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class RefreshDto {
  @ApiProperty({
    writeOnly: true,
    description: 'Opaque refresh token from login or the previous rotation.',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(256)
  refreshToken!: string;
}
