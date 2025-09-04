from django.contrib import admin
from usuarios.models import Usuario

# Register your models here.
admin.site.register(Usuario)  # Assuming you have a model named Usuarios in usuarios/models.py
