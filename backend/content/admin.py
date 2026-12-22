from django.contrib import admin
from .models import (
    CalendarEvent, Channel, ContactMessage, Download, GalleryItem, Honor, News,
)

@admin.register(News)
class NewsAdmin(admin.ModelAdmin):
    list_display = ("title", "date", "is_published", "created_at")
    list_filter = ("is_published",)
    search_fields = ("title", "summary", "body")
    list_editable = ("is_published",)

@admin.register(Honor)
class HonorAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "year", "is_published")
    list_filter = ("category", "year", "is_published")
    search_fields = ("title", "student", "description")
    list_editable = ("is_published",)

@admin.register(CalendarEvent)
class CalendarEventAdmin(admin.ModelAdmin):
    list_display = ("date", "title", "event_type")
    list_filter = ("event_type",)
    search_fields = ("title", "description")

@admin.register(Download)
class DownloadAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "download_count", "is_published")
    list_filter = ("category", "is_published")
    search_fields = ("title",)
    readonly_fields = ("download_count",)

@admin.register(Channel)
class ChannelAdmin(admin.ModelAdmin):
    list_display = ("title", "platform", "url")
    search_fields = ("title", "platform")

@admin.register(GalleryItem)
class GalleryItemAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "media_type", "order", "is_published")
    list_filter = ("media_type", "category", "is_published")
    search_fields = ("title", "category")
    list_editable = ("order", "is_published")

@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ("name", "subject", "phone", "email", "is_read", "created_at")
    list_filter = ("is_read",)
    search_fields = ("name", "subject", "message", "phone", "email")
    readonly_fields = ("name", "phone", "email", "subject", "message", "created_at")
    actions = ["mark_read"]

    # Messages come only from the website, so nobody adds them by hand
    def has_add_permission(self, request):
        return False

    @admin.action(description="علامت‌گذاری به عنوان خوانده‌شده")
    def mark_read(self, request, queryset):
        queryset.update(is_read=True)
