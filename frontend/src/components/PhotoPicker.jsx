import { Camera, ImagePlus, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { mediaUrl } from "../services/api";
import { Feedback } from "./UI";

export function PhotoPicker({
  label,
  currentUrl,
  value,
  onChange,
  disabled,
  facing = "environment",
}) {
  const id = useId();
  const video = useRef(null);
  const stream = useRef(null);
  const alive = useRef(true);
  const nativeCamera = useRef(null);
  const [camera, setCamera] = useState(false);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      stream.current?.getTracks().forEach((track) => {
        track.stop();
      });
    };
  }, []);
  useEffect(() => {
    if (!(value instanceof Blob)) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(value);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);
  useEffect(() => {
    if (camera && video.current) video.current.srcObject = stream.current;
  }, [camera]);
  function choose(file) {
    setError("");
    if (!file) return;
    if (!new Set(["image/jpeg", "image/png", "image/webp"]).has(file.type)) {
      setError("Escolha uma foto JPEG, PNG ou WebP.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("A foto deve ter no máximo 8 MB.");
      return;
    }
    onChange(file);
  }
  function stopCamera() {
    stream.current?.getTracks().forEach((track) => {
      track.stop();
    });
    stream.current = null;
    setCamera(false);
  }
  async function startCamera() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      nativeCamera.current.click();
      return;
    }
    try {
      const next = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facing } },
        audio: false,
      });
      if (!alive.current) {
        next.getTracks().forEach((track) => {
          track.stop();
        });
        return;
      }
      stream.current?.getTracks().forEach((track) => {
        track.stop();
      });
      stream.current = next;
      setCamera(true);
    } catch {
      setError(
        "Não foi possível abrir a câmera. Confira a permissão do navegador ou anexe uma foto.",
      );
    }
  }
  function capture() {
    if (!video.current?.videoWidth) {
      setError("Aguarde a imagem da câmera aparecer.");
      return;
    }
    const canvas = document.createElement("canvas");
    const scale = Math.min(
      1,
      1600 / Math.max(video.current.videoWidth, video.current.videoHeight),
    );
    canvas.width = Math.round(video.current.videoWidth * scale);
    canvas.height = Math.round(video.current.videoHeight * scale);
    canvas
      .getContext("2d")
      .drawImage(video.current, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!alive.current) return;
        if (blob)
          onChange(new File([blob], "foto.jpg", { type: "image/jpeg" }));
        else setError("Não foi possível capturar a foto. Tente novamente.");
      },
      "image/jpeg",
      0.85,
    );
    stopCamera();
  }
  const source = preview || (value !== null && mediaUrl(currentUrl));
  return (
    <fieldset className="photo-picker" disabled={disabled}>
      <legend>{label}</legend>
      {source && (
        <img className="photo-preview" src={source} alt={`Prévia: ${label}`} />
      )}
      <p className="muted small-copy">
        JPEG, PNG ou WebP, até 8 MB. A foto será salva ao confirmar o
        formulário.
      </p>
      <div className="photo-actions">
        <label className="button secondary" htmlFor={id}>
          <ImagePlus size={18} /> Anexar foto
        </label>
        <input
          id={id}
          className="photo-file"
          aria-label={`Anexar ${label.toLowerCase()}`}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            choose(event.target.files[0]);
            event.target.value = "";
          }}
        />
        <button
          className="button secondary"
          type="button"
          onClick={startCamera}
          disabled={camera}
        >
          <Camera size={18} /> Tirar foto
        </button>
        <input
          ref={nativeCamera}
          className="photo-file"
          aria-label={`Capturar ${label.toLowerCase()}`}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture={facing}
          onChange={(event) => {
            choose(event.target.files[0]);
            event.target.value = "";
          }}
        />
        {source && (
          <button
            className="button secondary"
            type="button"
            onClick={() => onChange(null)}
          >
            <Trash2 size={16} /> Remover foto
          </button>
        )}
        {value !== undefined && (
          <button
            className="text-button"
            type="button"
            onClick={() => onChange(undefined)}
          >
            Desfazer alteração da foto
          </button>
        )}
      </div>
      {camera && (
        <div className="camera-box">
          <video
            ref={video}
            autoPlay
            playsInline
            muted
            aria-label="Prévia da câmera"
          />
          <div className="photo-actions">
            <button className="button" type="button" onClick={capture}>
              Capturar foto
            </button>
            <button
              className="button secondary"
              type="button"
              onClick={stopCamera}
            >
              Fechar câmera
            </button>
          </div>
        </div>
      )}
      <Feedback error={error} />
    </fieldset>
  );
}
