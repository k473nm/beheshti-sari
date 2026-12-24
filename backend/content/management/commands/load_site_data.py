import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.core.management.color import no_style
from django.db import connection, transaction

from content.models import CalendarEvent, Channel, Download, GalleryItem, Honor, News


def read_json(directory, name):
    path = Path(directory) / f"{name}.json"
    if not path.exists():
        return []
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as error:
        raise CommandError(f"فایل {path.name} معتبر نیست: {error}") from error
    return data if isinstance(data, list) else []


class Command(BaseCommand):
    """داده‌های data/*.json سایت را به پایگاه‌داده‌ی بک‌اند منتقل می‌کند.

    هر مورد با شناسه‌ی خودش به‌روزرسانی یا ساخته می‌شود؛ اجرای دوباره مورد تکراری نمی‌سازد.
    """

    help = "Import the static site JSON files (data/*.json) into the Django database."

    def add_arguments(self, parser):
        parser.add_argument(
            "--data-dir",
            default=str(Path(settings.BASE_DIR).parent / "data"),
            help="پوشه‌ی فایل‌های JSON سایت (پیش‌فرض: data کنار پوشه‌ی backend)",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        directory = Path(options["data_dir"])
        if not directory.is_dir():
            raise CommandError(f"پوشه‌ی داده پیدا نشد: {directory}")

        counts = {}

        def sync(name, model, mapper):
            items = 0
            for raw in read_json(directory, name):
                if "id" not in raw:
                    continue
                model.objects.update_or_create(id=raw["id"], defaults=mapper(raw))
                items += 1
            counts[name] = items

        sync("news", News, lambda item: {
            "title": item.get("title", ""),
            "date": item.get("date", ""),
            "category": item.get("category") or "other",
            "summary": item.get("summary", ""),
            "body": item.get("body", ""),
            "image": item.get("image", ""),
            "video": item.get("video", ""),
            "is_published": True,
        })
        sync("honors", Honor, lambda item: {
            "title": item.get("title", ""),
            "category": item.get("category") or "other",
            "year": item.get("year"),
            "student": item.get("student", ""),
            "description": item.get("description", ""),
            "image": item.get("image", ""),
            "is_published": True,
        })
        sync("events", CalendarEvent, lambda item: {
            "title": item.get("title", ""),
            "type": item.get("type") or "event",
            "date": item.get("date", ""),
            "end_date": item.get("endDate") or "",
            "description": item.get("description", ""),
        })
        sync("downloads", Download, lambda item: {
            "title": item.get("title", ""),
            "category": item.get("category", ""),
            "description": item.get("description", ""),
            "file": item.get("file", ""),
            "ext": item.get("ext", ""),
            "size": item.get("size"),
            "download_count": item.get("download_count", 0),
            "is_published": True,
        })
        sync("gallery", GalleryItem, lambda item: {
            "title": item.get("title", ""),
            "image": item.get("image", ""),
            "date": item.get("date", ""),
            "is_published": True,
        })
        sync("channels", Channel, lambda item: {
            "title": item.get("title", ""),
            "platform": item.get("platform", ""),
            "url": item.get("url", ""),
        })

        # Rows are imported with explicit ids, so the id sequences must be moved
        # forward; otherwise the next row created in the admin panel gets id 1.
        with connection.cursor() as cursor:
            for statement in connection.ops.sequence_reset_sql(no_style(), [News, Honor, CalendarEvent, Download, GalleryItem, Channel]):
                cursor.execute(statement)

        summary = "، ".join(f"{name}: {count}" for name, count in counts.items())
        self.stdout.write(self.style.SUCCESS(f"داده‌های سایت بارگذاری شد ({summary})."))
