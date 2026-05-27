from django.db import models

# Create your models here.
class Gallery(models.Model):
    gallery_img = models.FileField( upload_to="media/", max_length=250,null=True, default=None)   