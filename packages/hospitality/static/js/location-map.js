/*
 * Progressive enhancement of the location map (cths:locationMap). The server renders the address,
 * a link to the position on OpenStreetMap and a hidden "Show the map" button: nothing is requested
 * from the tile server before the visitor presses it. This script reveals the button; on press it
 * loads Leaflet from the module (data-leaflet-js, data-leaflet-css, copied from npm at build time),
 * draws the map at the block's position and zoom with a pin in the theme's action colour, and moves
 * the focus to the map, where arrow keys pan and + and - zoom. The page does not scroll-zoom it.
 */
(() => {
  const SVG = "http://www.w3.org/2000/svg";
  let leaflet;

  const loadLeaflet = (js, css) => {
    if (globalThis.L) return Promise.resolve(globalThis.L);
    leaflet ??= new Promise((resolve, reject) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = css;
      document.head.append(link);
      const script = document.createElement("script");
      script.src = js;
      script.onload = () => resolve(globalThis.L);
      script.onerror = () => {
        leaflet = undefined;
        link.remove();
        script.remove();
        reject(new Error(`Leaflet not loaded: ${js}`));
      };
      document.head.append(script);
    });
    return leaflet;
  };

  const pinIcon = () => {
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 24 32");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(SVG, "path");
    path.setAttribute("fill", "currentColor");
    path.setAttribute(
      "d",
      "M12 0C5.4 0 0 5.3 0 11.8 0 20.6 12 32 12 32s12-11.4 12-20.2C24 5.3 18.6 0 12 0z",
    );
    const dot = document.createElementNS(SVG, "circle");
    dot.setAttribute("cx", "12");
    dot.setAttribute("cy", "12");
    dot.setAttribute("r", "4.5");
    svg.append(path, dot);
    return svg;
  };

  const attribution = (href, text) => {
    const link = document.createElement("a");
    link.href = href;
    link.textContent = text;
    return link.outerHTML;
  };

  const show = async (root, button) => {
    const data = root.dataset;
    const canvas = root.querySelector("[data-cths-map-canvas]");
    const error = root.querySelector("[data-cths-map-error]");
    button.disabled = true;
    error.textContent = "";
    try {
      const L = await loadLeaflet(data.leafletJs, data.leafletCss);
      canvas.hidden = false;
      const position = [Number(data.lat), Number(data.lon)];
      const map = L.map(canvas, { scrollWheelZoom: false }).setView(position, Number(data.zoom));
      map.attributionControl.setPrefix(false);
      L.tileLayer(data.tiles, {
        maxZoom: Number(data.maxZoom),
        attribution: attribution(data.copyright, data.attribution),
      }).addTo(map);
      L.marker(position, {
        icon: L.divIcon({
          className: data.pin,
          html: pinIcon(),
          iconSize: [32, 42],
          iconAnchor: [16, 42],
        }),
        title: data.name,
        alt: data.name,
        keyboard: false,
      }).addTo(map);
      button.hidden = true;
      canvas.focus();
    } catch {
      canvas.hidden = true;
      button.disabled = false;
      error.textContent = data.error;
    }
  };

  const start = () => {
    for (const root of document.querySelectorAll("[data-cths-map]")) {
      const button = root.querySelector("[data-cths-map-show]");
      if (!button) continue;
      button.hidden = false;
      button.addEventListener("click", () => show(root, button));
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
