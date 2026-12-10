# SAMANVAYA API Contract

This document is the shared integration reference for frontend,
backend and ML contributors.

Before implementation, agree on:
- Endpoint paths and HTTP methods
- Request and response JSON schemas
- Authentication requirements
- Error response format
- File upload limits and formats
- ML job status and result formats

The frontend should communicate with services through the
shared API integration layer in `src/lib/api/`.

Do not assume an endpoint exists until the backend team documents
and implements it.
