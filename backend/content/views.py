from rest_framework import generics
from .models import CalendarEvent, Channel, Download, Honor, News
from .serializers import (
    CalendarEventSerializer, ChannelSerializer, DownloadSerializer,
    HonorSerializer, NewsSerializer,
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
