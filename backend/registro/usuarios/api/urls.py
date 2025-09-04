from django.urls import path

from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)
from .views import usuariosViewSet
from rest_framework.routers import DefaultRouter

router = DefaultRouter()
router.register(r'', usuariosViewSet)

urlpatterns = router.urls + [
    path('login/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('login/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    
]
# This code defines the URL patterns for the usuarios API, including JWT authentication endpoints.
# It uses Django's URL routing system and the Django REST Framework's router to create a set of URLs for the usuariosViewSet.
# The `TokenObtainPairView` and `TokenRefreshView` are used for JWT authentication, allowing users to obtain and refresh their JWT tokens.
# The `usuariosViewSet` is registered with the router, which automatically generates the necessary CRUD endpoints for the usuarios model.
# The `urlpatterns` list combines the router's URLs with the JWT authentication endpoints.      