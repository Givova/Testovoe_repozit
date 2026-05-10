import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateNotificationDto {
  @ApiPropertyOptional({ example: '123456789' })
  @IsOptional()
  @IsString()
  chatId?: string;

  @ApiProperty({ example: 'Hello from Nest.js and RabbitMQ' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(4096)
  message: string;
}
