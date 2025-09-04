import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import axios from "axios";

const modulos = [
  { id: 1, nombre: "Total a Producir" },
  { id: 2, nombre: "Área de Etiquetado" },
  { id: 3, nombre: "Módulo 1" },
  { id: 4, nombre: "Módulo 2" },
  { id: 5, nombre: "Talleres Satélite" },
  { id: 6, nombre: "Pulido" },
  { id: 7, nombre: "Plancha" },
  { id: 8, nombre: "Terminado" },
];

export default function Reportes() {
  const [registers, setRegisters] = useState([]);
  const [tipoReporte, setTipoReporte] = useState("registerlist");
  const [filtroFechaDesde, setFiltroFechaDesde] = useState("");
  const [filtroFechaHasta, setFiltroFechaHasta] = useState("");
  const [seleccionados, setSeleccionados] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem("accessToken");
      if (!token) return;
      try {
        const res = await axios.get("http://localhost:8000/api/modulos/", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setRegisters(Array.isArray(res.data) ? res.data : []);
      } catch {
        setRegisters([]);
      }
    };
    fetchData();
  }, []);

  // Filtrar por fechas
  const filtrarPorFecha = (lista) => {
    if (!filtroFechaDesde && !filtroFechaHasta) return lista;
    return lista.filter((r) => {
      const fecha = r.fecha ? new Date(r.fecha) : null;
      if (!fecha) return false;
      const desde = filtroFechaDesde ? new Date(filtroFechaDesde) : null;
      const hasta = filtroFechaHasta ? new Date(filtroFechaHasta) : null;
      if (desde && fecha < desde) return false;
      if (hasta && fecha > hasta) return false;
      return true;
    });
  };

  // Reportes
  const reportes = [
    {
      key: "registerlist",
      label: "Reporte de registros",
      data: filtrarPorFecha(registers),
      columns: ["id", "producto_id", "cantidad", "modulo", "usuario_nombre", "fecha"],
    },
    {
      key: "modulos",
      label: "Reporte por módulo",
      data: modulos
        .map((mod) =>
          filtrarPorFecha(registers.filter((r) => r.modulo === mod.id)).map((r) => ({
            ...r,
            modulo_nombre: mod.nombre,
          }))
        )
        .flat(),
      columns: ["id", "producto_id", "cantidad", "modulo_nombre", "usuario_nombre", "fecha"],
    },
    {
      key: "terminado",
      label: "Reporte de terminado",
      data: filtrarPorFecha(registers.filter((r) => r.modulo === 8)),
      columns: ["id", "producto_id", "cantidad", "modulo", "usuario_nombre", "fecha"],
    },
  ];

  // Descargar en Excel
  const descargarExcel = (reporte) => {
    const data = reporte.data.filter((r) => seleccionados.includes(r.id));
    if (data.length === 0) return;
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Reporte");
    XLSX.writeFile(wb, `${reporte.label}.xlsx`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 text-gray-800 dark:text-gray-100 transition-colors">
      <header className="flex items-center justify-between px-8 py-6 bg-white dark:bg-gray-900 shadow">
        <div className="flex items-center gap-6">
          <button
            className="px-4 py-2 bg-blue-600 hover:bg-blue-800 text-white rounded-lg font-semibold"
            onClick={() => navigate("/dashboard")}
          >
            Volver al panel
          </button>
          <h1 className="text-2xl font-bold text-blue-700 dark:text-blue-300 uppercase tracking-wider">
            REPORTES
          </h1>
        </div>
      </header>
      <main className="max-w-6xl mx-auto py-10 px-4">
        <div className="flex gap-4 mb-6">
          {reportes.map((r) => (
            <button
              key={r.key}
              className={`px-4 py-2 rounded-lg font-semibold border ${
                tipoReporte === r.key
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-white"
              }`}
              onClick={() => {
                setTipoReporte(r.key);
                setSeleccionados([]);
              }}
            >
              {r.label}
            </button>
          ))}
        </div>
        {/* Filtros de fecha */}
        <div className="flex gap-4 mb-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Desde:</label>
            <input
              type="date"
              value={filtroFechaDesde}
              onChange={(e) => setFiltroFechaDesde(e.target.value)}
              className="border rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Hasta:</label>
            <input
              type="date"
              value={filtroFechaHasta}
              onChange={(e) => setFiltroFechaHasta(e.target.value)}
              className="border rounded px-2 py-1"
            />
          </div>
        </div>
        {/* Tabla de reporte */}
        {tipoReporte && (
          <div className="overflow-x-auto max-h-[70vh] overflow-y-auto rounded-xl shadow">
            <table className="min-w-full bg-white dark:bg-gray-900 rounded-xl shadow mb-4">
              <thead>
                <tr>
                  <th className="py-2 px-4 border-b">
                    <input
                      type="checkbox"
                      checked={
                        reportes
                          .find((r) => r.key === tipoReporte)
                          .data.every((row) => seleccionados.includes(row.id))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSeleccionados(
                            reportes
                              .find((r) => r.key === tipoReporte)
                              .data.map((row) => row.id)
                          );
                        } else {
                          setSeleccionados([]);
                        }
                      }}
                    />
                  </th>
                  {reportes
                    .find((r) => r.key === tipoReporte)
                    .columns.map((col) => (
                      <th key={col} className="py-2 px-4 border-b">
                        {col.replace(/_/g, " ").toUpperCase()}
                      </th>
                    ))}
                </tr>
              </thead>
              <tbody>
                {reportes
                  .find((r) => r.key === tipoReporte)
                  .data.map((row) => (
                    <tr key={row.id} className="hover:bg-blue-50 dark:hover:bg-blue-900">
                      <td className="py-2 px-4 border-b">
                        <input
                          type="checkbox"
                          checked={seleccionados.includes(row.id)}
                          onChange={() => {
                            setSeleccionados((prev) =>
                              prev.includes(row.id)
                                ? prev.filter((id) => id !== row.id)
                                : [...prev, row.id]
                            );
                          }}
                        />
                      </td>
                      {reportes
                        .find((r) => r.key === tipoReporte)
                        .columns.map((col) => (
                          <td key={col} className="py-2 px-4 border-b">
                            {row[col]}
                          </td>
                        ))}
                    </tr>
                  ))}
              </tbody>
            </table>
            <button
              className="bg-green-600 hover:bg-green-800 text-white px-6 py-2 rounded-lg font-semibold mb-4"
              onClick={() =>
                descargarExcel(reportes.find((r) => r.key === tipoReporte))
              }
              disabled={seleccionados.length === 0}
            >
              Descargar seleccionados en Excel
            </button>
          </div>
        )}
      </main>
    </div>
  );
}