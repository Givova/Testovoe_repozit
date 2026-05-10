import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosError } from 'axios';

@Injectable()
export class TelegramService {
  private readonly logger = new Logger(TelegramService.name);

  constructor(private readonly config: ConfigService) {}

  async sendMessage(chatId: string | undefined, text: string): Promise<void> {
    const token = this.config.get<string>('TELEGRAM_BOT_TOKEN');
    const targetChatId = chatId || this.config.get<string>('TELEGRAM_DEFAULT_CHAT_ID');

    if (!token || token === 'put-your-bot-token-here') {
      this.logger.warn('Telegram token is not configured, message was skipped');
      return;
    }

    if (!targetChatId) {
      throw new ServiceUnavailableException('Telegram chat id is not configured');
    }

    const url = `https://api.telegram.org/bot${token}/sendMessage`;

    try {
      await axios.post(url, {
        chat_id: targetChatId,
        text,
      });
      this.logger.log('Telegram message sent');
    } catch (error) {
      this.logger.error(`Telegram API request failed: ${this.describeError(error)}`);
      throw new ServiceUnavailableException('Telegram API is not available');
    }
  }

  private describeError(error: unknown): string {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      const status = axiosError.response?.status;
      const code = axiosError.code;

      return [status ? `status=${status}` : undefined, code ? `code=${code}` : undefined, axiosError.message]
        .filter(Boolean)
        .join(', ');
    }

    return error instanceof Error ? error.message : 'unknown error';
  }
}
