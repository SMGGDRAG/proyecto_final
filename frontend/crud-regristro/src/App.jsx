import { Routes, Route } from "react-router-dom";
import Login from "./components/Login";
import RegisterList from "./components/RegisterList";
import Reportes from "./components/Reportes";
import ModuloForm from "./components/ModuloForm";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/dashboard" element={<RegisterList />} />
      <Route path="/reportes" element={<Reportes />} />
      <Route path="/modulos" element={<ModuloForm />} />
    </Routes>
  );
}

export default App;