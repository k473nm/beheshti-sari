import re

from django.core.exceptions import ValidationError

PERSIAN_DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")
JALALI_DATE = re.compile(r"^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$")


def to_ascii_digits(value):
    """ارقام فارسی و عربی را به ارقام انگلیسی تبدیل می‌کند."""
    return str(value).translate(PERSIAN_DIGITS)


def normalize_jalali_date(value):
    """تاریخ شمسی را به شکل استاندارد «1405/09/04» برمی‌گرداند؛ اگر معتبر نباشد None."""
    match = JALALI_DATE.match(to_ascii_digits(value).strip())
    if not match:
        return None
    year, month, day = (int(part) for part in match.groups())
    if not (1300 <= year <= 1500 and 1 <= month <= 12):
        return None
    max_day = 31 if month <= 6 else 30
    if not 1 <= day <= max_day:
        return None
    return f"{year:04d}/{month:02d}/{day:02d}"


def validate_jalali_date(value):
    if normalize_jalali_date(value) is None:
        raise ValidationError("تاریخ باید شمسی و معتبر باشد، مثل 1405/09/04.")


def validate_jalali_year(value):
    if not 1300 <= value <= 1500:
        raise ValidationError("سال باید یک سال شمسی چهار رقمی باشد، مثل 1404.")
