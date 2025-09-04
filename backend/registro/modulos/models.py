
from django.db import models
from usuarios.models import Usuario

MODULOS = [
    (1, "Total a Producir"),
    (2, "Área de Etiquetado"),
    (3, "Módulo 1"),
    (4, "Módulo 2"),
    (5, "Pulido"),
    (6, "Plancha"),
    (7, "Talleres Satélite"),
    (8, "Finalizado"),
]

class NotaModulo(models.Model):
    modulo = models.IntegerField(choices=MODULOS)
    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE)
    texto = models.TextField()
    fecha_hora = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Nota de {self.usuario} en módulo {self.get_modulo_display()} - {self.fecha_hora}"

class RegistroProduccion(models.Model):
    modulo = models.IntegerField(choices=MODULOS)
    producto_id = models.CharField(max_length=100, null=True, blank=True)
    cantidad = models.PositiveIntegerField()
    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE)
    fecha = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['modulo', 'producto_id'],
                name='unique_producto_por_modulo_except_pulido',
                condition=~models.Q(modulo=6)
            )
        ]

    def __str__(self):
        return f"{self.producto_id} - M{self.modulo} - {self.cantidad}"

class TotalesModulo(models.Model):
    modulo = models.IntegerField(choices=MODULOS)
    producto_id = models.CharField(max_length=100, null=True, blank=True)
    total_cantidad = models.PositiveIntegerField(default=0)
    ultima_actualizacion = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('modulo', 'producto_id') 
    
    