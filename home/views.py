from django.shortcuts import render,HttpResponse,redirect
from home.models import Contact
from gallery.models import Gallery
from service.models import Service
# Create your views here.

def index(request):
    if request.method == 'POST':
        name = request.POST.get('name')
        email = request.POST.get('email')
        mobile = request.POST.get('mobile')
        message = request.POST.get('message')
        if name and email and mobile and message:
            Contact.objects.create(
                name=name,
                email=email,
                mobile=mobile,
                message=message
            )
            return redirect('message')
    GalleryData=Gallery.objects.all()
    ServiceData=Service.objects.all()
    data={
        'GalleryData':GalleryData,
        'ServiceData':ServiceData
    }
    return render(request, 'index.html',data)
def message(request):
    return render(request,'message.html')