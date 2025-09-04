import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, Home, Sun, Moon, Filter } from "lucide-react";
import ModuloForm from "./ModuloForm";
import { motion } from "framer-motion";
import { getTotalesPorModulo } from "../api/totales";
import * as XLSX from "xlsx"; // Asegúrate de instalar xlsx: npm install xlsx

const modulos = [
  { id: 1, nombre: "Total a Producir", color: "#fde047", tipo: "general" },
  { id: 2, nombre: "Área de Integración", color: "#4ade80", tipo: "etiquetado" },
  { id: 3, nombre: "Módulo 1", color: "#c4b5fd", tipo: "modulo" },
  { id: 4, nombre: "Módulo 2", color: "#93c5fd", tipo: "modulo" },
  { id: 5, nombre: "Talleres Satélite", color: "#fdba74", tipo: "satélite" },
  { id: 6, nombre: "Pulido", color: "#f87171", tipo: "acabado" },
  { id: 7, nombre: "Plancha", color: "#f9a8d4", tipo: "acabado" },
  { id: 8, nombre: "Terminado", color: "#38bdf8", tipo: "finalizado" },
];

// ejemplo rápido; ajusta a tu API real
const getRegisters = (token) =>
  axios.get("http://localhost:8000/api/modulos/", {
    headers: { Authorization: `Bearer ${token}` },
  });

// Utilidad para manejar registros ocultos en localStorage
function getOcultosPorModulo() {
  try {
    return JSON.parse(localStorage.getItem("ocultosPorModulo") || '{}');
  } catch {
    return {};
  }
}
function setOcultosPorModulo(obj) {
  localStorage.setItem("ocultosPorModulo", JSON.stringify(obj));
}

