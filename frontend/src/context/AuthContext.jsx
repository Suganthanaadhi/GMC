
import { useCallback, useEffect, useState } from "react";

import api, {
  setApiAccessToken,
} from "../services/api";

import { AuthContext } from "./authContext";

// Share one session-restoration request across Strict Mode effect runs.
let sessionRestorePromise = null;

const restoreUserSession = () => {
  if (!sessionRestorePromise) {
    sessionRestorePromise = (async () => {
      const response = await api.post("/auth/refresh");
      const token = response.data.accessToken;

      setApiAccessToken(token);

      const userResponse = await api.get("/auth/me");

      return {
        token,
        user: userResponse.data.user,
      };
    })().finally(() => {
      sessionRestorePromise = null;
    });
  }

  return sessionRestorePromise;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const handleSessionExpired = () => {
      setUser(null);
      setAccessToken(null);
      setApiAccessToken(null);
    };

    window.addEventListener(
      "auth:session-expired",
      handleSessionExpired
    );

    const restoreSession = async () => {
      try {
        const session = await restoreUserSession();

        if (!active) return;

        setAccessToken(session.token);
        setApiAccessToken(session.token);
        setUser(session.user);
      } catch (error) {
        if (!active) return;

        setUser(null);
        setAccessToken(null);
        setApiAccessToken(null);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      active = false;

      window.removeEventListener(
        "auth:session-expired",
        handleSessionExpired
      );
    };
  }, []);

  const refreshUser = useCallback(async () => {
  const response = await api.get("/auth/me");

  setUser(response.data.user);

  return response.data.user;
}, []);
  const register = async (formData) => {
    const response = await api.post("/auth/register", formData);
    return response.data;
  };

  const login = async (credentials) => {
    const response = await api.post("/auth/login", credentials);

    setAccessToken(response.data.accessToken);
    setApiAccessToken(response.data.accessToken);
    setUser(response.data.user);

    return response.data;
  };

  const googleLogin = async (credential) => {
  const response = await api.post("/auth/google", {
    credential,
  });

  setAccessToken(response.data.accessToken);
  setApiAccessToken(response.data.accessToken);
  setUser(response.data.user);

  return response.data;
};

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      setUser(null);
      setAccessToken(null);
      setApiAccessToken(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        loading,
        isAuthenticated: Boolean(user && accessToken),
        register,
        login,
        googleLogin,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
