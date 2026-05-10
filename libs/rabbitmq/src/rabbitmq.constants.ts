export const RABBITMQ_TOPOLOGY = 'RABBITMQ_TOPOLOGY';

export interface RabbitTopology {
  exchange: string;
  queue: string;
  routingKey: string;
  retryExchange: string;
  retryQueue: string;
  dlx: string;
  dlq: string;
}
