from django.contrib import admin
from gallery.models import Gallery
# Register your models here.
class GalleryAdmin(admin.ModelAdmin):
    list_display = ['id', 'gallery_img']
admin.site.register(Gallery, GalleryAdmin)
