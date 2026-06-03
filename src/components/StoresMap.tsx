import React from "react";

/**
 * StoresMap renders the static Neighborhood Discovery page as an iframe.
 * The HTML file lives in the public directory at `/neighborhood-discovery.html`.
 */
export function StoresMap() {
  return (
    <div className="relative w-full h-full">
      <iframe
        src="/neighborhood-discovery.html"
        className="absolute inset-0 w-full h-full border-0"
        title="Stores Map"
        loading="lazy"
      />
    </div>
  );
}
