# Twilio IVR System

A NestJS-based IVR (Interactive Voice Response) system for handling inbound calls with call forwarding and voicemail capabilities.
Demo Video: https://www.loom.com/share/5fc05741310848c2b6e74c2ab4bbf28b

## Features

- **Interactive Menu**: Callers hear a greeting and choose an option
  - **Press 1** → Forward call to configured number
  - **Press 2** → Leave a voicemail (recorded and stored)
- **Call Logging**: All calls tracked in PostgreSQL database
- **Twilio Signature Validation**: Secure webhook endpoints
- **Swagger API Docs**: Interactive API documentation

## Tech Stack

- **NestJS** - Node.js framework
- **Prisma v7** - Database ORM with PostgreSQL
- **Twilio** - Voice API & TwiML
- **Zod** - Request validation
- **TypeScript** - Type safety

## Quick Start

```bash
# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate deploy

# Start development server
npm run start:dev
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `TWILIO_ACCOUNT_SID` | Twilio Account SID |
| `TWILIO_AUTH_TOKEN` | Twilio Auth Token |
| `FORWARD_TO_NUMBER` | Phone number to forward calls to |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/twilio/voice` | Incoming call webhook |
| POST | `/twilio/gather` | Handle digit input |
| POST | `/twilio/recording` | Recording complete callback |
| POST | `/twilio/status` | Call status updates |
| GET | `/calls` | List all calls |
| GET | `/api` | Swagger documentation |

## Deployment

Configured for Render/Heroku with:
- `npm run build` - Generates Prisma client & compiles TypeScript
- `npm run start:prod` - Runs compiled application
