from django.contrib import admin
from .models import CalendarEvent, Channel, Download, Honor, News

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
    list_display = ("title", "category", "is_published")
    list_filter = ("category", "is_published")
    search_fields = ("title",)

@admin.register(Channel)
class ChannelAdmin(admin.ModelAdmin):
    list_display = ("title", "platform", "url")
    search_fields = ("title", "platform")
