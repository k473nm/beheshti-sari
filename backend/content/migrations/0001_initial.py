from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True
    dependencies = []

    operations = [
        migrations.CreateModel(
            name="News",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(max_length=250, verbose_name="عنوان")),
                ("date", models.CharField(blank=True, max_length=30, verbose_name="تاریخ نمایشی")),
                ("summary", models.TextField(verbose_name="خلاصه")),
                ("body", models.TextField(blank=True, verbose_name="متن کامل")),
                ("image", models.CharField(blank=True, max_length=500, verbose_name="مسیر تصویر")),
                ("is_published", models.BooleanField(default=True, verbose_name="منتشر شود")),
                ("created_at", models.DateTimeField(auto_now_add=True, verbose_name="زمان ایجاد")),
            ],
            options={"verbose_name": "خبر", "verbose_name_plural": "اخبار", "ordering": ["-created_at"]},
        ),
        migrations.CreateModel(
            name="Honor",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(max_length=250, verbose_name="عنوان افتخار")),
                ("category", models.CharField(choices=[("math", "ریاضی"), ("science", "علوم"), ("culture", "فرهنگ و هنر"), ("sports", "ورزشی"), ("other", "سایر")], default="other", max_length=30, verbose_name="دسته‌بندی")),
                ("year", models.PositiveSmallIntegerField(blank=True, null=True, verbose_name="سال")),
                ("student", models.CharField(blank=True, max_length=150, verbose_name="نام دانش‌آموز (اختیاری)")),
                ("description", models.TextField(blank=True, verbose_name="توضیحات")),
                ("is_published", models.BooleanField(default=True, verbose_name="منتشر شود")),
            ],
            options={"verbose_name": "افتخار", "verbose_name_plural": "افتخارات", "ordering": ["-year", "-id"]},
        ),
        migrations.CreateModel(
            name="CalendarEvent",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("date", models.CharField(max_length=30, verbose_name="تاریخ")),
                ("title", models.CharField(max_length=200, verbose_name="عنوان")),
                ("description", models.TextField(blank=True, verbose_name="توضیحات")),
                ("event_type", models.CharField(choices=[("normal", "رویداد"), ("exam", "امتحان"), ("holiday", "تعطیلی")], default="normal", max_length=20, verbose_name="نوع رویداد")),
            ],
            options={"verbose_name": "رویداد تقویم", "verbose_name_plural": "تقویم آموزشی", "ordering": ["date", "id"]},
        ),
        migrations.CreateModel(
            name="Download",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(max_length=250, verbose_name="عنوان فایل")),
                ("category", models.CharField(blank=True, max_length=80, verbose_name="دسته‌بندی")),
                ("file", models.FileField(upload_to="downloads/", verbose_name="فایل")),
                ("download_count", models.PositiveIntegerField(default=0, editable=False, verbose_name="تعداد دانلود")),
                ("is_published", models.BooleanField(default=True, verbose_name="منتشر شود")),
            ],
            options={"verbose_name": "فایل دانلودی", "verbose_name_plural": "مرکز دانلود", "ordering": ["-id"]},
        ),
        migrations.CreateModel(
            name="Channel",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(max_length=100, verbose_name="عنوان")),
                ("platform", models.CharField(blank=True, max_length=40, verbose_name="سکو")),
                ("url", models.URLField(verbose_name="نشانی")),
            ],
            options={"verbose_name": "کانال اطلاع‌رسانی", "verbose_name_plural": "کانال‌های اطلاع‌رسانی"},
        ),
        migrations.CreateModel(
            name="GalleryItem",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(max_length=200, verbose_name="عنوان")),
                ("category", models.CharField(blank=True, max_length=80, verbose_name="دسته‌بندی")),
                ("media_type", models.CharField(choices=[("image", "تصویر"), ("video", "ویدیو")], default="image", max_length=10, verbose_name="نوع رسانه")),
                ("src", models.CharField(max_length=500, verbose_name="مسیر یا نشانی فایل")),
                ("order", models.PositiveIntegerField(default=0, verbose_name="ترتیب نمایش")),
                ("is_published", models.BooleanField(default=True, verbose_name="منتشر شود")),
            ],
            options={"verbose_name": "مورد گالری", "verbose_name_plural": "گالری", "ordering": ["order", "-id"]},
        ),
        migrations.CreateModel(
            name="ContactMessage",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=120, verbose_name="نام")),
                ("phone", models.CharField(blank=True, max_length=30, verbose_name="شماره تماس")),
                ("email", models.EmailField(blank=True, max_length=254, verbose_name="ایمیل")),
                ("subject", models.CharField(blank=True, max_length=200, verbose_name="موضوع")),
                ("message", models.TextField(verbose_name="پیام")),
                ("is_read", models.BooleanField(default=False, verbose_name="خوانده شد")),
                ("created_at", models.DateTimeField(auto_now_add=True, verbose_name="زمان ارسال")),
            ],
            options={"verbose_name": "پیام تماس", "verbose_name_plural": "پیام‌های تماس", "ordering": ["-created_at"]},
        ),
    ]
