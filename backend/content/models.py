from django.db import models

class News(models.Model):
    title = models.CharField("عنوان", max_length=250)
    date = models.CharField("تاریخ نمایشی", max_length=30, blank=True)
    summary = models.TextField("خلاصه")
    body = models.TextField("متن کامل", blank=True)
    image = models.CharField("مسیر تصویر", max_length=500, blank=True)
    is_published = models.BooleanField("منتشر شود", default=True)
    created_at = models.DateTimeField("زمان ایجاد", auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "خبر"
        verbose_name_plural = "اخبار"

    def __str__(self):
        return self.title


class Honor(models.Model):
    CATEGORY_CHOICES = [
        ("math", "ریاضی"), ("science", "علوم"), ("culture", "فرهنگ و هنر"),
        ("sports", "ورزشی"), ("other", "سایر"),
    ]
    title = models.CharField("عنوان افتخار", max_length=250)
    category = models.CharField("دسته‌بندی", max_length=30, choices=CATEGORY_CHOICES, default="other")
    year = models.PositiveSmallIntegerField("سال", null=True, blank=True)
    student = models.CharField("نام دانش‌آموز (اختیاری)", max_length=150, blank=True)
    description = models.TextField("توضیحات", blank=True)
    is_published = models.BooleanField("منتشر شود", default=True)

    class Meta:
        ordering = ["-year", "-id"]
        verbose_name = "افتخار"
        verbose_name_plural = "افتخارات"

    def __str__(self):
        return self.title


class CalendarEvent(models.Model):
    EVENT_TYPES = [("normal", "رویداد"), ("exam", "امتحان"), ("holiday", "تعطیلی")]
    date = models.CharField("تاریخ", max_length=30)
    title = models.CharField("عنوان", max_length=200)
    description = models.TextField("توضیحات", blank=True)
    event_type = models.CharField("نوع رویداد", max_length=20, choices=EVENT_TYPES, default="normal")

    class Meta:
        ordering = ["date", "id"]
        verbose_name = "رویداد تقویم"
        verbose_name_plural = "تقویم آموزشی"

    def __str__(self):
        return f"{self.date} - {self.title}"


class Download(models.Model):
    title = models.CharField("عنوان فایل", max_length=250)
    category = models.CharField("دسته‌بندی", max_length=80, blank=True)
    file = models.FileField("فایل", upload_to="downloads/")
    download_count = models.PositiveIntegerField("تعداد دانلود", default=0, editable=False)
    is_published = models.BooleanField("منتشر شود", default=True)

    class Meta:
        ordering = ["-id"]
        verbose_name = "فایل دانلودی"
        verbose_name_plural = "مرکز دانلود"

    def __str__(self):
        return self.title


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
    src = models.CharField("مسیر یا نشانی فایل", max_length=500)
    order = models.PositiveIntegerField("ترتیب نمایش", default=0)
    is_published = models.BooleanField("منتشر شود", default=True)

    class Meta:
        ordering = ["order", "-id"]
        verbose_name = "مورد گالری"
        verbose_name_plural = "گالری"

    def __str__(self):
        return self.title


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
