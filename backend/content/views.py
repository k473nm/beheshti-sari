import hashlib
import json
import re

from django.db import connection, models
from django.db.models import F, Q, Sum
from django.http import Http404, HttpResponseNotModified, JsonResponse
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .models import CalendarEvent, Channel, Download, GalleryItem, Honor, News
from .serializers import (
    CalendarEventSerializer, ChannelSerializer, ContactSerializer, DownloadSerializer,
    GallerySerializer, HonorSerializer, NewsSerializer,
)

# حروفی که در فارسی و عربی دو شکل دارند و باید یکی حساب شوند
PERSIAN_FOLD = {
    "ی": "[یي]", "ي": "[یي]",
    "ک": "[کك]", "ك": "[کك]",
    "ه": "[هة]", "ة": "[هة]",
}
CACHE_CONTROL = "public, max-age={seconds}, stale-while-revalidate=600"


def persian_pattern(term):
    """عبارت جست‌وجو را به الگوی regex تبدیل می‌کند تا «ي/ی»، «ك/ک» و نیم‌فاصله با هم یکی باشند."""
    pattern = []
    for char in term.strip():
        if char in PERSIAN_FOLD:
            pattern.append(PERSIAN_FOLD[char])
        elif char.isspace() or char == "\u200c":
            pattern.append(r"[\s\u200c]+")
        else:
            pattern.append(re.escape(char))
    return "".join(pattern)


def search_filter(fields, term):
    """فیلتر Q برای جست‌وجوی فارسی در چند فیلد؛ ورودی کاربر escape می‌شود."""
    pattern = persian_pattern(term)
    query = Q()
    if not pattern:
        return query
    for field in fields:
        query |= Q(**{f"{field}__iregex": pattern})
    return query


class CacheHeadersMixin:
    """هدرهای کش برای پاسخ‌های خواندنی عمومی."""
    cache_seconds = 60

    def cache_header(self):
        return CACHE_CONTROL.format(seconds=self.cache_seconds)


class PublicListView(CacheHeadersMixin, generics.ListAPIView):
    """فهرست عمومی: جست‌وجوی ?q=، فیلتر ?field=value، صفحه‌بندی ?limit=&offset= و ETag."""
    search_fields = ()
    filter_fields = {}      # نام پارامتر آدرس → نام فیلد مدل
    max_limit = 100

    def get_queryset(self):
        queryset = super().get_queryset()
        params = self.request.query_params
        term = params.get("q", "").strip()[:80]
        if len(term) >= 2 and self.search_fields:
            queryset = queryset.filter(search_filter(self.search_fields, term))
        for param, field_name in self.filter_fields.items():
            value = params.get(param, "").strip()[:80]
            if not value:
                continue
            field = queryset.model._meta.get_field(field_name)
            if isinstance(field, models.IntegerField):
                if not value.isdigit():
                    return queryset.none()
                value = int(value)
            queryset = queryset.filter(**{field_name: value})
        return queryset

    def slice_queryset(self, data):
        params = self.request.query_params
        try:
            offset = max(0, int(params.get("offset", 0)))
        except ValueError:
            offset = 0
        try:
            limit = int(params["limit"]) if "limit" in params else None
        except ValueError:
            limit = None
        if limit is not None:
            limit = min(max(limit, 1), self.max_limit)
            return data[offset:offset + limit]
        return data[offset:] if offset else data

    def list(self, request, *args, **kwargs):
        data = self.slice_queryset(self.get_serializer(self.filter_queryset(self.get_queryset()), many=True).data)
        payload = json.dumps(data, ensure_ascii=False, sort_keys=True, default=str)
        etag = '"%s"' % hashlib.md5(payload.encode("utf-8")).hexdigest()
        headers = {"ETag": etag, "Cache-Control": self.cache_header(), "Vary": "Accept"}
        if request.headers.get("If-None-Match") == etag:
            not_modified = HttpResponseNotModified()
            for key, value in headers.items():
                not_modified[key] = value
            return not_modified
        response = Response(data)
        for key, value in headers.items():
            response[key] = value
        return response


class PublicDetailView(CacheHeadersMixin, generics.RetrieveAPIView):
    """یک مورد عمومی؛ موارد منتشرنشده ۴۰۴ می‌دهند."""

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        if request.method == "GET" and response.status_code == 200:
            response["Cache-Control"] = self.cache_header()
        return response


class NewsList(PublicListView):
    serializer_class = NewsSerializer
    queryset = News.objects.filter(is_published=True)
    search_fields = ("title", "summary", "body")
    filter_fields = {"category": "category"}


