import L from 'leaflet';

// Raw path data copied from the corresponding @lucide/svelte icon sources
// (bed, map-pin, utensils, wrench) — Leaflet's divIcon takes an HTML string,
// not a Svelte component, so the icon can't be rendered as <Icon /> here.
const ICON_PATHS = {
  night: '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>',
  poi: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  food: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  tech: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z"/>',
};

function iconSvg(categoryId) {
  const inner = ICON_PATHS[categoryId] ?? ICON_PATHS.poi;
  return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
}

/** Pin-shaped marker colored per day/category, with the stop's category icon. */
export function stopIcon(color, categoryId, { size = 30, active = false } = {}) {
  const scale = active ? 1.14 : 1;
  return L.divIcon({
    className: 'rt-marker',
    html: `
      <div class="rt-pin ${active ? 'active' : ''}" style="--pin-color:${color}; transform: scale(${scale})">
        <span class="rt-pin-icon">${iconSvg(categoryId)}</span>
      </div>
    `,
    iconSize: [size, size * 1.32],
    iconAnchor: [size / 2, size * 1.32],
    popupAnchor: [0, -size * 1.15],
  });
}

export function dotIcon(color) {
  return L.divIcon({
    className: 'rt-marker',
    html: `<div class="rt-dot" style="--pin-color:${color}"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}
