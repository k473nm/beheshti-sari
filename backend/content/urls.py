from django.urls import path

from .views import (
    CalendarList, ChannelList, ContactCreate, DownloadDetail, DownloadHit, DownloadList,
    GalleryDetail, GalleryList, HonorDetail, HonorList, NewsDetail, NewsList, SearchView,
    StatsView,
)

urlpatterns = [
    path("news/", NewsList.as_view(), name="api-news"),
    path("news/<int:pk>/", NewsDetail.as_view(), name="api-news-detail"),
    path("honors/", HonorList.as_view(), name="api-honors"),
    path("honors/<int:pk>/", HonorDetail.as_view(), name="api-honor-detail"),
    path("calendar/", CalendarList.as_view(), name="api-calendar"),
    path("downloads/", DownloadList.as_view(), name="api-downloads"),
    path("downloads/<int:pk>/", DownloadDetail.as_view(), name="api-download-detail"),
    path("downloads/<int:pk>/hit/", DownloadHit.as_view(), name="api-download-hit"),
    path("channels/", ChannelList.as_view(), name="api-channels"),
    path("gallery/", GalleryList.as_view(), name="api-gallery"),
    path("gallery/<int:pk>/", GalleryDetail.as_view(), name="api-gallery-detail"),
    path("stats/", StatsView.as_view(), name="api-stats"),
    path("contact/", ContactCreate.as_view(), name="api-contact"),
    path("search/", SearchView.as_view(), name="api-search"),
]
