import axios from "axios";


const token = localStorage.getItem("accessToken");


const registerApi = axios.create({
  baseURL: "http://127.0.0.1:8000/api/usuarios/",
  headers: {
    Authorization: `Bearer ${token}`,
  },
});

export const getRegisters = () => registerApi.get("");


  
