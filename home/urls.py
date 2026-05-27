from home import views
from django.contrib import admin
from django.urls import path
from django.conf import settings
from django.conf.urls.static import static

admin.site.site_header="Chroma Paints"
admin.site.site_title="Chroma Paints"
admin.site.index_title="Welcome to Chroma Paints Portal"
urlpatterns = [
    path('',views.index,name='index'), 
    path('message',views.message,name='message')

]
if settings.DEBUG:
    urlpatterns+=static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)