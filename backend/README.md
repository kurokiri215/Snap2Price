# Backend

Node.js + TypeScript + Express backend for the AI product recognition and price comparison assistant.

## Scripts

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
```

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