class NewsDetail(PublicDetailView):
    serializer_class = NewsSerializer
    queryset = News.objects.filter(is_published=True)


class HonorList(PublicListView):
    serializer_class = HonorSerializer
    queryset = Honor.objects.filter(is_published=True)
    search_fields = ("title", "student", "description")
    filter_fields = {"category": "category", "year": "year"}


class HonorDetail(PublicDetailView):
    serializer_class = HonorSerializer
    queryset = Honor.objects.filter(is_published=True)


class CalendarList(PublicListView):
    serializer_class = CalendarEventSerializer
    queryset = CalendarEvent.objects.all()
    search_fields = ("title", "description")
    filter_fields = {"type": "type"}


class DownloadList(PublicListView):
    serializer_class = DownloadSerializer
    queryset = Download.objects.filter(is_published=True)
    search_fields = ("title", "description", "category", "ext")
    filter_fields = {"category": "category"}


class DownloadDetail(PublicDetailView):
    serializer_class = DownloadSerializer
    queryset = Download.objects.filter(is_published=True)


class ChannelList(PublicListView):
    serializer_class = ChannelSerializer
    queryset = Channel.objects.all()
    search_fields = ("title", "platform")


class GalleryList(PublicListView):
    serializer_class = GallerySerializer
    queryset = GalleryItem.objects.filter(is_published=True)
    search_fields = ("title", "category")
    filter_fields = {"category": "category", "media_type": "media_type"}


class GalleryDetail(PublicDetailView):
    serializer_class = GallerySerializer
    queryset = GalleryItem.objects.filter(is_published=True)


class StatsView(CacheHeadersMixin, APIView):
    """آمار محتوای سایت برای بخش «آمار» صفحه‌ی خانه."""

    def get(self, request):
        totals = Download.objects.aggregate(total=Sum("download_count"))["total"] or 0
        response = Response({
            "news": News.objects.filter(is_published=True).count(),
            "honors": Honor.objects.filter(is_published=True).count(),
            "downloads": Download.objects.filter(is_published=True).count(),
            "events": CalendarEvent.objects.count(),
            "gallery": GalleryItem.objects.filter(is_published=True).count(),
            "total_downloads": totals,
        })
        response["Cache-Control"] = self.cache_header()
        return response


class ContactCreate(generics.CreateAPIView):
    """Contact form. Messages are only readable in the admin panel."""
    serializer_class = ContactSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "contact"

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        # A filled hidden field means a bot: answer normally, but save nothing
        if not serializer.validated_data.get("website"):
            serializer.save()
        return Response({"detail": "پیام شما ثبت شد."}, status=status.HTTP_201_CREATED)


class DownloadHit(APIView):
    """Counts one download of a published file."""
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "hit"

    def post(self, request, pk):
        updated = Download.objects.filter(pk=pk, is_published=True).update(download_count=F("download_count") + 1)
        if not updated:
            raise Http404
        response = Response({"ok": True})
        response["Cache-Control"] = "no-store"
        return response


class SearchView(CacheHeadersMixin, APIView):
    """Searches the published news, honors, downloads and calendar."""
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "search"

    def get(self, request):
        q = request.query_params.get("q", "").strip()[:80]
        result = {"query": q, "total": 0, "news": [], "honors": [], "downloads": [], "calendar": []}
        if len(q) < 2:
            return Response(result)
        result["news"] = NewsSerializer(
            News.objects.filter(is_published=True).filter(search_filter(("title", "summary", "body"), q))[:8], many=True).data
        result["honors"] = HonorSerializer(
            Honor.objects.filter(is_published=True).filter(search_filter(("title", "student", "description"), q))[:8], many=True).data
        result["downloads"] = DownloadSerializer(
            Download.objects.filter(is_published=True).filter(search_filter(("title", "category", "description"), q))[:8],
            many=True, context={"request": request}).data
        result["calendar"] = CalendarEventSerializer(
            CalendarEvent.objects.filter(search_filter(("title", "description"), q))[:8], many=True).data
        result["total"] = sum(len(result[key]) for key in ("news", "honors", "downloads", "calendar"))
        response = Response(result)
        response["Cache-Control"] = self.cache_header()
        return response


def health(request):
    """بررسی سلامت سرویس و اتصال پایگاه‌داده برای مانیتورینگ."""
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
    except Exception:
        response = JsonResponse({"status": "error", "database": "unavailable"}, status=503)
    else:
        response = JsonResponse({"status": "ok", "database": "ok"})
    response["Cache-Control"] = "no-store"
    return response
