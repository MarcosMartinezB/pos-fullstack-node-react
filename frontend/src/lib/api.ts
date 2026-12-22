const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

export async function apiFetch<T>(path: string, options: RequestInit = {}):
Promise<T>{
    const token = localStorage.getItem("safari_token");

    const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(options.headers as Record<string, string> | undefined),
    };
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${path}`,{
        ...options,
        headers,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || "Error al comunicarse con el servidor");
    }

    return data as T;

}