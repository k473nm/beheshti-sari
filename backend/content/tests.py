import json
import tempfile
import unittest
from io import StringIO
from pathlib import Path

from django.conf import settings
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.core.management import call_command
from django.test import SimpleTestCase
from rest_framework.test import APITestCase

from .models import CalendarEvent, ContactMessage, Download, GalleryItem, Honor, News
from .validators import normalize_jalali_date


class JalaliDateTests(SimpleTestCase):
    def test_valid_dates_are_normalized(self):
        self.assertEqual(normalize_jalali_date("1405/9/4"), "1405/09/04")
        self.assertEqual(normalize_jalali_date("۱۴۰۵/۰۹/۰۴"), "1405/09/04")
        self.assertEqual(normalize_jalali_date("1405-10-30"), "1405/10/30")

    def test_invalid_dates_are_rejected(self):
        for value in ("1405/13/01", "1405/07/31", "1405/00/10", "12/01/01", "دیروز", ""):
            self.assertIsNone(normalize_jalali_date(value), value)


class PublicApiTests(APITestCase):
    def setUp(self):
        cache.clear()  # request limits are stored in the cache

    def test_only_published_news_is_listed(self):
        News.objects.create(title="visible", summary="a")
        News.objects.create(title="draft", summary="b", is_published=False)
        titles = [item["title"] for item in self.client.get("/api/news/").json()]
        self.assertEqual(titles, ["visible"])

    def test_news_detail_hides_drafts(self):
        visible = News.objects.create(title="visible", summary="a")
        draft = News.objects.create(title="draft", summary="b", is_published=False)
        response = self.client.get(f"/api/news/{visible.id}/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["title"], "visible")
        self.assertEqual(self.client.get(f"/api/news/{draft.id}/").status_code, 404)

    def test_news_list_filters_by_category_and_supports_limit(self):
        News.objects.create(title="one", summary="a", category="announcement")
        News.objects.create(title="two", summary="b", category="sports")
        News.objects.create(title="three", summary="c", category="sports")
        sports = self.client.get("/api/news/?category=sports").json()
        self.assertEqual({item["title"] for item in sports}, {"two", "three"})
        page = self.client.get("/api/news/?limit=1&offset=1").json()
        self.assertEqual(len(page), 1)
        # category comes from the site's data/news.json
        self.assertIn("category", self.client.get("/api/news/").json()[0])

    def test_calendar_uses_site_field_names(self):
        CalendarEvent.objects.create(title="امتحان", date="1405/10/01", end_date="1405/10/30", type="exam")
        item = self.client.get("/api/calendar/").json()[0]
        self.assertEqual(item["endDate"], "1405/10/30")
        self.assertEqual(item["type"], "exam")
        self.assertEqual([i["id"] for i in self.client.get("/api/calendar/?type=exam").json()], [item["id"]])
        self.assertEqual(self.client.get("/api/calendar/?type=holiday").json(), [])

    def test_honors_filter_by_year_and_category(self):
        Honor.objects.create(title="الف", category="olympiad", year=1405)
        Honor.objects.create(title="ب", category="konkoor", year=1404)
        self.assertEqual(len(self.client.get("/api/honors/?year=1405").json()), 1)
        self.assertEqual(len(self.client.get("/api/honors/?category=konkoor").json()), 1)
        self.assertEqual(self.client.get("/api/honors/?year=abc").json(), [])

    def test_list_has_cache_headers_and_etag(self):
        News.objects.create(title="visible", summary="a")
        response = self.client.get("/api/news/")
        self.assertIn("public", response["Cache-Control"])
        etag = response["ETag"]
        self.assertTrue(etag)
        again = self.client.get("/api/news/", HTTP_IF_NONE_MATCH=etag)
        self.assertEqual(again.status_code, 304)
        self.assertEqual(again["ETag"], etag)

    def test_search_is_persian_friendly(self):
        News.objects.create(title="برنامهٔ امتحانات نوبت اول", summary="x")
        News.objects.create(title="خبر دیگر", summary="در متن دربارهٔ علمی نوشته شده")
        self.assertEqual(len(self.client.get("/api/search/?q=امتحانات").json()["news"]), 1)
        self.assertEqual(len(self.client.get("/api/search/?q=علمي").json()["news"]), 1)
        self.assertEqual(len(self.client.get("/api/search/?q=علمی").json()["news"]), 1)
        # half-space and space are treated the same
        CalendarEvent.objects.create(title="تعطیلی زمستاني", date="1405/12/01")
        self.assertEqual(len(self.client.get("/api/search/?q=زمستانی").json()["calendar"]), 1)

    def test_search_needs_two_characters(self):
        News.objects.create(title="مسابقهٔ علمی", summary="x")
        self.assertEqual(self.client.get("/api/search/?q=م").json()["news"], [])
        self.assertEqual(len(self.client.get("/api/search/?q=مسابقه").json()["news"]), 1)

    def test_search_escapes_regex_characters(self):
        News.objects.create(title="خبر (ویژه)", summary="x")
        self.assertEqual(len(self.client.get("/api/search/?q=(ویژه)").json()["news"]), 1)
        self.assertEqual(self.client.get("/api/search/?q=.*").json()["total"], 0)

    def test_stats_counts_only_published_items(self):
        News.objects.create(title="a", summary="a")
        News.objects.create(title="b", summary="b", is_published=False)
        GalleryItem.objects.create(title="g", image="images/a.jpg")
        Download.objects.create(title="f", file="downloads/a.pdf", download_count=3)
        data = self.client.get("/api/stats/").json()
        self.assertEqual(data["news"], 1)
        self.assertEqual(data["gallery"], 1)
        self.assertEqual(data["downloads"], 1)
        self.assertEqual(data["total_downloads"], 3)

    def test_health_reports_database(self):
        response = self.client.get("/health/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok", "database": "ok"})

    def test_contact_saves_a_valid_message(self):
        response = self.client.post("/api/contact/", {"name": "علی", "phone": "09120000000", "message": "سلام، یک سؤال دارم."})
        self.assertEqual(response.status_code, 201)
        self.assertEqual(ContactMessage.objects.count(), 1)

    def test_contact_normalizes_phone_and_name(self):
        response = self.client.post("/api/contact/", {"name": "  علی   رضایی ", "phone": "۰۹۱۲ ۳۴۵-۶۷۸۹", "message": "سلام، یک سؤال دارم."})
        self.assertEqual(response.status_code, 201)
        message = ContactMessage.objects.get()
        self.assertEqual(message.phone, "09123456789")
        self.assertEqual(message.name, "علی رضایی")

    def test_contact_rejects_bad_phone(self):
        response = self.client.post("/api/contact/", {"name": "علی", "phone": "تلفن من", "message": "سلام، یک سؤال دارم."})
        self.assertEqual(response.status_code, 400)
        self.assertEqual(ContactMessage.objects.count(), 0)

    def test_contact_needs_phone_or_email(self):
        response = self.client.post("/api/contact/", {"name": "علی", "message": "پیام کامل بدون راه تماس"})
        self.assertEqual(response.status_code, 400)

    def test_contact_ignores_bots(self):
        response = self.client.post("/api/contact/", {"name": "bot", "email": "a@b.com", "message": "spam spam spam spam", "website": "http://spam"})
        self.assertEqual(response.status_code, 201)
        self.assertEqual(ContactMessage.objects.count(), 0)

    def test_contact_is_rate_limited(self):
        data = {"name": "علی", "phone": "0912", "message": "پیام آزمایشی بلند"}
        codes = [self.client.post("/api/contact/", data).status_code for _ in range(7)]
        self.assertIn(429, codes)

    def test_download_counter(self):
        item = Download.objects.create(title="file", file="downloads/a.pdf")
        self.assertEqual(self.client.post(f"/api/downloads/{item.id}/hit/").status_code, 200)
        item.refresh_from_db()
        self.assertEqual(item.download_count, 1)
        self.assertEqual(item.ext, "pdf")
        self.assertEqual(self.client.post("/api/downloads/9999/hit/").status_code, 404)

    def test_download_counter_ignores_unpublished_file(self):
        item = Download.objects.create(title="hidden", file="downloads/a.pdf", is_published=False)
        self.assertEqual(self.client.post(f"/api/downloads/{item.id}/hit/").status_code, 404)

    def test_gallery_detail_hides_unpublished(self):
        item = GalleryItem.objects.create(title="g", image="images/a.jpg", date="۱۴۰۵/۹/۴")
        response = self.client.get(f"/api/gallery/{item.id}/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["image"], "images/a.jpg")
        hidden = GalleryItem.objects.create(title="h", image="images/b.jpg", is_published=False)
        self.assertEqual(self.client.get(f"/api/gallery/{hidden.id}/").status_code, 404)


class ModelValidationTests(SimpleTestCase):
    def test_event_date_range_is_checked(self):
        event = CalendarEvent(title="x", date="۱۴۰۵/۹/۴", end_date="1405/09/10")
        event.full_clean()
        self.assertEqual(event.date, "1405/09/04")
        with self.assertRaises(ValidationError):
            CalendarEvent(title="x", date="1405/10/30", end_date="1405/10/01").full_clean()
        with self.assertRaises(ValidationError):
            CalendarEvent(title="x", date="1405/13/01").full_clean()

    def test_honor_year_must_be_a_jalali_year(self):
        Honor(title="x", category="olympiad", year=1405).full_clean()
        with self.assertRaises(ValidationError):
            Honor(title="x", category="olympiad", year=1200).full_clean()


class LoadSiteDataTests(APITestCase):
    def setUp(self):
        cache.clear()

    def test_import_is_idempotent_and_keeps_site_keys(self):
        with tempfile.TemporaryDirectory() as folder:
            Path(folder, "news.json").write_text(json.dumps([
                {"id": 13, "title": "خبر", "date": "۱۴۰۵/۱۰/۰۱", "category": "announcement", "summary": "خلاصه", "body": "متن", "image": "images/news/a.jpg"},
            ], ensure_ascii=False), encoding="utf-8")
            Path(folder, "events.json").write_text(json.dumps([
                {"id": 1, "title": "امتحان", "type": "exam", "date": "1405/10/01", "endDate": "1405/10/30"},
            ], ensure_ascii=False), encoding="utf-8")
            Path(folder, "downloads.json").write_text(json.dumps([
                {"id": 4, "title": "منابع", "category": "resources", "file": "downloads/a.pdf", "ext": "pdf", "size": 1234},
            ], ensure_ascii=False), encoding="utf-8")
            call_command("load_site_data", data_dir=folder, stdout=StringIO())
            call_command("load_site_data", data_dir=folder, stdout=StringIO())

        self.assertEqual(News.objects.count(), 1)
        self.assertEqual(News.objects.get().category, "announcement")
        event = self.client.get("/api/calendar/").json()[0]
        self.assertEqual(event["endDate"], "1405/10/30")
        self.assertEqual(Download.objects.get().size, 1234)

    @unittest.skipUnless((Path(settings.BASE_DIR).parent / "data").is_dir(), "site data folder not found")
    def test_site_data_folder_loads(self):
        folder = Path(settings.BASE_DIR).parent / "data"
        call_command("load_site_data", data_dir=str(folder), stdout=StringIO())
        for name, model in (("news", News), ("events", CalendarEvent), ("gallery", GalleryItem)):
            expected = len(json.loads((folder / f"{name}.json").read_text(encoding="utf-8")))
            self.assertEqual(model.objects.count(), expected, name)
