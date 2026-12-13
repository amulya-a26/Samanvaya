# SAMANVAYA
### From Ideas to Execution.

Project collaboration and intelligent brief management platform.

## Frontend
Next.js 16, React, TypeScript, Tailwind CSS, Framer Motion and Lucide React.

## Project structure
- src/app - Frontend pages and API routes
- src/components - Reusable frontend components
- src/ai - AI analysis integration
- src/lib - Validation and brief-generation utilities
- src/types - Shared data contracts
- backend - Python backend and ML model files
- ml - ML documentation
- docs - Project documentation

## Run frontend
npm install
npm run dev

## Validation tests
npm run test:validation

## Environment
Copy .env.example to .env.local and configure the required keys.
Never commit real API keys.

Some frontend modules still use demonstration data. Backend integration
and production authentication must be tested before deployment.
