import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const [username, setUsername] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const response = await fetch("http://localhost:8000/api/token/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password: contrasena }),
      });

      if (!response.ok) throw new Error("Credenciales inválidas");

      const data = await response.json();

      // Guarda access token
      localStorage.setItem("accessToken", data.access);
      localStorage.setItem("username", username); // El username que el usuario escribió
      if (data.rol) {
        localStorage.setItem("userRole", data.rol);
      } else {
        // INTENTO 2 (opcional): pedir el perfil si tienes un endpoint /api/usuarios/me/
        try {
          const meRes = await fetch("http://localhost:8000/api/usuarios/me/", {
            headers: { Authorization: `Bearer ${data.access}` },
          });
          if (meRes.ok) {
            const me = await meRes.json();
            if (me.rol) {
              localStorage.setItem("userRole", me.rol);
            } else {
              localStorage.setItem("userRole", "operador");
            }
          } else {
            localStorage.setItem("userRole", "operador");
          }
        } catch {
          localStorage.setItem("userRole", "operador");
        }
      }

      navigate("/Dashboard");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div
      className="min-h-screen bg-cover bg-center flex flex-col justify-between items-center px-4 py-8"
      style={{ backgroundImage: "url('/fondolog2.jpg')" }}
    >
      <div className="flex justify-around w-full max-w-4xl mb-6">
        <img src="/sary-logo.png" alt="Sary" className="h-16 md:h-20" />
        <img src="/sm-logo.png" alt="S&M" className="h-16 md:h-20" />
        <img src="/miltons-logo.png" alt="Milton's" className="h-16 md:h-20" />
      </div>

      <form
        onSubmit={handleLogin}
        className="bg-white/10 backdrop-blur-md p-8 rounded-xl shadow-lg max-w-md w-full text-white"
      >
        <label className="block mb-2 text-sm font-semibold text-black">USUARIO</label>
        <input
          type="text"
          className="w-full p-2 mb-4 rounded bg-white/80 text-black focus:outline-none"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />

        <label className="block mb-2 text-sm font-semibold text-black">CONTRASEÑA</label>
        <input
          type="password"
          className="w-full p-2 mb-4 rounded bg-white/80 text-black focus:outline-none"
          value={contrasena}
          onChange={(e) => setContrasena(e.target.value)}
          required
        />

        <button
          type="submit"
          className="w-full bg-lime-500 hover:bg-lime-600 text-white font-bold py-2 rounded"
        >
          INICIAR SESIÓN
        </button>

        {error && <p className="text-red-400 mt-3 text-sm">{error}</p>}
      </form>

      <footer className="text-white text-center mt-10 text-sm">

        <div className="mb-2 whitespace-pre-line text-black text-xl">
        <p>🍀 <strong>La información bien utilizada es el espejo de nuestra producción:</strong></p>
        <p><strong>Nos muestra dónde estamos, nos guía hacia dónde ir y nos impulsa a mejorar cada día.</strong></p>
        </div>
      </footer>
    </div>
  );
}
