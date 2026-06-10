# Backend

Node.js + TypeScript + Express backend for the AI product recognition and price comparison assistant.

## Scripts

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
npm start
```

`npm start` runs the compiled production entry at `dist/src/index.js`.

## Health Check

```bash
GET /api/v1/health
```

Expected response:

```json
{
  "success": true,
  "data": {
    "status": "ok"
  }
}
```

## Deployment

The backend can run without PostgreSQL or Redis for quick demos because it defaults to `DATA_SOURCE=mock` and `REQUEST_GUARD_STORE=memory`.

Minimal production environment:

```env
NODE_ENV=production
PORT=3000
API_PREFIX=/api/v1
DATA_SOURCE=mock
AI_PROVIDER=mock
```

## Request Protection

Single-process local runs use in-memory request guards by default:

```env
REQUEST_GUARD_STORE=memory
RATE_LIMIT_RECOGNITION_PER_WINDOW=10
RATE_LIMIT_DEFAULT_PER_WINDOW=30
MAX_CONCURRENT_REQUESTS=64
```

For multi-instance production runs, switch the guards to Redis:

```env
REQUEST_GUARD_STORE=redis
REDIS_URL=redis://localhost:6379
REQUEST_GUARD_REDIS_PREFIX=ai-byte-class
```

## Production Data Schema

PostgreSQL table and index DDL lives at:

```text
backend/sql/001_product_schema.sql
```

Import the demo products into PostgreSQL:

```bash
npm run db:import:mock
```

Switch to PostgreSQL:

```env
DATA_SOURCE=postgres
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/product_ai
```

Requests can also choose a data source per call with `runtime.dataSource`.
