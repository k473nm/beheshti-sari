from rest_framework import serializers
from .models import CalendarEvent, Channel, Download, Honor, News

class NewsSerializer(serializers.ModelSerializer):
    class Meta:
        model = News
        fields = ["id", "title", "date", "summary", "body", "image"]

class HonorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Honor
        fields = ["id", "title", "category", "year", "student", "description"]

class CalendarEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = CalendarEvent
        fields = ["id", "date", "title", "description", "event_type"]

class DownloadSerializer(serializers.ModelSerializer):
    file = serializers.FileField(use_url=True)
    class Meta:
        model = Download
        fields = ["id", "title", "category", "file"]

class ChannelSerializer(serializers.ModelSerializer):
    class Meta:
        model = Channel
        fields = ["id", "title", "platform", "url"]
