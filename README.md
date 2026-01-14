# Organic

A web application for managing organizational charts and relationships.

## Local Development

### Prerequisites

- Node.js (v18+)
- npm

### Setup

1. Install dependencies for the API:
   ```bash
   cd api
   npm install
   ```

2. Install dependencies for the Web frontend:
   ```bash
   cd web
   npm install
   ```

3. Initialize the database:
   ```bash
   cd api
   npm run db:push
   npm run seed # Optional: Seeds initial data
   ```

### Running

1. Start the API (Cloudflare Workers):
   ```bash
   cd api
   npm run dev
   ```

2. Start the Web Frontend:
   ```bash
   cd web
   npm run dev
   ```

## Deployment

### API (Cloudflare Workers)

Deploy the API using Wrangler:

```bash
cd api
npm run deploy
```

### Web Frontend

Build the frontend for production:

```bash
cd web
npm run build
```

The output will be in `web/dist`.
