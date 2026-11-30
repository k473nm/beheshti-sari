from django.urls import path
from .views import CalendarList, ChannelList, DownloadList, HonorList, NewsList

urlpatterns = [
    path("news/", NewsList.as_view(), name="api-news"),
    path("honors/", HonorList.as_view(), name="api-honors"),
    path("calendar/", CalendarList.as_view(), name="api-calendar"),
    path("downloads/", DownloadList.as_view(), name="api-downloads"),
    path("channels/", ChannelList.as_view(), name="api-channels"),
]
