import type { DataSource } from './interface.js';
import { MockDataSource } from './mock.source.js';

export class DataSourceFactory {
  private readonly sources = new Map<string, DataSource>();

  register(source: DataSource): void {
    this.sources.set(source.name, source);
  }

  get(name: string): DataSource {
    const source = this.sources.get(name);
    if (!source) {
      throw new Error(`Data source ${name} is not registered`);
    }
    return source;
  }
}

export function createDataSourceFactory(): DataSourceFactory {
  const factory = new DataSourceFactory();
  factory.register(new MockDataSource());
  return factory;
}

