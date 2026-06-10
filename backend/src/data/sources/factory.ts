import type { DataSource } from './interface.js';
import { MockDataSource } from './mock.source.js';
import { PostgresDataSource } from './postgres.source.js';
import { env } from '../../config/env.js';
import { AppError } from '../../errors/appError.js';

export class DataSourceFactory {
  private readonly sources = new Map<string, DataSource>();

  register(source: DataSource): void {
    this.sources.set(source.name, source);
  }

  get(name: string): DataSource {
    let source = this.sources.get(name);
    if (!source && name === 'postgres' && env.DATABASE_URL) {
      source = new PostgresDataSource(env.DATABASE_URL);
      this.register(source);
    }

    if (!source) {
      throw new AppError(
        'DATA_SOURCE_UNAVAILABLE',
        `Data source ${name} is not available in the current environment`,
        400
      );
    }
    return source;
  }
}

export function createDataSourceFactory(): DataSourceFactory {
  const factory = new DataSourceFactory();
  factory.register(new MockDataSource());
  return factory;
}

const dataSourceFactory = createDataSourceFactory();

export function getDataSource(name = env.DATA_SOURCE): DataSource {
  return dataSourceFactory.get(name);
}
