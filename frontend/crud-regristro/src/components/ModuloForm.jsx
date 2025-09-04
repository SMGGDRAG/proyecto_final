import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const ModuloForm = ({ modulo, nombreModulo, userRole, onRegistroCambiado }) => {
  // Filtro para registros actuales
  const [filtroProducto, setFiltroProducto] = useState("");
  const [productoId, setProductoId] = useState("");
  const [cantidad, setCantidad] = useState(0);
  // Para autocompletar cantidad en Plancha
  useEffect(() => {
    if (modulo === 7 && productoId) {
      // Buscar total en Pulido (6) y total ya registrado en Plancha (7)
      const token = localStorage.getItem("accessToken");
      const auth = token ? { Authorization: `Bearer ${token}` } : {};
      const fetchPendiente = async () => {
        try {
          const [pulidoRes, planchaRes] = await Promise.all([
            fetch(`http://localhost:8000/api/modulos/?modulo=6&producto_id=${productoId}`, { headers: { "Content-Type": "application/json", ...auth } }),
            fetch(`http://localhost:8000/api/modulos/?modulo=7&producto_id=${productoId}`, { headers: { "Content-Type": "application/json", ...auth } })
          ]);
          const pulido = await pulidoRes.json();
          const plancha = await planchaRes.json();
          const totalPulido = Array.isArray(pulido) ? pulido.reduce((acc, r) => acc + (r.cantidad || 0), 0) : 0;
          const totalPlancha = Array.isArray(plancha) ? plancha.reduce((acc, r) => acc + (r.cantidad || 0), 0) : 0;
          const pendiente = totalPulido - totalPlancha;
          setCantidad(pendiente > 0 ? pendiente : 0);
        } catch {
          setCantidad(0);
        }
      };
      fetchPendiente();
    }
  }, [modulo, productoId]);
  const [idsDisponibles, setIdsDisponibles] = useState([]);
  const [mensaje, setMensaje] = useState("");
  const [registros, setRegistros] = useState([]);
  const [editId, setEditId] = useState(null);
  // Manejo de registros ocultos persistentes por módulo en localStorage
  const keyOcultos = `ocultos_modulo_${modulo}`;
  const navigate = useNavigate();
  const [ocultos, setOcultos] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(keyOcultos) || '[]');
    } catch {
      return [];
    }
  });

  // Guardar en localStorage cada vez que cambian los ocultos
  useEffect(() => {
    localStorage.setItem(keyOcultos, JSON.stringify(ocultos));
  }, [ocultos, keyOcultos]);

  const [nota, setNota] = useState("");
  const [notas, setNotas] = useState([]);
  const [filtroNota, setFiltroNota] = useState("");

  // Cargar notas del backend al montar o cambiar de módulo
  useEffect(() => {
    const cargarNotas = async () => {
      const token = localStorage.getItem("accessToken");
      const auth = token ? { Authorization: `Bearer ${token}` } : {};
      try {
        const res = await fetch(`http://localhost:8000/api/modulos/notas/?modulo=${modulo}`, {
          headers: { "Content-Type": "application/json", ...auth },
        });
        if (!res.ok) {
          setNotas([]);
          return;
        }
        const data = await res.json();
        // Ordenar descendente por fecha_hora
        setNotas(Array.isArray(data) ? data.sort((a, b) => new Date(b.fecha_hora) - new Date(a.fecha_hora)) : []);
      } catch (err) {
        setNotas([]);
      }
    };
    cargarNotas();
  }, [modulo]);

  // Flujo: de dónde debe venir el SO para cada módulo actual
  const fuentes = {
    2: [1],       // Etiquetado recibe de Total a Producir
    3: [2],       // Módulo 1 recibe de Etiquetado
    4: [2],       // Módulo 2 recibe de Etiquetado
    5: [2],       // Satélite recibe de Etiquetado
    6: [3, 4, 5], // Pulido recibe de 3,4,5
    7: [6],       // Plancha recibe de Pulido
    8: [7],       // Finalizado (si lo usas) recibe de Plancha
  };

  // Cargar IDs del/los módulo(s) anterior(es) y registros del módulo actual
  useEffect(() => {
    const cargarDatos = async () => {
      setMensaje("");
      const token = localStorage.getItem("accessToken");
      const auth = token ? { Authorization: `Bearer ${token}` } : {};

      try {
        // 1) IDs disponibles (solo si NO es módulo 1)
        if (modulo !== 1) {
          const fuentesOrigen = fuentes[modulo] || [];
          let allIds = [];

          for (let f of fuentesOrigen) {
            const res = await fetch(`http://localhost:8000/api/modulos/?modulo=${f}`, {
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
            });
            if (!res.ok) {
              // Si falla alguna fuente, seguimos con las otras para no romper
              console.warn(`No pude cargar IDs del módulo ${f}. Status: ${res.status}`);
              continue;
            }
            const data = await res.json();
            const lista = Array.isArray(data) ? data : [];
            allIds.push(...lista.map((item) => item.producto_id));
          }
          // quitar duplicados
          setIdsDisponibles([...new Set(allIds)]);
        } else {
          setIdsDisponibles([]); // módulo 1 no necesita IDs previos
        }

        // 2) Registros del módulo actual
        const resModulo = await fetch(`http://localhost:8000/api/modulos/?modulo=${modulo}`, {
          headers: {
            "Content-Type": "application/json",
            ...auth,
          },
        });
        if (!resModulo.ok) {
          console.warn(`No pude cargar registros del módulo ${modulo}. Status: ${resModulo.status}`);
          setRegistros([]); // evitar crash
        } else {
          const dataModulo = await resModulo.json();
          setRegistros(Array.isArray(dataModulo) ? dataModulo : []);
        }
      } catch (err) {
        console.error(err);
        setMensaje("Error al cargar datos.");
        // en caso de error, asegura estructuras
        setIdsDisponibles([]);
        setRegistros([]);
      }
    };

    cargarDatos();
  }, [modulo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMensaje("");
    const token = localStorage.getItem("accessToken");
    const auth = token ? { Authorization: `Bearer ${token}` } : {};

    const body = {
      modulo,
      producto_id: productoId,
      cantidad: parseInt(cantidad, 10),
    };

    try {
      if (editId) {
        // ACTUALIZAR
        const res = await fetch(`http://localhost:8000/api/modulos/${editId}/`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...auth,
          },
          body: JSON.stringify(body),
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          setMensaje(data?.detail || data?.non_field_errors?.[0] || "Error al actualizar");
          return;
        }

        setMensaje("Registro actualizado");
        setEditId(null);
        setProductoId("");
        setCantidad(0);
        setRegistros((prev) => prev.map((r) => (r.id === editId ? data : r)));
        onRegistroCambiado && onRegistroCambiado();
      } else {
        // CREAR
        const res = await fetch("http://localhost:8000/api/modulos/", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...auth,
          },
          body: JSON.stringify(body),
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          setMensaje(data?.detail || data?.non_field_errors?.[0] || "Error al registrar");
          return;
        }

        setMensaje("Registro exitoso");
        setProductoId("");
        setCantidad(0);
        setRegistros((prev) => [...prev, data]);
        onRegistroCambiado && onRegistroCambiado();
      }
    } catch (err) {
      console.error(err);
      setMensaje("No se pudo enviar el registro.");
    }
  };

  const handleEliminar = async (id) => {
    const token = localStorage.getItem("accessToken");
    const auth = token ? { Authorization: `Bearer ${token}` } : {};
    if (!window.confirm("¿Seguro que deseas eliminar este registro?")) return;

    try {
      const res = await fetch(`http://localhost:8000/api/modulos/${id}/`, {
        method: "DELETE",
        headers: { ...auth },
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setMensaje(data?.detail || "Error al eliminar");
        return;
      }
      setRegistros((prev) => prev.filter((r) => r.id !== id));
      setMensaje("Registro eliminado");
      onRegistroCambiado && onRegistroCambiado();
    } catch (err) {
      console.error(err);
      setMensaje("No se pudo eliminar.");
    }
  };

  const handleEditar = (registro) => {
    setEditId(registro.id);
    setProductoId(registro.producto_id);
    setCantidad(registro.cantidad);
    setMensaje("");
  };

  // Finalizar desde Plancha → crear registro en Finalizado (8)
  const handleFinalizar = async (registro) => {
    const token = localStorage.getItem("accessToken");
    const auth = token ? { Authorization: `Bearer ${token}` } : {};

    try {
      const res = await fetch("http://localhost:8000/api/modulos/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...auth,
        },
        body: JSON.stringify({
          modulo: 8,
          producto_id: registro.producto_id,
          cantidad: registro.cantidad,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMensaje(data?.detail || data?.non_field_errors?.[0] || "Error al finalizar");
        return;
      }

      setMensaje("¡Registro finalizado y movido a Finalizado!");
      onRegistroCambiado && onRegistroCambiado();

      // Si estás parado en módulo 8, refresca su lista
      if (modulo === 8) {
        const refresh = await fetch(`http://localhost:8000/api/modulos/?modulo=8`, {
          headers: { "Content-Type": "application/json", ...auth },
        });
        const list = await refresh.json().catch(() => []);
        setRegistros(Array.isArray(list) ? list : []);
      }
    } catch (err) {
      console.error(err);
      setMensaje("No se pudo finalizar.");
    }
  };

  // Totales
  const registrosArray = Array.isArray(registros) ? registros : [];
  // Filtrar los registros que no están ocultos visualmente
  const registrosVisibles = registrosArray.filter(r => !ocultos.includes(r.id));
  const sumaTotal = registrosVisibles.reduce((acc, r) => acc + (parseInt(r.cantidad, 10) || 0), 0);
  // Guardar el total visual en localStorage para que RegisterList lo use
  useEffect(() => {
    try {
      localStorage.setItem(`total_modulo_visual_${modulo}`, sumaTotal.toString());
    } catch {}
  }, [sumaTotal, modulo]);
  const totalModulo = registrosVisibles.reduce((acc, r) => acc + (r.cantidad || 0), 0);
  const totalPorProducto = registrosVisibles
    .filter((r) => r.producto_id === productoId)
    .reduce((acc, r) => acc + (r.cantidad || 0), 0);

  return (
    <div className="flex gap-6 mt-6">
      {/* Formulario + registros */}
      <div className="w-3/4 bg-white p-6 rounded-2xl shadow-md">
        <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">{nombreModulo}</h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Producto ID */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Producto ID</label>
            {modulo === 1 ? (
              <input
                type="text"
                className="border border-gray-300 rounded-lg p-2 w-full"
                value={productoId}
                onChange={(e) => setProductoId(e.target.value)}
                placeholder="Ingrese nuevo ID (SO)"
                required
              />
            ) : (
              <>
                {/* Autocompletado: escribe y elige IDs provenientes del módulo anterior */}
                <input
                  list={`idsDisponiblesList-${modulo}`}
                  className="border border-gray-300 rounded-lg p-2 w-full"
                  value={productoId}
                  onChange={(e) => setProductoId(e.target.value)}
                  placeholder="Escriba o seleccione un SO del módulo anterior"
                  required
                />
                <datalist id={`idsDisponiblesList-${modulo}`}>
                  {idsDisponibles.map((id) => (
                    <option key={id} value={id} />
                  ))}
                </datalist>
              </>
            )}
          </div>

          {/* Cantidad */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Cantidad</label>
            <input
              type="number"
              min={1}
              className="border border-gray-300 rounded-lg p-2 w-full"
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              required
              readOnly={modulo === 7}
            />
          </div>

          {/* Módulo (solo lectura) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Módulo</label>
            <input
              type="text"
              className="border border-gray-300 rounded-lg p-2 w-full bg-gray-100 cursor-not-allowed"
              value={modulo}
              readOnly
            />
          </div>

          {/* Botón principal */}
          <button
            type="submit"
            className={`w-full ${
              editId ? "bg-blue-600 hover:bg-blue-800" : "bg-green-600 hover:bg-green-800"
            } text-white font-semibold py-2 px-4 rounded-lg`}
          >
            {editId ? "Actualizar" : "Registrar"}
          </button>

          {/* Total del módulo */}
          <div className="text-center mt-2 text-lg font-semibold text-blue-700">
            Total registrado en este módulo: {sumaTotal}
          </div>

          {/* Cancelar edición */}
          {editId && (
            <button
              type="button"
              className="w-full bg-gray-400 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg"
              onClick={() => {
                setEditId(null);
                setProductoId("");
                setCantidad(0);
                setMensaje("");
              }}
            >
              Cancelar edición
            </button>
          )}

          {/* Mensajes */}
          {mensaje && <p className="text-sm text-red-600 text-center">{mensaje}</p>}
        </form>

        {/* Extra para Finalizado */}
        {modulo === 8 && (
          <div className="mt-4 text-center">
            <h3 className="text-lg font-semibold">
              Total Finalizado (módulo 8): <span className="text-blue-600">{totalModulo}</span> unidades
            </h3>
            {productoId && (
              <p className="text-sm text-gray-600">
                Para {productoId}: <b>{totalPorProducto}</b> unidades
              </p>
            )}
            {/* Botón azul redondeado para volver al panel */}
            <button
              className="mt-6 bg-blue-600 hover:bg-blue-800 text-white font-semibold py-2 px-8 rounded-full shadow transition"
              onClick={() => navigate('/dashboard')}
              type="button"
            >
              Volver al panel
            </button>
          </div>
        )}

        {/* Lista de registros */}
        <div className="mt-10">
          <h3 className="text-xl font-semibold text-blue-800 mb-6 text-center">Registros actuales</h3>
          {/* Filtro para registros actuales */}
          <input
            type="text"
            value={filtroProducto}
            onChange={e => setFiltroProducto(e.target.value)}
            placeholder="Buscar en registros..."
            className="w-full border border-blue-300 rounded-lg p-2 mb-3 text-sm"
          />
          <ul className="bg-gray-100 rounded-xl p-4 space-y-4 max-h-60 overflow-y-auto">
            {/* Mostrar registros visibles */}
            {registrosArray
              .filter((r) =>
                !ocultos.includes(r.id) &&
                (
                  filtroProducto.trim() === "" ||
                  (r.producto_id && r.producto_id.toLowerCase().includes(filtroProducto.toLowerCase())) ||
                  (r.fecha && r.fecha.toLowerCase().includes(filtroProducto.toLowerCase())) ||
                  (r.cantidad && r.cantidad.toString().includes(filtroProducto))
                )
              )
              .map((r) => (
                <li
                  key={r.id ?? `${r.producto_id}-${r.fecha}`}
                  className="flex justify-between items-center bg-white p-3 rounded-lg shadow-sm"
                >
                  <span className="text-gray-700 text-sm">
                    {r.producto_id} — {r.cantidad} unidades — {r.fecha?.split("T")[0]}
                  </span>
                  <div className="flex space-x-2">
                    {/* Actualizar */}
                    {modulo !== 8 && (
                      <button
                        className="text-blue-600 hover:underline"
                        onClick={() => handleEditar(r)}
                        type="button"
                      >
                        Actualizar
                      </button>
                    )}
                    {/* Eliminar */}
                    {(modulo !== 8 || userRole === "admin") && (
                      <button
                        className="text-red-600 hover:underline"
                        onClick={() => handleEliminar(r.id)}
                        type="button"
                      >
                        Eliminar
                      </button>
                    )}
                    {/* FINALIZAR solo visible en Plancha (7) */}
                    {modulo === 7 && (
                      <button
                        className="text-cyan-700 hover:underline font-bold"
                        onClick={() => handleFinalizar(r)}
                        type="button"
                      >
                        FINALIZAR
                      </button>
                    )}
                    {/* SIGUIENTE: para todos los roles y módulos excepto 8 */}
                    {modulo !== 8 && (
                      <button
                        className="text-green-700 hover:underline font-bold"
                        onClick={() => setOcultos((prev) => {
                          const nuevos = [...prev, r.id];
                          localStorage.setItem(keyOcultos, JSON.stringify(nuevos));
                          return nuevos;
                        })}
                        type="button"
                      >
                        SIGUIENTE
                      </button>
                    )}
                  </div>
                </li>
              ))}

            {/* Mostrar registros ocultos con opción de reaparecer */}
            {registrosArray
              .filter((r) =>
                ocultos.includes(r.id) &&
                (
                  filtroProducto.trim() === "" ||
                  (r.producto_id && r.producto_id.toLowerCase().includes(filtroProducto.toLowerCase())) ||
                  (r.fecha && r.fecha.toLowerCase().includes(filtroProducto.toLowerCase())) ||
                  (r.cantidad && r.cantidad.toString().includes(filtroProducto))
                )
              )
              .map((r) => (
                <li
                  key={r.id ?? `${r.producto_id}-${r.fecha}`}
                  className="flex justify-between items-center bg-yellow-50 p-3 rounded-lg shadow-sm opacity-60"
                >
                  <span className="text-gray-500 text-sm italic">
                    {r.producto_id} — {r.cantidad} unidades — {r.fecha?.split("T")[0]} (oculto)
                  </span>
                  <div className="flex space-x-2">
                    {/* REAPARECER: solo para registros ocultos */}
                    {modulo !== 8 && (
                      <button
                        className="text-yellow-700 hover:underline font-bold"
                        onClick={() => setOcultos((prev) => {
                          const nuevos = prev.filter(id => id !== r.id);
                          localStorage.setItem(keyOcultos, JSON.stringify(nuevos));
                          return nuevos;
                        })}
                        type="button"
                      >
                        REAPARECER
                      </button>
                    )}
                  </div>
                </li>
              ))}
          </ul>
        </div>
      </div>

      {/* Panel de notas */}
      {/* Panel de notas restaurado */}
      <div className="w-1/4 bg-gray-50 p-4 rounded-2xl shadow-md h-fit sticky top-10">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 text-center">Notas del Módulo</h3>
        {/* Filtro de notas */}
        <input
          type="text"
          value={filtroNota}
          onChange={e => setFiltroNota(e.target.value)}
          placeholder="Buscar en notas..."
          className="w-full border border-blue-300 rounded-lg p-2 mb-3 text-sm"
        />
        <textarea
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          rows={4}
          placeholder="Escribe una nota..."
          className="w-full border border-gray-300 rounded-lg p-2 mb-2 resize-none"
        />
        <button
          onClick={async () => {
            if (nota.trim() === "") return;
            const token = localStorage.getItem("accessToken");
            const auth = token ? { Authorization: `Bearer ${token}` } : {};
            try {
              const res = await fetch("http://localhost:8000/api/modulos/notas/", {
                method: "POST",
                headers: { "Content-Type": "application/json", ...auth },
                body: JSON.stringify({ modulo, texto: nota }),
              });
              if (!res.ok) {
                setNota("");
                return;
              }
              const nuevaNota = await res.json();
              setNotas((prev) => [nuevaNota, ...prev]); // Insertar arriba
              setNota("");
            } catch (err) {
              setNota("");
            }
          }}
          className="w-full bg-blue-600 hover:bg-blue-800 text-white py-1.5 rounded-lg text-sm mb-4"
        >
          Agregar nota
        </button>
        <ul className="space-y-2 max-h-60 overflow-y-auto text-sm">
          {notas
            .filter(n =>
              filtroNota.trim() === "" ||
              n.texto.toLowerCase().includes(filtroNota.toLowerCase()) ||
              (n.usuario_username && n.usuario_username.toLowerCase().includes(filtroNota.toLowerCase()))
            )
            .map((n) => (
              <li key={n.id} className="bg-white p-2 rounded shadow text-gray-700 flex justify-between items-center">
                <div>
                  <p>{n.texto}</p>
                  <span className="block text-xs text-gray-500 mt-1">
                    {new Date(n.fecha_hora).toLocaleString()} — {n.usuario_username || ''}
                  </span>
                </div>
                {/* Solo admin puede eliminar */}
                {(userRole === 'admin' || userRole === 'operador') && (
                  <button
                    className="ml-2 text-red-600 hover:underline text-xs"
                    onClick={async () => {
                      if (!window.confirm('¿Eliminar esta nota?')) return;
                      const token = localStorage.getItem('accessToken');
                      const auth = token ? { Authorization: `Bearer ${token}` } : {};
                      try {
                        const res = await fetch(`http://localhost:8000/api/modulos/notas/${n.id}/`, {
                          method: 'DELETE',
                          headers: { ...auth },
                        });
                        if (res.ok) {
                          setNotas(prev => prev.filter(note => note.id !== n.id));
                        }
                      } catch {}
                    }}
                  >
                    Eliminar
                  </button>
                )}
              </li>
            ))}
        </ul>
      </div>
    </div>
  );
}

export default ModuloForm;
