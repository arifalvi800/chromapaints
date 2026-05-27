from django.db import models

# Create your models here.
class Service(models.Model):
    heading=models.CharField(max_length=100,default="")
    description=models.TextField()
    
