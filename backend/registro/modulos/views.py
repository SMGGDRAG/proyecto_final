from .models import NotaModulo
from .serializers import NotaModuloSerializer

# ViewSet para las notas de módulo
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.authentication import JWTAuthentication

class NotaModuloViewSet(viewsets.ModelViewSet):
    queryset = NotaModulo.objects.all().order_by('-fecha_hora')
    serializer_class = NotaModuloSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(usuario=self.request.user)
# modulos/views.py
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Sum

from .models import RegistroProduccion, TotalesModulo
from .serializers import RegistroProduccionSerializer, TotalesModuloSerializer
class TotalesModuloViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = TotalesModulo.objects.all().order_by('-ultima_actualizacion')
    serializer_class = TotalesModuloSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        modulo = self.request.query_params.get('modulo')
        producto_id = self.request.query_params.get('producto_id')
        if modulo:
            qs = qs.filter(modulo=modulo)
        if producto_id:
            qs = qs.filter(producto_id=producto_id)
        return qs

MOD_FINALIZADO = 8
MOD_PLANCHA = 7
MOD_PULIDO = 6

class RegistroProduccionViewSet(viewsets.ModelViewSet):
    queryset = RegistroProduccion.objects.all().order_by('-fecha')
    serializer_class = RegistroProduccionSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        modulo = self.request.query_params.get('modulo')
        producto_id = self.request.query_params.get('producto_id')
        if modulo:
            qs = qs.filter(modulo=modulo)
        if producto_id:
            qs = qs.filter(producto_id=producto_id)
        return qs

    def perform_create(self, serializer):
        serializer.save(usuario=self.request.user)

    @action(detail=False, methods=['post'], url_path='finalizar')
    def finalizar(self, request):
        producto_id = request.data.get('producto_id')
        cantidad_req = request.data.get('cantidad')  # opcional

        if not producto_id:
            return Response({"detail": "producto_id es requerido."}, status=400)

        # 1) Intentar contra Plancha
        entrada = (RegistroProduccion.objects
                   .filter(producto_id=producto_id, modulo=MOD_PLANCHA)
                   .aggregate(s=Sum('cantidad'))['s'] or 0)

        # 2) Si no hay Plancha, usar Pulido (tu caso con el botón en Pulido)
        if entrada == 0:
            entrada = (RegistroProduccion.objects
                       .filter(producto_id=producto_id, modulo=MOD_PULIDO)
                       .aggregate(s=Sum('cantidad'))['s'] or 0)

        finalizado_actual = (RegistroProduccion.objects
                             .filter(producto_id=producto_id, modulo=MOD_FINALIZADO)
                             .aggregate(s=Sum('cantidad'))['s'] or 0)

        pendiente = max(0, entrada - finalizado_actual)

        try:
            cantidad = int(cantidad_req) if cantidad_req is not None else pendiente
        except ValueError:
            return Response({"detail": "cantidad inválida."}, status=400)

        if cantidad <= 0:
            return Response({"detail": "No hay cantidad pendiente para finalizar."}, status=400)
        if finalizado_actual + cantidad > entrada:
            return Response({"detail": "La cantidad finalizada excede lo recibido."}, status=400)

        nuevo = RegistroProduccion.objects.create(
            producto_id=producto_id,
            modulo=MOD_FINALIZADO,
            cantidad=cantidad,
            usuario=request.user
        )

        data = RegistroProduccionSerializer(nuevo, context={'request': request}).data
        return Response(data, status=201)

        modulo = self.request.query_params.get('modulo')
        if modulo:
            return RegistroProduccion.objects.filter(modulo=modulo)
        return super().get_queryset()