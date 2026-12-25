from django.contrib import admin

from .models import (
    CalendarEvent, Channel, ContactMessage, Download, GalleryItem, Honor, News,
)


@admin.register(News)
class NewsAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "date", "is_published", "updated_at")
    list_filter = ("is_published", "category")
    list_editable = ("is_published", "category")
    search_fields = ("title", "summary", "body")
    readonly_fields = ("created_at", "updated_at")
    date_hierarchy = "created_at"


@admin.register(Honor)
class HonorAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "year", "is_published", "updated_at")
    list_filter = ("category", "year", "is_published")
    list_editable = ("is_published",)
    search_fields = ("title", "student", "description")
    readonly_fields = ("updated_at",)


@admin.register(CalendarEvent)
class CalendarEventAdmin(admin.ModelAdmin):
    list_display = ("date", "end_date", "title", "type", "updated_at")
    list_filter = ("type",)
    search_fields = ("title", "description", "date")
    readonly_fields = ("updated_at",)


@admin.register(Download)
class DownloadAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "ext", "size", "download_count", "is_published")
    list_filter = ("category", "is_published")
    search_fields = ("title", "description", "category")
    readonly_fields = ("ext", "size", "download_count", "created_at", "updated_at")


@admin.register(Channel)
class ChannelAdmin(admin.ModelAdmin):
    list_display = ("title", "platform", "url")
    search_fields = ("title", "platform")


@admin.register(GalleryItem)
class GalleryItemAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "media_type", "date", "order", "is_published")
    list_filter = ("media_type", "category", "is_published")
    list_editable = ("order", "is_published")
    search_fields = ("title", "category")
    readonly_fields = ("updated_at",)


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


# Branding for the admin panel
admin.site.site_header = "دبیرستان شهید بهشتی ساری — پنل مدیریت"
admin.site.site_title = "پنل مدیریت — شهید بهشتی ساری"
admin.site.index_title = "مدیریت محتوای سایت"
admin.site.site_url = "https://k473nm.github.io/beheshti-sari/"
