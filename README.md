# Electronics Accessories Store

Cross-application REST API integration (Team Project IT).

- **Student:** Sudenaz Çetinkaya, **79730**
- **Partner:** Salih Efe Öztürk, **79732**
- **My application:** https://naz79730.github.io/cross-app-store/
- **Partner's application:** https://vistula-team-project-79732.github.io/cross-app-store/
- **Partner's repository:** https://github.com/vistula-team-project-79732/cross-app-store

## Description

A web store of electronics accessories with its own database and REST API. The page shows two
separate sections: **Our products** (from my database) and **External supplier products** (from the
partner's REST API, called by my backend). If the partner is unavailable, my own products keep working.

Technology: HTML, CSS and JavaScript (GitHub Pages), a Supabase Edge Function written in TypeScript,
and PostgreSQL.

## Architecture

```mermaid
flowchart LR
  A[My web page<br/>GitHub Pages] -->|REST| B[My API<br/>Edge Function]
  B --> C[(My database)]
  B -->|GET /products| E[Partner API]
  E --> F[(Partner database)]
  D[Partner web page] -->|REST| E
  E -->|GET /products| B
```

Neither application accesses the other's database.

## REST API

Base URL: `https://lnpelkltujvwxmfanout.supabase.co/functions/v1/api`

| Method | Path | Result |
|---|---|---|
| GET | `/products` | 200, list of my products |
| GET | `/products/{id}` | 200, 404 |
| POST | `/products` | 201, 400 |
| PUT | `/products/{id}` | 200, 400, 404 |
| DELETE | `/products/{id}` | 204, 404 |
| GET | `/external` | 200, the partner's products |

Request:

```bash
curl -X POST https://lnpelkltujvwxmfanout.supabase.co/functions/v1/api/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Webcam","description":"1080p USB webcam","price":99.90,"category":"Peripherals"}'
```

Response (201):

```json
{"id":6,"name":"Webcam","description":"1080p USB webcam","price":99.9,"category":"Peripherals","updatedAt":"2026-12-22T10:00:00+00:00"}
```

`GET /external` answers `{"available": true, "source": "...", "items": [...]}`, or
`{"available": false, "source": "...", "items": []}` when the partner does not answer within 5 seconds.

## Run locally

1. Create a Supabase project and run `database.sql` in the SQL editor.
2. Deploy `supabase/functions/api/index.ts` as an Edge Function named `api` with "Verify JWT" turned off.
   The partner address can be changed with the `PARTNER_API_URL` secret.
3. Put your function address in `config.json`.
4. Run `python3 -m http.server 8000` and open http://localhost:8000.

## Screenshots

My application: **Our products** (my database) and **External supplier products** (partner's API) on the same page.

![My application with local and external data](docs/local-and-external.png)

The partner's application showing its own books and my products, which proves the integration works in both directions.

![Partner application with my products](docs/partner-app.png)
