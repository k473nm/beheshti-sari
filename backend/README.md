# Django backend

This folder contains the Django API and admin for the Beheshti Sari school website.

## Local development

1. Create and activate a virtual environment.
2. Install dependencies: `pip install -r requirements.txt`
3. Copy `.env.example` to `.env` and set a unique `DJANGO_SECRET_KEY`.
4. Run migrations: `python manage.py makemigrations content` then `python manage.py migrate`
5. Create an administrator: `python manage.py createsuperuser`
6. Start the server: `python manage.py runserver`

Admin: `/admin/`

Read-only public API:
- `/api/news/`
- `/api/honors/`
- `/api/calendar/`
- `/api/downloads/`
- `/api/channels/`

The public API is read-only. Content changes are made after an authenticated administrator signs in to Django Admin.

## Deployment notes

GitHub Pages remains the static frontend. Deploy this Django application separately as a Python web service.
Set secrets and allowed hosts in the hosting provider's environment settings; never commit a real secret key.
The free Render web service sleeps after 15 minutes without traffic. Its free Postgres database expires after 30 days, so it is suitable for testing, not as the permanent database for school records.
