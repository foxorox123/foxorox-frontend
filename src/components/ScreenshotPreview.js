import React, { useId, useRef } from "react";
import "./ScreenshotPreview.css";

export default function ScreenshotPreview({ src, alt, label, width, height, loading }) {
  const dialog = useRef(null);
  const titleId = useId();

  return (
    <>
      <button
        type="button"
        className="foxorox-screenshot-trigger"
        aria-label={`Enlarge ${label}`}
        aria-haspopup="dialog"
        onClick={() => dialog.current.showModal()}
      >
        <img src={src} alt={alt} loading={loading} width={width} height={height} />
        <span className="foxorox-screenshot-badge" aria-hidden="true">⤢</span>
      </button>

      <dialog
        ref={dialog}
        className="foxorox-screenshot-dialog"
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current.close();
        }}
      >
        <div className="foxorox-screenshot-panel">
          <div className="foxorox-screenshot-header">
            <h2 id={titleId}>{label}</h2>
            <form method="dialog">
              <button type="submit" aria-label="Close screenshot">×</button>
            </form>
          </div>
          <img src={src} alt={alt} loading="lazy" />
        </div>
      </dialog>
    </>
  );
}
