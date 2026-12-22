from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from django.http import JsonResponse

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("content.urls")),
    path("health/", lambda request: JsonResponse({"status": "ok"})),
]

# Uploaded files are served by Django only while developing.
# In production use external file storage (see README).
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
