from django.core.exceptions import ValidationError
from django.db import models

from .validators import normalize_jalali_date, validate_jalali_date, validate_jalali_year


class News(models.Model):
    CATEGORY_CHOICES = [
        ("announcement", "اطلاعیه"),
        ("educational", "آموزشی"),
        ("cultural", "فرهنگی"),
        ("sports", "ورزشی"),
        ("competition", "مسابقات"),
        ("other", "سایر"),
    ]
    title = models.CharField("عنوان", max_length=250)
    date = models.CharField("تاریخ نمایشی (شمسی)", max_length=30, blank=True, validators=[validate_jalali_date])
    category = models.CharField("دسته‌بندی", max_length=30, choices=CATEGORY_CHOICES, default="other")
    summary = models.TextField("خلاصه")
    body = models.TextField("متن کامل", blank=True)
    image = models.CharField("مسیر تصویر", max_length=500, blank=True)
    video = models.CharField("مسیر ویدیو (MP4 یا WebM)", max_length=500, blank=True)
    is_published = models.BooleanField("منتشر شود", default=True)
    created_at = models.DateTimeField("زمان ایجاد", auto_now_add=True)
    updated_at = models.DateTimeField("آخرین ویرایش", auto_now=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        verbose_name = "خبر"
        verbose_name_plural = "اخبار"

    def __str__(self):
        return self.title

    def clean(self):
        super().clean()
        if self.date:
            normalized = normalize_jalali_date(self.date)
            if normalized:
                self.date = normalized


class Honor(models.Model):
    CATEGORY_CHOICES = [
        ("olympiad", "المپیاد"),
        ("konkoor", "کنکور"),
        ("kharazmi", "جشنواره خوارزمی"),
        ("other", "سایر"),
    ]
    title = models.CharField("عنوان افتخار", max_length=250)
    category = models.CharField("دسته‌بندی", max_length=30, choices=CATEGORY_CHOICES, default="other")
    year = models.PositiveSmallIntegerField("سال", null=True, blank=True, validators=[validate_jalali_year])
    student = models.CharField("نام دانش‌آموز (اختیاری)", max_length=150, blank=True)
    description = models.TextField("توضیحات", blank=True)
    image = models.CharField("مسیر تصویر", max_length=500, blank=True)
    is_published = models.BooleanField("منتشر شود", default=True)
    updated_at = models.DateTimeField("آخرین ویرایش", auto_now=True)

    class Meta:
        ordering = ["-year", "-id"]
        verbose_name = "افتخار"
        verbose_name_plural = "افتخارات"

    def __str__(self):
        return self.title


class CalendarEvent(models.Model):
    EVENT_TYPES = [("event", "رویداد"), ("exam", "امتحان"), ("holiday", "تعطیلی")]
    date = models.CharField("تاریخ شروع (شمسی)", max_length=30, validators=[validate_jalali_date])
    end_date = models.CharField("تاریخ پایان (شمسی)", max_length=30, blank=True, validators=[validate_jalali_date])
    title = models.CharField("عنوان", max_length=200)
    description = models.TextField("توضیحات", blank=True)
    type = models.CharField("نوع رویداد", max_length=20, choices=EVENT_TYPES, default="event")
    updated_at = models.DateTimeField("آخرین ویرایش", auto_now=True)

    class Meta:
        ordering = ["date", "id"]
        verbose_name = "رویداد تقویم"
        verbose_name_plural = "تقویم آموزشی"

    def __str__(self):
        return f"{self.date} - {self.title}"

    def clean(self):
        super().clean()
        start = normalize_jalali_date(self.date)
        end = normalize_jalali_date(self.end_date) if self.end_date else None
        if start:
            self.date = start
        if end:
            self.end_date = end
        if start and end and end < start:
            raise ValidationError({"end_date": "تاریخ پایان نباید قبل از تاریخ شروع باشد."})


class Download(models.Model):
    title = models.CharField("عنوان فایل", max_length=250)
    category = models.CharField("دسته‌بندی", max_length=80, blank=True)
    description = models.CharField("توضیح کوتاه", max_length=500, blank=True)
    file = models.FileField("فایل", upload_to="downloads/", max_length=500)
    ext = models.CharField("پسوند فایل", max_length=10, blank=True, editable=False)
    size = models.PositiveBigIntegerField("حجم فایل (بایت)", null=True, blank=True, editable=False)
    download_count = models.PositiveIntegerField("تعداد دانلود", default=0, editable=False)
    is_published = models.BooleanField("منتشر شود", default=True)
    created_at = models.DateTimeField("زمان ایجاد", auto_now_add=True)
    updated_at = models.DateTimeField("آخرین ویرایش", auto_now=True)

    class Meta:
        ordering = ["-id"]
        verbose_name = "فایل دانلودی"
        verbose_name_plural = "مرکز دانلود"

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        # پسوند و حجم فایل هنگام اولین ذخیره خودکار پر می‌شوند
        name = getattr(self.file, "name", "") or ""
        if name and "." in name:
            self.ext = self.ext or name.rsplit(".", 1)[1].lower()
        if self.size is None:
            try:
                self.size = self.file.size
            except (OSError, ValueError):
                pass
        super().save(*args, **kwargs)


class Channel(models.Model):
    title = models.CharField("عنوان", max_length=100)
    platform = models.CharField("سکو", max_length=40, blank=True)
    url = models.URLField("نشانی")

    class Meta:
        verbose_name = "کانال اطلاع‌رسانی"
        verbose_name_plural = "کانال‌های اطلاع‌رسانی"

    def __str__(self):
        return self.title


class GalleryItem(models.Model):
    MEDIA_TYPES = [("image", "تصویر"), ("video", "ویدیو")]
    title = models.CharField("عنوان", max_length=200)
    category = models.CharField("دسته‌بندی", max_length=80, blank=True)
    media_type = models.CharField("نوع رسانه", max_length=10, choices=MEDIA_TYPES, default="image")
    image = models.CharField("مسیر یا نشانی فایل", max_length=500)
    date = models.CharField("تاریخ ثبت (شمسی)", max_length=30, blank=True, validators=[validate_jalali_date])
    order = models.PositiveIntegerField("ترتیب نمایش", default=0)
    is_published = models.BooleanField("منتشر شود", default=True)
    updated_at = models.DateTimeField("آخرین ویرایش", auto_now=True)

    class Meta:
        ordering = ["order", "-id"]
        verbose_name = "مورد گالری"
        verbose_name_plural = "گالری"

    def __str__(self):
        return self.title

    def clean(self):
        super().clean()
        if self.date:
            normalized = normalize_jalali_date(self.date)
            if normalized:
                self.date = normalized


class ContactMessage(models.Model):
    name = models.CharField("نام", max_length=120)
    phone = models.CharField("شماره تماس", max_length=30, blank=True)
    email = models.EmailField("ایمیل", blank=True)
    subject = models.CharField("موضوع", max_length=200, blank=True)
    message = models.TextField("پیام")
    is_read = models.BooleanField("خوانده شد", default=False)
    created_at = models.DateTimeField("زمان ارسال", auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "پیام تماس"
        verbose_name_plural = "پیام‌های تماس"

    def __str__(self):
        return f"{self.name} - {self.subject or 'بدون موضوع'}"
