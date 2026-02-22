const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
const wsUrl = import.meta.env.VITE_WS_URL || 'http://localhost:8080/ws';
export const env = {
    apiBaseUrl,
    wsUrl
};
