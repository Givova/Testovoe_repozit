import { FormEvent, useEffect, useState } from 'react';

type QueueResponse = {
  eventId: string;
  status: 'queued';
};

type ProducerStats = {
  queued: number;
  failed: number;
  lastEventId: string | null;
  lastQueuedAt: string | null;
  startedAt: string;
};

type RequestState = 'idle' | 'sending' | 'success' | 'error';

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export function App() {
  const [message, setMessage] = useState('Тестовое уведомление из React');
  const [chatId, setChatId] = useState('');
  const [requestState, setRequestState] = useState<RequestState>('idle');
  const [response, setResponse] = useState<QueueResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<ProducerStats | null>(null);

  useEffect(() => {
    void loadStats();

    const intervalId = window.setInterval(() => {
      void loadStats();
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, []);

  const totalAttempts = (stats?.queued ?? 0) + (stats?.failed ?? 0);
  const successRate = totalAttempts > 0 ? Math.round(((stats?.queued ?? 0) / totalAttempts) * 100) : 100;

  async function loadStats() {
    try {
      const result = await fetch(`${apiUrl}/notifications/stats`);
      if (!result.ok) {
        return;
      }

      setStats((await result.json()) as ProducerStats);
    } catch {
      // Metrics are helpful for the dashboard, but notification sending should not depend on them.
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequestState('sending');
    setError(null);
    setResponse(null);

    try {
      const result = await fetch(`${apiUrl}/notifications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message,
          chatId: chatId.trim() || undefined,
        }),
      });

      const body = await result.json();

      if (!result.ok) {
        throw new Error(Array.isArray(body.message) ? body.message.join(', ') : body.message || 'Request failed');
      }

      setResponse(body as QueueResponse);
      setRequestState('success');
      await loadStats();
    } catch (requestError) {
      setRequestState('error');
      setError(requestError instanceof Error ? requestError.message : 'Unknown error');
    }
  }

  return (
    <main className="page">
      <section className="layout">
        <form className="card form" onSubmit={handleSubmit}>
          <div className="sectionTitle">
            <h2>Отправить сообщение</h2>
          </div>

          <label>
            Сообщение
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={5}
              maxLength={4096}
              placeholder="Введите текст уведомления"
              required
            />
          </label>

          <label>
            Chat ID
            <input
              value={chatId}
              onChange={(event) => setChatId(event.target.value)}
              placeholder="Можно оставить пустым, тогда возьмется .env"
            />
          </label>

          <button disabled={requestState === 'sending'} type="submit">
            {requestState === 'sending' ? 'Отправляем...' : 'Отправить в Telegram'}
          </button>

          {response && (
            <div className="result success">
              <span>Событие поставлено в очередь</span>
              <code>{response.eventId}</code>
            </div>
          )}

          {error && (
            <div className="result error">
              <span>Ошибка отправки</span>
              <code>{error}</code>
            </div>
          )}
        </form>

        <aside className="card metrics">
          <div className="sectionTitle">
            <h2>Метрики Producer</h2>
          </div>

          <div className="metricGrid">
            <Metric label="Событий в очереди" value={stats?.queued ?? 0} hint="Успешно опубликованы в RabbitMQ" />
            <Metric label="Ошибок публикации" value={stats?.failed ?? 0} hint="RabbitMQ не подтвердил отправку" />
            <Metric label="Успешность" value={`${successRate}%`} hint="Queued / все попытки" />
            <Metric label="Uptime API" value={formatDuration(stats?.startedAt)} hint="С момента старта Producer" />
          </div>

          <div className="metaList">
            <div>
              <span>Последнее событие</span>
              <code title={stats?.lastEventId || undefined}>{shortEventId(stats?.lastEventId)}</code>
            </div>
            <div>
              <span>Последняя публикация</span>
              <code>{formatDate(stats?.lastQueuedAt)}</code>
            </div>
            <div>
              <span>Producer запущен</span>
              <code>{formatDate(stats?.startedAt)}</code>
            </div>
          </div>

          <button className="secondary" type="button" onClick={() => void loadStats()}>
            Обновить метрики
          </button>
        </aside>
      </section>

      <section className="card compact-card">
        <div className="sectionTitle">
          <h2>Доступные сервисы</h2>
        </div>
        <div className="links-list">
          <a href={`${apiUrl}/api/docs`} target="_blank" rel="noreferrer">
            <span>
              <strong>Swagger API</strong>
              <code>{apiUrl}/api/docs</code>
            </span>
            <b>Открыть</b>
          </a>
          <a href="http://localhost:15673" target="_blank" rel="noreferrer">
            <span>
              <strong>RabbitMQ UI</strong>
              <code>http://localhost:15673</code>
            </span>
            <b>Открыть</b>
          </a>
          <a href="http://localhost:8080" target="_blank" rel="noreferrer">
            <span>
              <strong>Frontend</strong>
              <code>http://localhost:8080</code>
            </span>
            <b>Открыть</b>
          </a>
        </div>
      </section>
    </main>
  );
}

function Metric({ label, value, hint }: { label: string; value: number | string; hint: string }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{hint}</small>
    </div>
  );
}

function formatDate(value: string | null | undefined) {
  if (!value) {
    return 'not yet';
  }

  return new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(new Date(value));
}

function formatDuration(startedAt: string | null | undefined) {
  if (!startedAt) {
    return '0м';
  }

  const diffMs = Date.now() - new Date(startedAt).getTime();
  const minutes = Math.max(0, Math.floor(diffMs / 60000));
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}ч ${minutes % 60}м`;
  }

  return `${minutes}м`;
}

function shortEventId(eventId: string | null | undefined) {
  if (!eventId) {
    return 'not yet';
  }

  return `${eventId.slice(0, 8)}...${eventId.slice(-6)}`;
}
