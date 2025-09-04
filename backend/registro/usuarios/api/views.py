from django.contrib.auth.models import User
from rest_framework import viewsets, permissions
from usuarios.models import Usuario
from usuarios.api.serializers import UsuarioSerializer 
from rest_framework.permissions import IsAdminUser
from rest_framework_simplejwt.views import TokenObtainPairView

from usuarios.api.permissions import IsAdminOrReadCreateOnly
from modulos.models import RegistroProduccion
from modulos.serializers import RegistroProduccionSerializer

class RegistroProduccionViewSet(viewsets.ModelViewSet):
    queryset = RegistroProduccion.objects.all()
    serializer_class = RegistroProduccionSerializer
    permission_classes = [IsAdminOrReadCreateOnly]

class usuariosViewSet(viewsets.ModelViewSet):
    queryset = Usuario.objects.all().order_by('-date_joined')
    serializer_class = UsuarioSerializer

    def get_permissions(self):
        if self.action == 'create':
            return [IsAdminUser()]
        return [permissions.IsAuthenticated()]