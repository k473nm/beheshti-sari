# Django backend

This folder contains the Django API and admin for the Beheshti Sari school website.

## Local development

1. Create and activate a virtual environment.
2. Install dependencies: `pip install -r requirements.txt`
3. Copy `.env.example` to `.env` and set a unique `DJANGO_SECRET_KEY`.
4. Run migrations: `python manage.py migrate`
5. Create an administrator: `python manage.py createsuperuser`
6. Start the server: `python manage.py runserver`

Admin: `/admin/`

### Import the current site content

The static site keeps its content in `data/*.json`. Copy it into the database with:

```
python manage.py load_site_data
```

Each item is updated by its `id`, so running the command again does not create duplicates.
Use `--data-dir` to read the JSON files from another folder.

## Public API

All endpoints are read-only, answer JSON and need no login.
Field names match the JSON files of the static site, so the frontend can switch its data source
without changing the pages.

| Endpoint | Content |
| --- | --- |
| `GET /api/news/` | Published news |
| `GET /api/news/<id>/` | One published news item |
| `GET /api/honors/` | Published honors |
| `GET /api/honors/<id>/` | One published honor |
| `GET /api/calendar/` | Calendar events (`endDate`, `type`) |
| `GET /api/downloads/` | Published files |
| `GET /api/downloads/<id>/` | One published file |
| `POST /api/downloads/<id>/hit/` | Count one download of a published file |
| `GET /api/channels/` | Announcement channels |
| `GET /api/gallery/` | Published gallery items |
| `GET /api/gallery/<id>/` | One published gallery item |
| `GET /api/stats/` | Number of published items and total downloads |
| `GET /api/search/?q=...` | Search in news, honors, downloads and calendar |
| `POST /api/contact/` | Send a contact message |
| `GET /health/` | Service and database health check |

### List parameters

- `q=عبارت` — search in the list (two characters or more).
  Persian and Arabic forms of `ی`/`ي` and `ک`/`ك`, and space/نیم‌فاصله, match each other.
- Filters: `category`, `year` (honors), `type` (calendar), `media_type` (gallery).
- `limit` and `offset` — return a page of the list (`limit` is at most 100).

List responses send `ETag` and `Cache-Control: public, max-age=60, stale-while-revalidate=600`.
A request with `If-None-Match` gets `304 Not Modified` when nothing changed.

### Contact form

`POST /api/contact/` needs `name`, `message` (10 to 2000 characters) and at least one of
`phone` or `email`. Persian digits and spaces in the phone number are cleaned before saving.
Bots that fill the hidden `website` field get a normal answer, but nothing is saved.
The endpoint is limited to 5 messages per hour for each visitor.

Messages are only readable in the admin panel. Content changes are made after an authenticated
administrator signs in to Django Admin. The admin checks Jalali dates (`1405/09/04`),
the event end date and the Jalali year (1300 to 1500).

## Tests

```
python manage.py test
```

## Deployment notes

GitHub Pages remains the static frontend. Deploy this Django application separately as a Python web service.
Set secrets and allowed hosts in the hosting provider's environment settings; never commit a real secret key.
The free Render web service sleeps after 15 minutes without traffic. Its free Postgres database expires after 30 days, so it is suitable for testing, not as the permanent database for school records.
