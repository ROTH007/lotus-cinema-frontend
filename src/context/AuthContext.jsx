import React, { createContext, useContext, useEffect, useState } from "react";
import { Auth, AuthAPI } from "../api/client";

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(Auth.user);
  const [mustChange, setMustChange] = useState(Auth.mustChange);

  useEffect(() => {
    // keep the same object when nothing changed, so components that depend on `user` do not run again for nothing
    const sync = () => {
      setUser((prev) => (JSON.stringify(prev) === JSON.stringify(Auth.user) ? prev : Auth.user));
      setMustChange(Auth.mustChange);
    };
    window.addEventListener("auth-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("auth-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const login = async (email, password) => {
    const { token, user, mustChangePassword } = await AuthAPI.login(email, password);
    Auth.save(token, user, { mustChange: !!mustChangePassword });
    setUser(user);
    return user;
  };

  const register = async (payload) => {
    const { token, user } = await AuthAPI.register(payload);
    Auth.save(token, user);
    setUser(user);
    return user;
  };

  const loginWithGoogle = async (credential) => {
    const { token, user } = await AuthAPI.google(credential);
    Auth.save(token, user);
    setUser(user);
    return user;
  };

  const logout = () => {
    Auth.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, mustChange, login, register, loginWithGoogle, logout, isManager: user?.role === "MANAGER" }}
    >
      {children}
    </AuthContext.Provider>
  );
}
