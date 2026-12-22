from django.core.cache import cache
from rest_framework.test import APITestCase
from .models import ContactMessage, Download, News

class PublicApiTests(APITestCase):
    def setUp(self):
        cache.clear()  # request limits are stored in the cache

    def test_only_published_news_is_listed(self):
        News.objects.create(title="visible", summary="a")
        News.objects.create(title="draft", summary="b", is_published=False)
        titles = [item["title"] for item in self.client.get("/api/news/").json()]
        self.assertEqual(titles, ["visible"])

    def test_contact_saves_a_valid_message(self):
        response = self.client.post("/api/contact/", {"name": "علی", "phone": "09120000000", "message": "سلام، یک سؤال دارم."})
        self.assertEqual(response.status_code, 201)
        self.assertEqual(ContactMessage.objects.count(), 1)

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

    def test_search_needs_two_characters(self):
        News.objects.create(title="مسابقهٔ علمی", summary="x")
        self.assertEqual(self.client.get("/api/search/?q=م").json()["news"], [])
        self.assertEqual(len(self.client.get("/api/search/?q=مسابقه").json()["news"]), 1)

    def test_download_counter(self):
        item = Download.objects.create(title="file", file="downloads/a.pdf")
        self.assertEqual(self.client.post(f"/api/downloads/{item.id}/hit/").status_code, 200)
        item.refresh_from_db()
        self.assertEqual(item.download_count, 1)
        self.assertEqual(self.client.post("/api/downloads/9999/hit/").status_code, 404)
