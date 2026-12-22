from django.urls import path
from .views import (
    CalendarList, ChannelList, ContactCreate, DownloadHit, DownloadList,
    GalleryList, HonorList, NewsList, SearchView,
)

urlpatterns = [
    path("news/", NewsList.as_view(), name="api-news"),
    path("honors/", HonorList.as_view(), name="api-honors"),
    path("calendar/", CalendarList.as_view(), name="api-calendar"),
    path("downloads/", DownloadList.as_view(), name="api-downloads"),
    path("downloads/<int:pk>/hit/", DownloadHit.as_view(), name="api-download-hit"),
    path("channels/", ChannelList.as_view(), name="api-channels"),
    path("gallery/", GalleryList.as_view(), name="api-gallery"),
    path("contact/", ContactCreate.as_view(), name="api-contact"),
    path("search/", SearchView.as_view(), name="api-search"),
]
