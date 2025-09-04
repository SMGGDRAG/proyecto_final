# usuarios/models.py
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone
# Custom user model    

class Usuario(AbstractUser):
    date_joined = models.DateTimeField(default=timezone.now)
    ROL_CHOICES = (
        ('admin', 'Administrador'),
        ('operador', 'Operador'),
    )

    rol = models.CharField(
        max_length=20,
        choices=ROL_CHOICES,
        default='operador'
    )

    def __str__(self):
        return f"{self.username} ({self.rol})"




