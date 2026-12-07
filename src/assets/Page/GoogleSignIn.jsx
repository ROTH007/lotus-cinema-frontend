// "Sign in with Google" button (Google Identity Services).
// Renders nothing when VITE_GOOGLE_CLIENT_ID is empty, or when Google's script
// can't be loaded (offline, blocked by an extension): email/password still works.
import React, { useEffect, useRef, useState } from "react";

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const GSI_SRC = "https://accounts.google.com/gsi/client";

let gsiLoader = null;
function loadGsi() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gsiLoader) {
    gsiLoader = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = GSI_SRC;
      s.async = true;
      s.defer = true;
      s.onload = resolve;
      s.onerror = () => {
        gsiLoader = null; // allow a retry on the next visit
        s.remove();
        reject(new Error("Google sign-in script could not be loaded"));
      };
      document.head.appendChild(s);
    });
  }
  return gsiLoader;
}

function GoogleButton({ onCredential, text, label }) {
  const holder = useRef(null);
  const handler = useRef(onCredential);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    handler.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    let cancelled = false;
    loadGsi()
      .then(() => {
        if (cancelled || !holder.current) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (res) => res?.credential && handler.current(res.credential),
        });
        holder.current.innerHTML = "";
        window.google.accounts.id.renderButton(holder.current, {
          type: "standard",
          theme: "filled_black",
          size: "large",
          shape: "pill",
          text,
          width: 280,
        });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [text]);

  if (failed) return null;
  return (
    <div className="mt-4 w-full max-w-[280px]">
      <div className="flex items-center gap-3 text-[11px] text-gray-500">
        <span className="h-px flex-1 bg-[#3b3b3b]" />
        {label}
        <span className="h-px flex-1 bg-[#3b3b3b]" />
      </div>
      <div ref={holder} className="mt-3 flex min-h-[44px] justify-center" />
    </div>
  );
}

export default function GoogleSignIn(props) {
  return CLIENT_ID ? <GoogleButton {...props} /> : null;
}
