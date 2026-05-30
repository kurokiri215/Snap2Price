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

The backend can run without PostgreSQL or Redis for the current demo because it reads `../data/mock_products.json`.

Minimal production environment:

```env
NODE_ENV=production
PORT=3000
API_PREFIX=/api/v1
AI_PROVIDER=mock
```

Docker builds from the repository root:

```bash
docker build -f backend/Dockerfile -t ai-shopping-backend .
docker run -p 3000:3000 ai-shopping-backend
```
