import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { NotificationsService } from './notifications.service';

@ApiTags('notifications')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Queue Telegram notification event' })
  @ApiCreatedResponse({
    schema: {
      example: {
        eventId: '5f4f4dbb-21d0-44d4-bd4a-87dd39da3a92',
        status: 'queued',
      },
    },
  })
  queueNotification(@Body() dto: CreateNotificationDto): Promise<{ eventId: string; status: 'queued' }> {
    return this.notificationsService.queueNotification(dto);
  }
}
