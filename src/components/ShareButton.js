"use client";
import { useState } from "react";
import { Icon } from "./Icon";
export function ShareButton({ title }) {
  const [message, setMessage] = useState("");
  async function share() {
    try {
      if (navigator.share)
        await navigator.share({ title, url: window.location.href });
      else {
        await navigator.clipboard.writeText(window.location.href);
        setMessage("Enlace copiado");
      }
    } catch (error) {
      if (error.name !== "AbortError")
        setMessage("Puedes copiar el enlace desde la barra del navegador.");
    }
  }
  return (
    <div className="share-action">
      <button className="button button-outline" onClick={share}>
        <Icon name="share" size={18} />
        Compartir
      </button>
      <span className="action-message" role="status">
        {message}
      </span>
    </div>
  );
}
