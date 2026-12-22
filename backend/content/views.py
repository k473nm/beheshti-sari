from django.db.models import F, Q
from django.http import Http404
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from .models import CalendarEvent, Channel, Download, GalleryItem, Honor, News
from .serializers import (
    CalendarEventSerializer, ChannelSerializer, ContactSerializer, DownloadSerializer,
    GallerySerializer, HonorSerializer, NewsSerializer,
)

class NewsList(generics.ListAPIView):
    serializer_class = NewsSerializer
    queryset = News.objects.filter(is_published=True)

class HonorList(generics.ListAPIView):
    serializer_class = HonorSerializer
    queryset = Honor.objects.filter(is_published=True)

class CalendarList(generics.ListAPIView):
    serializer_class = CalendarEventSerializer
    queryset = CalendarEvent.objects.all()

class DownloadList(generics.ListAPIView):
    serializer_class = DownloadSerializer
    queryset = Download.objects.filter(is_published=True)

class ChannelList(generics.ListAPIView):
    serializer_class = ChannelSerializer
    queryset = Channel.objects.all()

class GalleryList(generics.ListAPIView):
    serializer_class = GallerySerializer
    queryset = GalleryItem.objects.filter(is_published=True)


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
        return Response({"ok": True})


class SearchView(APIView):
    """Searches the published news, honors, downloads and calendar."""

    def get(self, request):
        q = request.query_params.get("q", "").strip()[:80]
        result = {"query": q, "news": [], "honors": [], "downloads": [], "calendar": []}
        if len(q) < 2:
            return Response(result)
        result["news"] = NewsSerializer(
            News.objects.filter(is_published=True).filter(Q(title__icontains=q) | Q(summary__icontains=q))[:8], many=True).data
        result["honors"] = HonorSerializer(
            Honor.objects.filter(is_published=True).filter(Q(title__icontains=q) | Q(student__icontains=q))[:8], many=True).data
        result["downloads"] = DownloadSerializer(
            Download.objects.filter(is_published=True).filter(Q(title__icontains=q) | Q(category__icontains=q))[:8],
            many=True, context={"request": request}).data
        result["calendar"] = CalendarEventSerializer(
            CalendarEvent.objects.filter(Q(title__icontains=q) | Q(description__icontains=q))[:8], many=True).data
        return Response(result)
