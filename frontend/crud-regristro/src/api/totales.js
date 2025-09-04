// Utilidad para obtener totales por módulo desde la API de totales
import axios from "axios";

export async function getTotalesPorModulo(token) {
  const response = await axios.get("http://localhost:8000/api/modulos/totales/", {
    headers: { Authorization: `Bearer ${token}` },
  });
  // Sumar todos los productos por módulo
  const totales = {};
  for (const t of response.data) {
    const modulo = t.modulo;
    if (!totales[modulo]) totales[modulo] = 0;
    totales[modulo] += t.total_cantidad;
  }
  return totales;
}
