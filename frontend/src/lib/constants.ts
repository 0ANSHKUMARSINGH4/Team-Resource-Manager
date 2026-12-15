export const API_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? 'https://team-resource-manager.onrender.com/api/v1'
    : 'http://localhost:8080/api/v1')
