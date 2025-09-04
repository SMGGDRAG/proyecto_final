from rest_framework.routers import DefaultRouter
from .views import RegistroProduccionViewSet, NotaModuloViewSet, TotalesModuloViewSet
from django.urls import path, include



router = DefaultRouter()
router.register(r'notas', NotaModuloViewSet, basename='notas')
router.register(r'totales', TotalesModuloViewSet, basename='totales')
router.register(r'', RegistroProduccionViewSet, basename='modulos')

urlpatterns = [
    path('', include(router.urls)),
]