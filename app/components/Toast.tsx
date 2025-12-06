"use client";

import { useEffect, useState } from "react";
import { X, AlertCircle, CheckCircle2 } from "lucide-react";

interface ToastProps {
  message: string;
  type?: "error" | "success";
  onClose: () => void;
  duration?: number;
}

export default function Toast({ message, type = "error", onClose, duration = 5000 }: ToastProps) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onClose, 300); // Attendre la fin de l'animation
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  return (
    <div
      className={`fixed top-16 right-4 z-[100] transition-all duration-300 ${
        isVisible ? "opacity-100 translate-x-0" : "opacity-0 translate-x-full"
      }`}
    >
      <div
        className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border min-w-[300px] max-w-[500px] ${
          type === "error"
            ? "bg-red-500/20 border-red-500/50 text-red-300"
            : "bg-green-500/20 border-green-500/50 text-green-300"
        }`}
      >
        {type === "error" ? (
          <AlertCircle size={20} className="flex-shrink-0" />
        ) : (
          <CheckCircle2 size={20} className="flex-shrink-0" />
        )}
        <p className="flex-1 text-sm">{message}</p>
        <button
          onClick={() => {
            setIsVisible(false);
            setTimeout(onClose, 300);
          }}
          className="p-1 hover:bg-black/20 rounded transition-colors"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}

