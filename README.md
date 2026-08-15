# SafeTip

Anonymous Drug Intelligence Portal with encrypted citizen tip intake and officer-side actionability prioritization.

## Stack

- Frontend: React + Vite + Tailwind
- Backend: Node.js + Express
- Database: PostgreSQL
- Crypto: AES-256-GCM and SHA-256 + pepper
- Similarity: TF-IDF cosine similarity
- Auth: JWT for officer dashboard

## Project Structure

- `client` React citizen portal and officer dashboard
- `server` Express API and scoring/encryption pipeline
- `db/schema.sql` PostgreSQL schema

## Quick Start

1. Copy env template:
   - `cp .env.example .env`
2. Install dependencies:
   - `npm install`
3. Start PostgreSQL and create database named `safetip`.
4. Seed default officer and initialize schema:
   - `npm run seed -w server`
5. Run both apps:
   - `npm run dev`

Frontend: `http://localhost:5173`
Backend: `http://localhost:4000`

## Default Officer

- Email: `officer@safetip.gov.in`
- Password: `Officer@123`

Override these via `.env`.

## Core API

- `GET /api/tips/token` generate anonymous token
- `POST /api/tips/submit` submit encrypted tip
- `POST /api/auth/login` officer login
- `GET /api/tips/dashboard` officer tip feed (JWT)
- `PATCH /api/tips/:id/outcome` outcome update (JWT)

## Security and Anonymity Design

- Citizen raw token is only kept in browser storage.
- Server stores only `token_hash = SHA256(token + pepper)`.
- No identity fields (name, phone, IP) are persisted.
- Tip text is encrypted with AES-256-GCM using random IV per tip.
- GCM auth tag prevents silent ciphertext tampering.

## Intelligence Prioritization

- Duplicate and suspicious detection:
  - Similarity `> 0.85` duplicate
  - Similarity `> 0.70` suspicious
- Hourly anti-flood limit:
  - Max 5 submissions/token/hour
- Actionability score:
  - Positive features: detail length, location, substance, timing, vehicle/person specificity
  - Penalties: duplicates, high-frequency submission, short vague content, flagged token
  - Reliability feedback: confirmed/false outcomes influence future weighting

## Notes

- This system prioritizes investigational actionability, not truth determination.
- Officers remain the final decision-makers for enforcement action.
# SafeTip
