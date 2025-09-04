from rest_framework import permissions

class IsAdminOrReadCreateOnly(permissions.BasePermission):
    """
    Permite solo a administradores actualizar/eliminar.
    Operadores solo pueden ver y crear.
    """

    def has_permission(self, request, view):
        # SAFE_METHODS = GET, HEAD, OPTIONS
        if request.method in permissions.SAFE_METHODS or request.method == "POST":
            return True
        # Para PUT, PATCH, DELETE: solo admin
        return hasattr(request.user, "rol") and request.user.rol == "admin"
    
    