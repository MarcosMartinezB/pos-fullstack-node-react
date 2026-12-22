import { createContext ,useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { apiFetch } from "../lib/api";
import type { User } from "../types";

interface AuthContextValue {
    user: User | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(()=> {
        const token = localStorage.getItem("safari_token");
        if (!token) {
            setLoading(false);
            return;
        }

        apiFetch<{ user: User }>("/auth/me")
        .then((data)=> setUser(data.user))
        .catch(()=>{
            localStorage.removeItem("safari_token");
            setUser(null);
        })
        .finally(()=> setLoading(false));
    }, []);
    async function login(email: string, password: string){
        const data = await apiFetch<{ token: string; user: User}>("/auth/login", {
            method: "POST",
            body: JSON.stringify({ email , password }),
        });
        localStorage.setItem("safari_token", data.token);
        setUser(data.user);
    }

    function logout() {
        localStorage.removeItem("safari_token");
        setUser(null);
    }

    return (
        <AuthContext.Provider value={{ user , loading , login , logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error ("useAuth debe usarse dentro de AuthProvider");
    }
    return ctx;
}