export default function RegisterList() {
  const [userRole, setUserRole] = useState(localStorage.getItem("userRole") || "operador");
  const [username, setUsername] = useState(localStorage.getItem("username") || "");
  const [moduloActivo, setModuloActivo] = useState(null);
  const [darkMode, setDarkMode] = useState(false);
  const [filtroTipo, setFiltroTipo] = useState("todos");
  const [registers, setRegisters] = useState([]);
  const [showConfirm, setShowConfirm] = useState(false);
  const [registroAEliminar, setRegistroAEliminar] = useState(null);
  const [filtroProducto, setFiltroProducto] = useState("");
  const [totalesModulo, setTotalesModulo] = useState({});
  const [ocultosPorModulo, setOcultosPorModuloState] = useState(getOcultosPorModulo());
  const [showReportes, setShowReportes] = useState(false);
  const [tipoReporte, setTipoReporte] = useState(null);
  const [filtroFechaDesde, setFiltroFechaDesde] = useState("");
  const [filtroFechaHasta, setFiltroFechaHasta] = useState("");
  const [seleccionados, setSeleccionados] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const storedToken = localStorage.getItem("accessToken");
    if (!storedToken) navigate("/");
  }, [navigate]);

  // Sincronizar ocultosPorModulo con localStorage
  useEffect(() => {
    setOcultosPorModuloState(getOcultosPorModulo());
  }, []);

  const loadRegisters = async () => {
    const token = localStorage.getItem("accessToken");
    if (!token) return;
    try {
      const response = await getRegisters(token);
      setRegisters(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Error cargando registros:", error);
    }
  };

  useEffect(() => {
    loadRegisters();
    const fetchTotales = async () => {
      const token = localStorage.getItem("accessToken");
      if (!token) return;
      try {
        const totales = await getTotalesPorModulo(token);
        setTotalesModulo(totales);
      } catch (e) {
        setTotalesModulo({});
      }
    };
    fetchTotales();
    setOcultosPorModuloState(getOcultosPorModulo());
  }, []);

  const modulosFiltrados =
    filtroTipo === "todos" ? modulos : modulos.filter((mod) => mod.tipo === filtroTipo);

  // KPIs para Finalizado (si tu endpoint /api/modulos/ devuelve todos los módulos)
  const totalAProducir = registers
    .filter((r) => r.modulo === 1)
    .reduce((acc, r) => acc + (r.cantidad || 0), 0);

  const totalFinalizado = registers
    .filter((r) => r.modulo === 8)
    .reduce((acc, r) => acc + (r.cantidad || 0), 0);

  const mostrarSoloFinalizado =
    filtroTipo === "finalizado" || modulos.find((m) => m.id === moduloActivo)?.id === 8;

  if (moduloActivo && moduloActivo !== 8) {
    const modulo = modulos.find((m) => m.id === moduloActivo);
    return (
      <div className="p-4 min-h-screen bg-gradient-to-br from-gray-50 to-gray-200 dark:from-gray-800 dark:to-gray-900 text-gray-900 dark:text-white transition-colors">
        <button
          type="button"
          onClick={() => setModuloActivo(null)}
          className="flex items-center gap-2 mb-6 text-blue-600 hover:text-blue-800 dark:text-blue-400"
        >
          <ArrowLeft size={20} /> Volver al panel
        </button>
        <div className="bg-white dark:bg-gray-800 shadow-xl rounded-2xl p-6">
          <ModuloForm
            modulo={modulo.id}
            nombreModulo={modulo.nombre}
            userRole={userRole}
            onRegistroCambiado={loadRegisters}
          />
        </div>
      </div>
    );
  }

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
      label: "Reporte de registros (Register List)",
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
      label: "Reporte de terminado (toda la información)",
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
    <div className="min-h-screen flex bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 text-gray-800 dark:text-gray-100 transition-colors">
      {/* Sidebar izquierda */}
      <aside className="w-16 md:w-20 bg-white dark:bg-gray-900 shadow-md flex flex-col items-center py-6 space-y-6">
        {/* Puedes agregar aquí si quieres mostrarlo en el sidebar */}
      </aside>

      {/* Contenido principal */}
      <div className="flex-1 relative p-6">
        {/* Barra superior */}
        <header className="fixed top-0 left-16 md:left-20 right-0 z-10 bg-white dark:bg-gray-900 shadow-md flex justify-between items-center px-6 py-3">
          {/* IZQUIERDA: Título y botón REPORTES */}
          <div className="flex-1 flex justify-start items-center gap-4">
            <h1 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-white uppercase tracking-wider">
              REGISTROS DE PRODUCCIÓN
            </h1>
            <button
              className="ml-4 px-4 py-2 bg-blue-600 hover:bg-blue-800 text-white rounded-lg font-semibold"
              onClick={() => navigate("/reportes")}
            >
              REPORTES
            </button>
          </div>
          {/* DERECHA: Usuario y rol */}
          <div className="flex items-center gap-4">
            <span className="font-semibold text-blue-700 dark:text-blue-300">
              Usuario: {username || "Desconocido"}
            </span>
            <span className="text-sm opacity-70">
              Rol: {userRole}
            </span>
          </div>
        </header>

        {/* Modal de reportes */}
        {showReportes && (
          <div className="fixed inset-0 z-50 flex items-start justify-center bg-black bg-opacity-40 pt-24">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8 max-w-4xl w-full">
              <h2 className="text-2xl font-bold mb-4 text-blue-700 dark:text-blue-300">Reportes</h2>
              <div className="flex gap-4 mb-4">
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
                <button
                  className="ml-auto px-4 py-2 bg-red-600 hover:bg-red-800 text-white rounded-lg"
                  onClick={() => setShowReportes(false)}
                >
                  Cerrar
                </button>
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
                <div className="overflow-x-auto">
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
                    className="bg-green-600 hover:bg-green-800 text-white px-6 py-2 rounded-lg font-semibold"
                    onClick={() =>
                      descargarExcel(reportes.find((r) => r.key === tipoReporte))
                    }
                    disabled={seleccionados.length === 0}
                  >
                    Descargar seleccionados en Excel
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Separación para evitar que la cabecera tape contenido */}
        <div className="mt-20">
          <div className="flex gap-3 mb-6 items-center">
            <Filter size={18} />
            <select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
              className="p-2 border rounded-xl dark:bg-gray-700 dark:text-white"
            >
              <option value="todos">Todos</option>
              <option value="modulo">Módulos</option>
              <option value="etiquetado">Etiquetado</option>
              <option value="acabado">Acabado</option>
              <option value="satélite">Satélite</option>
              <option value="finalizado">Finalizado</option>
            </select>
          </div>

          {/* TABLERO FINALIZADO */}
          {mostrarSoloFinalizado ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6">
              <h2 className="text-2xl font-bold mb-4 text-blue-700 dark:text-blue-300">Tablero de Finalizados</h2>
              <div className="flex flex-col md:flex-row gap-6 mb-6">
                <div className="flex-1 bg-blue-100 dark:bg-blue-900 rounded-xl p-4 text-blue-900 dark:text-blue-200 shadow">
                  <p className="font-semibold">Total a Producir:</p>
                  <p className="text-2xl font-bold">{totalAProducir}</p>
                </div>
                <div className="flex-1 bg-cyan-100 dark:bg-cyan-900 rounded-xl p-4 text-cyan-900 dark:text-cyan-200 shadow">
                  <p className="font-semibold">Total Finalizado:</p>
                  <p className="text-2xl font-bold">{totalFinalizado}</p>
                </div>
                <div className="flex-1 bg-green-100 dark:bg-green-900 rounded-xl p-4 text-green-900 dark:text-green-200 shadow">
                  <p className="font-semibold">Restante:</p>
                  <p className="text-2xl font-bold">{totalAProducir - totalFinalizado}</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full bg-white dark:bg-gray-800 rounded-xl shadow">
                  <thead>
                    <tr>
                      <th className="py-2 px-4 border-b">ID</th>
                      <th className="py-2 px-4 border-b">Producto</th>
                      <th className="py-2 px-4 border-b">Cantidad</th>
                      <th className="py-2 px-4 border-b">Usuario</th>
                      <th className="py-2 px-4 border-b">Fecha</th>
                      <th className="py-2 px-4 border-b">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {registers
                      .filter((r) => r.modulo === 8)
                      .map((register) => (
                        <tr key={register.id} className="hover:bg-blue-50 dark:hover:bg-blue-900">
                          <td className="py-2 px-4 border-b">{register.id}</td>
                          <td className="py-2 px-4 border-b">{register.producto_id}</td>
                          <td className="py-2 px-4 border-b">{register.cantidad}</td>
                          <td className="py-2 px-4 border-b">{register.usuario_nombre || "N/A"}</td>
                          <td className="py-2 px-4 border-b">
                            {register.fecha ? new Date(register.fecha).toLocaleString() : ""}
                          </td>
                          <td className="py-2 px-4 border-b">
                            {/* SOLO admin puede eliminar en Finalizado */}
                            {(userRole === "admin" || userRole === "operador") && (
                              <button
                                onClick={() => {
                                  setRegistroAEliminar(register);
                                  setShowConfirm(true);
                                }}
                                className="text-red-600 hover:underline font-semibold"
                              >
                                Eliminar
                              </button>
                            )}
      {/* Modal de confirmación para eliminar registro finalizado */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-xl shadow-lg p-8 max-w-sm w-full text-center">
            <h2 className="text-xl font-bold mb-4 text-gray-800">¿Seguro desea eliminar este registro?</h2>
            <p className="mb-6 text-gray-600">Esta acción no se puede deshacer.</p>
            <div className="flex justify-center gap-6">
              <button
                className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-6 rounded"
                onClick={async () => {
                  if (!registroAEliminar) return;
                  const token = localStorage.getItem("accessToken");
                  try {
                    await fetch(`http://localhost:8000/api/modulos/${registroAEliminar.id}/`, {
                      method: "DELETE",
                      headers: { Authorization: `Bearer ${token}` },
                    });
                    setShowConfirm(false);
                    setRegistroAEliminar(null);
                    await loadRegisters();
                  } catch (e) {
                    setShowConfirm(false);
                    setRegistroAEliminar(null);
                  }
                }}
              >
                Sí
              </button>
              <button
                className="bg-gray-300 hover:bg-gray-400 text-gray-800 font-semibold py-2 px-6 rounded"
                onClick={() => {
                  setShowConfirm(false);
                  setRegistroAEliminar(null);
                }}
              >
                No
              </button>
            </div>
          </div>
        </div>
      )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {modulosFiltrados.map((modulo) => {
                  // Calcular total visual restando los registros ocultos
                  // Si hay un total visual guardado en localStorage (calculado en ModuloForm), úsalo
                  let totalVisual = null;
                  try {
                    const key = `total_modulo_visual_${modulo.id}`;
                    const guardado = localStorage.getItem(key);
                    if (guardado !== null) {
                      totalVisual = parseInt(guardado, 10);
                    }
                  } catch {}
                  if (totalVisual === null) {
                    // fallback: calcula restando ocultos
                    const totalModulo = totalesModulo[modulo.id] || 0;
                    const ocultos = ocultosPorModulo[modulo.id] || [];
                    const registrosOcultos = registers.filter(r => r.modulo === modulo.id && ocultos.includes(r.id));
                    const sumaOcultos = registrosOcultos.reduce((acc, r) => acc + (r.cantidad || 0), 0);
                    totalVisual = totalModulo - sumaOcultos;
                  }
                  return (
                    <motion.div
                      key={modulo.id}
                      whileHover={{ scale: 1.05 }}
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      onClick={() => setModuloActivo(modulo.id)}
                      className="rounded-2xl shadow-md p-6 cursor-pointer flex items-center justify-between relative"
                      style={{ backgroundColor: modulo.color, opacity: 0.9, minHeight: 90 }}
                    >
                      <div className="flex-1">
                        <h2 className="text-xl font-semibold flex items-center gap-2">
                          {modulo.nombre}
                        </h2>
                        <p className="text-sm mt-2 opacity-80">
                          Haz clic para registrar información
                        </p>
                      </div>
                      {/* Línea divisoria */}
                      <div className="h-14 w-px bg-gray-400 mx-4 opacity-60 hidden sm:block" style={{ minHeight: 56 }} />
                      {/* Total a la derecha */}
                      <div className="flex flex-col items-end min-w-[60px]">
                        <span className="text-2xl font-bold tracking-wider">
                          {totalVisual}
                        </span>
                        <span className="text-xs opacity-70">Total</span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Lista de registros (resumen) */}
              <div className="mt-10">
                <h2 className="text-2xl font-bold mb-4">GRUPO S&M🍀</h2>
                {/* Filtro de producto */}
                <input
                  type="text"
                  value={filtroProducto}
                  onChange={e => setFiltroProducto(e.target.value)}
                  placeholder="Buscar por producto..."
                  className="mb-4 p-2 border border-blue-300 rounded-lg w-full max-w-xs text-sm"
                />
                <div className="grid gap-4">
                  {registers
                    .filter(register =>
                      filtroProducto.trim() === "" ||
                      (register.producto_id && register.producto_id.toLowerCase().includes(filtroProducto.toLowerCase()))
                    )
                    .map((register) => {
                      const moduloInfo = modulos.find((m) => m.id === register.modulo);
                      const isFinalizado = moduloInfo && moduloInfo.id === 8;
                      return (
                        <div
                          key={register.id}
                          className="p-4 rounded-lg shadow-md text-white"
                          style={
                            isFinalizado
                              ? { backgroundColor: "#38bdf8", color: "#0c4a6e" }
                              : { backgroundColor: "#0ea5e9" }
                          }
                        >
                          <p><strong>Producto:</strong> {register.producto_id}</p>
                          <p><strong>Cantidad:</strong> {register.cantidad}</p>
                          {moduloInfo && (
                            <p><strong>Módulo:</strong> {moduloInfo.nombre}</p>
                          )}
                          <p><strong>Fecha:</strong> {register.fecha ? new Date(register.fecha).toLocaleString() : ""}</p>
                        </div>
                      );
                    })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Botón flotante para volver al inicio */}
        <button
          onClick={() => navigate("/")}
          className="fixed bottom-6 right-6 bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-full shadow-lg flex items-center gap-2 transition-transform hover:scale-105"
        >
          <Home size={20} /> Cerrar sesión
        </button>
      </div>
    </div>
  );
}
