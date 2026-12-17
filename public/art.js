// Fixed line drawings only. No user-supplied values go into SVG markup.
const drawings = [
  '<rect x="-38" y="-28" width="70" height="50" rx="5"/><path d="M-38-16h70m-60-6h1m6 0h1m-8 16 6 5-6 5m12 0h10"/><circle cx="23" cy="13" r="20" fill="#172b27"/><path d="M23 1v12l9 5"/>',
  '<rect x="-38" y="-24" width="76" height="50" rx="5"/><path d="m-36-21 36 26 36-26m-72 44 24-26m48 26L12-3"/><circle cx="32" cy="-19" r="13" fill="#172b27"/><path d="M32-26v8m0 5v1"/>',
  '<ellipse cy="-23" rx="32" ry="11"/><path d="M-32-23v44a32 11 0 0 0 64 0v-44M-32-9a32 11 0 0 0 64 0M-32 6a32 11 0 0 0 64 0"/><circle cx="26" cy="16" r="18" fill="#172b27"/><path d="m17 16 6 6 12-13"/>',
  '<rect x="-40" y="-24" width="80" height="52" rx="5"/><circle cx="-16" cy="-5" r="8"/><path d="M-30 16a14 12 0 0 1 28 0M7-5h22M7 5h16M7 15h12"/><rect x="-8" y="-32" width="16" height="15" rx="3" fill="#172b27"/>',
  '<rect x="-28" y="-33" width="54" height="64" rx="4"/><path d="M-16-19h29m-29 10h29m-29 10h13M10 19 6 37l11-6 10 6-3-18"/><circle cx="17" cy="10" r="14" fill="#172b27"/><path d="m11 10 4 4 8-8"/>',
  '<circle r="33"/><circle r="23" opacity=".5"/><path d="M-51 1h26l7-10 9 23L2-22l9 35L19 1h31"/><circle cx="50" cy="1" r="3"/>'
];

export function artwork(index) {
  return `<svg class="art" viewBox="0 0 360 124" aria-hidden="true">
    <defs><pattern id="dots${index}" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1" fill="#33434c" stroke="none"/></pattern></defs>
    <rect width="360" height="124" fill="url(#dots${index})" stroke="none"/>
    <g transform="translate(180 62)" stroke-width="1.8">
      <path d="M-160-34v-8h8m304 0h8v8m0 68v8h-8m-304 0h-8v-8M-130 0h65m130 0h65" stroke="#435953"/>
      ${drawings[index % drawings.length]}
    </g></svg>`;
}
