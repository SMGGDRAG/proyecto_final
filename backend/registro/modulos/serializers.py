from rest_framework import serializers
from django.db.models import Sum
from .models import NotaModulo, RegistroProduccion, TotalesModulo

# Serializer para NotaModulo
class NotaModuloSerializer(serializers.ModelSerializer):
    usuario_username = serializers.CharField(source='usuario.username', read_only=True)
    modulo_nombre = serializers.CharField(source='get_modulo_display', read_only=True)

    class Meta:
        model = NotaModulo
        fields = ['id', 'modulo', 'modulo_nombre', 'usuario', 'usuario_username', 'texto', 'fecha_hora']
        read_only_fields = ['usuario', 'fecha_hora', 'usuario_username', 'modulo_nombre']


class TotalesModuloSerializer(serializers.ModelSerializer):
    class Meta:
        model = TotalesModulo
        fields = ['modulo', 'producto_id', 'total_cantidad', 'ultima_actualizacion']


class RegistroProduccionSerializer(serializers.ModelSerializer):
    # opcional: si quieres devolver el acumulado del módulo en cada respuesta
    total_acumulado = serializers.SerializerMethodField()

    class Meta:
        model = RegistroProduccion
        # Si quieres incluir usuario en la respuesta, añádelo aquí
        fields = ['id', 'modulo', 'producto_id', 'cantidad', 'fecha', 'total_acumulado']
        read_only_fields = ['fecha']  # 'usuario' no está en fields; quítalo de read_only

    def get_total_acumulado(self, obj):
        """
        Suma de cantidades del mismo producto_id dentro del mismo módulo.
        Útil para mostrar 'Total registrado hasta ahora' en el front.
        """
        return (
            RegistroProduccion.objects
            .filter(producto_id=obj.producto_id, modulo=obj.modulo)
            .aggregate(s=Sum('cantidad'))['s'] or 0
        )

    def validate(self, data):
        """
        Reglas:
        - Módulo 1 (Total a Producir): único por producto_id (crear una vez; si necesitas actualizar, haz PUT sobre ese mismo registro)
        - Módulo 2 (Etiquetado): su total no puede ser menor a lo ya distribuido a 3,4,5.
        - Módulos 3,4,5: la suma de lo distribuido no puede exceder lo registrado en Etiquetado.
        - Módulos 6,7: no pueden exceder lo recibido del/los módulo(s) anterior(es) según el flujo.
        - Módulo 8 (Finalizado): no puede exceder lo recibido de Plancha (7). Si no hay plancha, cae a Pulido (6) como fallback.
        """
        modulo = data['modulo']
        producto_id = data['producto_id']
        cantidad = data['cantidad']

        # ---------- MÓDULO 1: Total a Producir (único) ----------
        if modulo == 1:
            existente = RegistroProduccion.objects.filter(producto_id=producto_id, modulo=1)
            if existente.exists() and not self.instance:
                raise serializers.ValidationError("Este ID ya fue registrado en 'Total a Producir'.")
            return data

        # ---------- MÓDULO 2: Etiquetado (no menor a lo ya repartido 3,4,5) ----------
        if modulo == 2:
            total_distribuido = (
                RegistroProduccion.objects
                .filter(producto_id=producto_id, modulo__in=[3, 4, 5])
                .aggregate(s=Sum('cantidad'))['s'] or 0
            )
            total_actual_otras_filas = (
                RegistroProduccion.objects
                .filter(producto_id=producto_id, modulo=2)
                .exclude(pk=self.instance.pk if self.instance else None)
                .aggregate(s=Sum('cantidad'))['s'] or 0
            )
            if total_distribuido > total_actual_otras_filas + cantidad:
                raise serializers.ValidationError(
                    "La cantidad en Etiquetado no puede ser menor que lo ya distribuido a Módulo 1, 2 y Satélite."
                )
            return data

        # ---------- MÓDULOS 3, 4, 5: no exceder lo recibido de Etiquetado ----------
        if modulo in [3, 4, 5]:
            total_etiquetado = (
                RegistroProduccion.objects
                .filter(producto_id=producto_id, modulo=2)
                .aggregate(s=Sum('cantidad'))['s'] or 0
            )
            total_distribuido = (
                RegistroProduccion.objects
                .filter(producto_id=producto_id, modulo__in=[3, 4, 5])
                .exclude(pk=self.instance.pk if self.instance else None)
                .aggregate(s=Sum('cantidad'))['s'] or 0
            )
            if total_distribuido + cantidad > total_etiquetado:
                raise serializers.ValidationError(
                    f"La suma total distribuida a Módulo 1, Módulo 2 y Talleres Satélite no puede superar lo registrado en Área de Etiquetado ({total_etiquetado})."
                )
            return data

        # ---------- MÓDULO 8: Finalizado ----------
        if modulo == 8:
            total_plancha = (
                RegistroProduccion.objects
                .filter(producto_id=producto_id, modulo=7)
                .aggregate(s=Sum('cantidad'))['s'] or 0
            )
            ya_finalizado_otras_filas = (
                RegistroProduccion.objects
                .filter(producto_id=producto_id, modulo=8)
                .exclude(pk=self.instance.pk if self.instance else None)
                .aggregate(s=Sum('cantidad'))['s'] or 0
            )
            if total_plancha > 0:
                if ya_finalizado_otras_filas + cantidad > total_plancha:
                    raise serializers.ValidationError(
                        "La cantidad finalizada excede lo recibido de Plancha."
                    )
                return data

            total_pulido = (
                RegistroProduccion.objects
                .filter(producto_id=producto_id, modulo=6)
                .aggregate(s=Sum('cantidad'))['s'] or 0
            )
            if ya_finalizado_otras_filas + cantidad > total_pulido:
                raise serializers.ValidationError(
                    "La cantidad finalizada excede lo recibido de Pulido."
                )
            return data

        # ---------- MÓDULO 6: Pulido puede recibir parcialmente de 3,4,5 ----------
        if modulo == 6:
            total_entrada = (
                RegistroProduccion.objects
                .filter(producto_id=producto_id, modulo__in=[3, 4, 5])
                .aggregate(s=Sum('cantidad'))['s'] or 0
            )
            total_registrado_otras_filas = (
                RegistroProduccion.objects
                .filter(producto_id=producto_id, modulo=6)
                .exclude(pk=self.instance.pk if self.instance else None)
                .aggregate(s=Sum('cantidad'))['s'] or 0
            )
            if total_registrado_otras_filas + cantidad > total_entrada:
                raise serializers.ValidationError(
                    f"La cantidad total en Pulido no debe superar lo recibido de Módulo 1, Módulo 2 y Talleres Satélite (máx {total_entrada})."
                )
            return data

        # ---------- MÓDULO 7: Plancha puede recibir parcialmente de Pulido (6) ----------
        if modulo == 7:
            total_pulido = (
                RegistroProduccion.objects
                .filter(producto_id=producto_id, modulo=6)
                .aggregate(s=Sum('cantidad'))['s'] or 0
            )
            total_plancha_otras_filas = (
                RegistroProduccion.objects
                .filter(producto_id=producto_id, modulo=7)
                .exclude(pk=self.instance.pk if self.instance else None)
                .aggregate(s=Sum('cantidad'))['s'] or 0
            )
            if total_plancha_otras_filas + cantidad > total_pulido:
                raise serializers.ValidationError(
                    f"La suma total registrada en Plancha no puede superar lo recibido en Pulido ({total_pulido})."
                )
            return data

        # Por defecto (si algún módulo no entra en los anteriores)
        return data
