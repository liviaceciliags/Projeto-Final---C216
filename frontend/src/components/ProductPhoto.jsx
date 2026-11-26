import { useState } from "react";
import { mediaUrl } from "../services/api";
import { Produce } from "./Produce";

export function ProductPhoto({ product }) {
  const [failedUrl, setFailedUrl] = useState(null);
  return product.photo_url && failedUrl !== product.photo_url ? (
    <img
      className="product-photo"
      src={mediaUrl(product.photo_url)}
      alt={product.name}
      loading="lazy"
      onError={() => setFailedUrl(product.photo_url)}
    />
  ) : (
    <Produce category={product.category} />
  );
}

export function Avatar({ photoUrl, name, className = "" }) {
  const [failedUrl, setFailedUrl] = useState(null);
  return (
    <span className={`avatar ${className}`}>
      {photoUrl && failedUrl !== photoUrl ? (
        <img
          src={mediaUrl(photoUrl)}
          alt={`Foto de ${name}`}
          onError={() => setFailedUrl(photoUrl)}
        />
      ) : (
        name?.charAt(0)
      )}
    </span>
  );
}
