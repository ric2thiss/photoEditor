import React, { useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
const colors = {
  Transparent: "",
  White: "#ffffff",
  Blue: "#0066cc",
  Red: "#dc2027",
};
export default function Background({ value, onChange, load }) {
  const input = useRef();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function choose(e) {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    setBusy(true);
    setError("");
    try {
      onChange(await load(file));
    } catch {
      setError("Could not open that background. Try a JPG, PNG or WebP.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="backdropPicker" role="group" aria-label="Photo background">
      {Object.entries(colors).map(([name, color]) => (
        <button
          key={name}
          disabled={busy}
          aria-pressed={value === color}
          onClick={() => onChange(color)}
        >
          <span style={{ background: color || undefined }} />
          {name}
        </button>
      ))}
      <label>
        Custom
        <input
          type="color"
          aria-label="Custom background color"
          disabled={busy}
          value={(typeof value === "string" && value) || "#ffffff"}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
      <button
        disabled={busy}
        onClick={() => input.current.click()}
        aria-pressed={!!value?.srcData}
      >
        <ImagePlus />
        {busy ? "Loading…" : "Upload background"}
      </button>
      <input
        hidden
        type="file"
        ref={input}
        accept="image/png,image/jpeg,image/webp,image/avif,image/bmp"
        onChange={choose}
      />
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
