from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from .models import RegistroProduccion, TotalesModulo
from django.db import models

@receiver(post_save, sender=RegistroProduccion)
def actualizar_totales_modulo_save(sender, instance, created, **kwargs):
    modulo = instance.modulo
    producto_id = instance.producto_id
    total = RegistroProduccion.objects.filter(modulo=modulo, producto_id=producto_id).aggregate(models.Sum('cantidad'))['cantidad__sum'] or 0
    TotalesModulo.objects.update_or_create(
        modulo=modulo,
        producto_id=producto_id,
        defaults={'total_cantidad': total}
    )

@receiver(post_delete, sender=RegistroProduccion)
def actualizar_totales_modulo_delete(sender, instance, **kwargs):
    modulo = instance.modulo
    producto_id = instance.producto_id
    total = RegistroProduccion.objects.filter(modulo=modulo, producto_id=producto_id).aggregate(models.Sum('cantidad'))['cantidad__sum'] or 0
    if total == 0:
        TotalesModulo.objects.filter(modulo=modulo, producto_id=producto_id).delete()
    else:
        TotalesModulo.objects.update_or_create(
            modulo=modulo,
            producto_id=producto_id,
            defaults={'total_cantidad': total}
        )
