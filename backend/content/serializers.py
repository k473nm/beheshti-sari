import re

from rest_framework import serializers

from .models import (
    CalendarEvent, Channel, ContactMessage, Download, GalleryItem, Honor, News,
)
from .validators import to_ascii_digits


class NewsSerializer(serializers.ModelSerializer):
    class Meta:
        model = News
        fields = ["id", "title", "date", "category", "summary", "body", "image", "video"]


class HonorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Honor
        fields = ["id", "title", "category", "year", "student", "description", "image"]


class CalendarEventSerializer(serializers.ModelSerializer):
    # نام فیلدها مثل data/events.json خود سایت است تا فرانت‌اند بدون تغییر بخواند
    endDate = serializers.CharField(source="end_date", required=False, allow_blank=True, default="")

    class Meta:
        model = CalendarEvent
        fields = ["id", "date", "endDate", "title", "description", "type"]


class DownloadSerializer(serializers.ModelSerializer):
    file = serializers.FileField(use_url=True)

    class Meta:
        model = Download
        fields = ["id", "title", "category", "description", "file", "ext", "size", "download_count"]


class ChannelSerializer(serializers.ModelSerializer):
    class Meta:
        model = Channel
        fields = ["id", "title", "platform", "url"]


class GallerySerializer(serializers.ModelSerializer):
    class Meta:
        model = GalleryItem
        fields = ["id", "title", "category", "media_type", "image", "date"]


class ContactSerializer(serializers.ModelSerializer):
    # Hidden field: real visitors never see it, bots tend to fill it in
    website = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = ContactMessage
        fields = ["name", "phone", "email", "subject", "message", "website"]
        extra_kwargs = {
            "name": {"min_length": 2, "error_messages": {"blank": "نام را وارد کنید.", "required": "نام را وارد کنید."}},
            "message": {"min_length": 10, "max_length": 2000, "error_messages": {"min_length": "پیام خیلی کوتاه است.", "blank": "پیام را بنویسید.", "required": "پیام را بنویسید."}},
        }

    def validate_name(self, value):
        return " ".join(value.split())

    def validate_subject(self, value):
        return " ".join(value.split())

    def validate_phone(self, value):
        # ارقام فارسی، فاصله و خط تیره پاک می‌شوند تا شماره‌ها یکدست ذخیره شوند
        cleaned = re.sub(r"[\s\-()]", "", to_ascii_digits(value))
        if not re.fullmatch(r"\+?\d{7,15}", cleaned):
            raise serializers.ValidationError("شماره تماس معتبر نیست؛ فقط رقم و در ابتدا + مجاز است.")
        return cleaned

    def validate_message(self, value):
        return value.strip()

    def validate(self, data):
        if not data.get("phone") and not data.get("email"):
            raise serializers.ValidationError("برای پاسخ‌گویی، شماره تماس یا ایمیل لازم است.")
        return data

    def create(self, validated_data):
        validated_data.pop("website", None)
        return super().create(validated_data)
