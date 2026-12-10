
import axios from "axios";

const api = axios.create({
  baseURL: "https://mern-stack-mrf3.onrender.com/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.error("Session verification failed. Please log in again.");
    }

    return Promise.reject(error);
  }
);

export default api;
