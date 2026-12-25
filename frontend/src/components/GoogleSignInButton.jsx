
import { useEffect, useRef } from "react";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

let googleScriptPromise = null;

const loadGoogleScript = () => {
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }

  if (!googleScriptPromise) {
    googleScriptPromise = new Promise((resolve, reject) => {
      let script = document.querySelector(
        'script[src="https://accounts.google.com/gsi/client"]'
      );

      if (!script) {
        script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }

      script.addEventListener("load", resolve, { once: true });
      script.addEventListener(
        "error",
        () => reject(new Error("Unable to load Google sign-in.")),
        { once: true }
      );

      if (window.google?.accounts?.id) {
        resolve();
      }
    });
  }

  return googleScriptPromise;
};

function GoogleSignInButton({ onSuccess, onError }) {
  const buttonRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const initializeGoogle = async () => {
      try {
        if (!GOOGLE_CLIENT_ID) {
          throw new Error("Google Client ID is not configured.");
        }

        await loadGoogleScript();

        if (cancelled || !buttonRef.current) return;

        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async (response) => {
            if (!response.credential) {
              onError?.("Google did not return a valid credential.");
              return;
            }

            try {
              await onSuccess(response.credential);
            } catch (error) {
              onError?.(
                error.response?.data?.message ||
                "Google sign-in failed. Please try again."
              );
            }
          },
        });

        buttonRef.current.innerHTML = "";

        window.google.accounts.id.renderButton(buttonRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          logo_alignment: "center",
          width: Math.min(buttonRef.current.clientWidth || 360, 360),
        });
      } catch (error) {
        if (!cancelled) {
          onError?.(error.message);
        }
      }
    };

    initializeGoogle();

    return () => {
      cancelled = true;
    };
  }, [onSuccess, onError]);

  return (
    <div
      ref={buttonRef}
      className="google-signin-wrapper"
    />
  );
}

export default GoogleSignInButton;