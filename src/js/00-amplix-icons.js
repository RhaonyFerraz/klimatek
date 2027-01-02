    /* ============================================================
       BIBLIOTECA DE ÍCONES VETORIAIS EXCLUSIVOS AMPLIX (DUOTONE SVG)
       Substitui emojis genéricos por ícones corporativos nítidos em qualquer tela
    ============================================================ */
    const AMPLIX_SVG_PATHS = {
      user:     '<circle cx="12" cy="8" r="4" fill="currentColor" fill-opacity="0.18"/><path d="M20 21a8 8 0 0 0-16 0"/>',
      pin:      '<path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10z" fill="currentColor" fill-opacity="0.16"/><circle cx="12" cy="11" r="2.2"/>',
      snow:     '<path d="M12 2v20M4.93 4.93l14.14 14.14M2 12h20M4.93 19.07 19.07 4.93"/><circle cx="12" cy="12" r="2.5" fill="currentColor" fill-opacity="0.22"/>',
      tech:     '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" fill="currentColor" fill-opacity="0.16"/>',
      car:      '<path d="M5 17h14v-5l-2-5H7l-2 5v5z" fill="currentColor" fill-opacity="0.15"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="16.5" cy="17.5" r="1.5"/><path d="M3 12h18"/>',
      nf:       '<path d="M4 2v20l3-2 3 2 2-2 2 2 3-2 3 2V2H4z" fill="currentColor" fill-opacity="0.14"/><path d="M8 7h8M8 11h8M8 15h5"/>',
      pay:      '<rect x="2" y="5" width="20" height="14" rx="2.5" fill="currentColor" fill-opacity="0.14"/><path d="M2 10h20M6 15h4"/>',
      check:    '<circle cx="12" cy="12" r="9.5" fill="currentColor" fill-opacity="0.16"/><path d="m8.5 12.5 2.3 2.3 4.7-5.1"/>',
      wa:       '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z" fill="currentColor" fill-opacity="0.18"/>',
      bell:     '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" fill="currentColor" fill-opacity="0.16"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
      box:      '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" fill="currentColor" fill-opacity="0.15"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
      pdf:      '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="currentColor" fill-opacity="0.14"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h8M8 17h6"/>',
      clip:     '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
      history:  '<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.14"/><polyline points="12 7 12 12 15.5 14"/>',
      tag:      '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" fill="currentColor" fill-opacity="0.15"/><circle cx="7" cy="7" r="1.5"/>',
      play:     '<polygon points="6 4 20 12 6 20 6 4" fill="currentColor" fill-opacity="0.22"/>',
      logout:   '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
      refresh:  '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
      archive:  '<rect x="2" y="4" width="20" height="5" rx="1.5" fill="currentColor" fill-opacity="0.18"/><path d="M4 9v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9M10 13h4"/>',
      trash:    '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m5 0V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2"/>',
      save:     '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" fill="currentColor" fill-opacity="0.15"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
      building: '<rect x="4" y="2" width="16" height="20" rx="2" fill="currentColor" fill-opacity="0.14"/><path d="M9 6h2M13 6h2M9 10h2M13 10h2M9 14h2M13 14h2M10 22v-4h4v4"/>',
      send:     '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2" fill="currentColor" fill-opacity="0.18"/>',
      search:   '<circle cx="11" cy="11" r="7" fill="currentColor" fill-opacity="0.14"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
      edit:     '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" fill="currentColor" fill-opacity="0.16"/>',
      phone:    '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" fill="currentColor" fill-opacity="0.18"/>'
    };

    function axIco(name, cls = '') {
      const inner = AMPLIX_SVG_PATHS[name] || AMPLIX_SVG_PATHS.check;
      return `<svg class="ax-ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
    }
