import { Socket } from 'node:net';

type RedisValue = string | number | null | RedisValue[];

type RedisConnectionOptions = {
  host: string;
  port: number;
  password?: string;
  database?: number;
  timeoutMs: number;
};

export class RedisRespClient {
  private readonly options: RedisConnectionOptions;

  constructor(redisUrl: string, timeoutMs = 2000) {
    this.options = parseRedisUrl(redisUrl, timeoutMs);
  }

  async command(command: string, ...args: Array<string | number>): Promise<RedisValue> {
    const socket = await this.connect();

    try {
      if (this.options.password) {
        await sendCommand(socket, ['AUTH', this.options.password], this.options.timeoutMs);
      }

      if (this.options.database !== undefined) {
        await sendCommand(socket, ['SELECT', this.options.database], this.options.timeoutMs);
      }

      return await sendCommand(socket, [command, ...args], this.options.timeoutMs);
    } finally {
      socket.end();
    }
  }

  private connect(): Promise<Socket> {
    return new Promise((resolve, reject) => {
      const socket = new Socket();
      const timer = setTimeout(() => {
        socket.destroy();
        reject(new Error('Redis connection timed out'));
      }, this.options.timeoutMs);

      socket.once('error', (error) => {
        clearTimeout(timer);
        reject(error);
      });
      socket.connect(this.options.port, this.options.host, () => {
        clearTimeout(timer);
        resolve(socket);
      });
    });
  }
}

function parseRedisUrl(redisUrl: string, timeoutMs: number): RedisConnectionOptions {
  const parsed = new URL(redisUrl);
  if (parsed.protocol !== 'redis:') {
    throw new Error('Only redis:// URLs are supported for REQUEST_GUARD_STORE=redis');
  }

  const databaseText = parsed.pathname.replace('/', '');
  return {
    host: parsed.hostname || '127.0.0.1',
    port: parsed.port ? Number(parsed.port) : 6379,
    password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
    database: databaseText ? Number(databaseText) : undefined,
    timeoutMs
  };
}

function sendCommand(socket: Socket, parts: Array<string | number>, timeoutMs: number): Promise<RedisValue> {
  return new Promise((resolve, reject) => {
    let buffer = Buffer.alloc(0);
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error(`Redis command ${parts[0]} timed out`));
    }, timeoutMs);

    const onData = (chunk: Buffer) => {
      buffer = Buffer.concat([buffer, chunk]);
      try {
        const [value, offset] = parseValue(buffer, 0);
        if (offset <= buffer.length) {
          cleanup();
          resolve(value);
        }
      } catch (error) {
        if (error instanceof IncompleteRedisResponseError) {
          return;
        }
        cleanup();
        reject(error);
      }
    };

    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };

    const cleanup = () => {
      clearTimeout(timer);
      socket.off('data', onData);
      socket.off('error', onError);
    };

    socket.on('data', onData);
    socket.once('error', onError);
    socket.write(serializeCommand(parts));
  });
}

function serializeCommand(parts: Array<string | number>): string {
  return `*${parts.length}\r\n${parts
    .map((part) => {
      const value = String(part);
      return `$${Buffer.byteLength(value)}\r\n${value}\r\n`;
    })
    .join('')}`;
}

function parseValue(buffer: Buffer, offset: number): [RedisValue, number] {
  if (offset >= buffer.length) throw new IncompleteRedisResponseError();

  const prefix = String.fromCharCode(buffer[offset]);
  const lineEnd = buffer.indexOf('\r\n', offset);
  if (lineEnd === -1) throw new IncompleteRedisResponseError();
  const line = buffer.toString('utf8', offset + 1, lineEnd);
  const bodyOffset = lineEnd + 2;

  if (prefix === '+') return [line, bodyOffset];
  if (prefix === '-') throw new Error(`Redis error: ${line}`);
  if (prefix === ':') return [Number(line), bodyOffset];

  if (prefix === '$') {
    const length = Number(line);
    if (length === -1) return [null, bodyOffset];
    const end = bodyOffset + length;
    if (buffer.length < end + 2) throw new IncompleteRedisResponseError();
    return [buffer.toString('utf8', bodyOffset, end), end + 2];
  }

  if (prefix === '*') {
    const length = Number(line);
    if (length === -1) return [null, bodyOffset];
    const values: RedisValue[] = [];
    let nextOffset = bodyOffset;
    for (let index = 0; index < length; index += 1) {
      const [value, parsedOffset] = parseValue(buffer, nextOffset);
      values.push(value);
      nextOffset = parsedOffset;
    }
    return [values, nextOffset];
  }

  throw new Error(`Unsupported Redis response prefix: ${prefix}`);
}

class IncompleteRedisResponseError extends Error {}
