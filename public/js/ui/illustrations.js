(function () {
  "use strict";

  const ICONS = {
    search: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="square" stroke-linejoin="miter"><circle cx="11" cy="11" r="7"/><path d="m20 20-4.2-4.2"/></svg>`,
    plus: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="square"><path d="M12 5v14M5 12h14"/></svg>`,
    lock: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><rect width="18" height="11" x="3" y="11"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
    unlock: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><rect width="18" height="11" x="3" y="11"/><path d="M7 11V7a5 5 0 0 1 9.8-1"/></svg>`,
    edit: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><path d="M17 3l4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>`,
    trash: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><path d="M3 6h18M19 6v15H5V6M8 6V3h8v3"/></svg>`,
    bell: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/></svg>`,
    mail: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><rect width="20" height="16" x="2" y="4"/><path d="m22 7-10 6L2 7"/></svg>`,
    calendar: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><rect width="18" height="18" x="3" y="4"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
    checkCircle: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="square"><rect width="18" height="18" x="3" y="3"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/></svg>`,
    checkSquare: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="square"><rect width="18" height="18" x="3" y="3"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/></svg>`,
    alertCircle: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="square"><rect width="18" height="18" x="3" y="3"/><line x1="12" x2="12" y1="8" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/></svg>`,
    clock: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><rect width="18" height="18" x="3" y="3"/><polyline points="12 7 12 12 16 14"/></svg>`,
    users: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    grid: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><rect width="7" height="7" x="3" y="3"/><rect width="7" height="7" x="14" y="3"/><rect width="7" height="7" x="14" y="14"/><rect width="7" height="7" x="3" y="14"/></svg>`,
    kanban: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><rect width="5" height="14" x="3" y="5"/><rect width="5" height="9" x="10" y="5"/><rect width="5" height="17" x="17" y="5"/></svg>`,
    download: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><path d="M21 15v5H3v-5"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`,
    copy: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><rect width="13" height="13" x="9" y="9"/><path d="M5 15H3V3h12v2"/></svg>`,
    external: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><path d="M18 14v7H3V6h7"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg>`,
    arrowRight: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="square"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>`,
    arrowLeft: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="square"><path d="m11 18-6-6 6-6"/><path d="M19 12H5"/></svg>`,
    close: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
    key: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>`,
    settings: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/></svg>`,
    logOut: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><path d="M9 21H4V3h5"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>`,
    menu: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`,
    eye: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
    eyeOff: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><path d="M9.9 9.9a3 3 0 1 0 4.2 4.2"/><path d="M10.7 5.1A10.4 10.4 0 0 1 12 5c7 0 10 7 10 7a13 13 0 0 1-1.7 2.7"/><path d="M6.6 6.6A13.5 13.5 0 0 0 2 12s3 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><line x1="2" x2="22" y1="2" y2="22"/></svg>`,
    help: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"><path d="M9.2 9a3 3 0 0 1 5.6 1.5c0 2-3 2.5-3 4.5"/><line x1="12" x2="12.01" y1="19" y2="19"/></svg>`,
    undo: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="square"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/></svg>`,
  };

  // Frameless Club Pixel Panorama + Clouds Floating OUTSIDE the Welcome Box!
  function heroClubShowcase() {
    return `
      <img src="assets/club/cloud1.png" alt="" class="px-art hero-cloud-out-a" aria-hidden="true" />
      <img src="assets/club/cloud2.png" alt="" class="px-art hero-cloud-out-b" aria-hidden="true" />
      <div class="hero-scene" aria-hidden="true">
        <img src="assets/club/b1-blue.png" alt="" class="px-art scene-b1" />
        <img src="assets/club/c7-yellow.svg" alt="" class="px-art scene-c7" />
        <img src="assets/club/library-green.png" alt="" class="px-art scene-lib" />
        <img src="assets/club/mail.png" alt="" class="px-art scene-mail" />
        <img src="assets/club/blackHat.png" alt="" class="px-art scene-mascot" />
        <img src="assets/club/cat.png" alt="" class="px-art scene-cat" />
      </div>
    `;
  }

  function loginClubScene() {
    return `
      <img src="assets/club/cloud1.png" alt="" class="px-art login-cloud-out-a" aria-hidden="true" />
      <img src="assets/club/cloud2.png" alt="" class="px-art login-cloud-out-b" aria-hidden="true" />
      <div class="login-pixel-scene" aria-hidden="true">
        <img src="assets/club/cat.png" alt="" class="px-art login-cat" />
        <img src="assets/club/blackHat.png" alt="" class="px-art login-mascot" />
        <img src="assets/club/computer.png" alt="" class="px-art login-pc" />
      </div>
    `;
  }

  function loginDoodleBadge() {
    const letters = [
      { ch: "G", bg: "#E8F2FF", fg: "#134EB0" },
      { ch: "D", bg: "#FFECEA", fg: "#A82017" },
      { ch: "G", bg: "#FFF5CC", fg: "#785000" },
      { ch: "·", bg: "#FFFDF9", fg: "#202124" },
      { ch: "H", bg: "#E6F7EB", fg: "#0F6927" },
      { ch: "U", bg: "#E8F2FF", fg: "#134EB0" },
      { ch: "S", bg: "#FFECEA", fg: "#A82017" },
      { ch: "T", bg: "#FFF5CC", fg: "#785000" },
    ];
    return `
      <div class="doodle-pills" aria-hidden="true">
        ${letters
          .map(
            (item, idx) =>
              `<span class="doodle-pill" style="--pill-bg:${item.bg};--pill-fg:${item.fg};--tilt:${idx % 2 === 0 ? "-2deg" : "2deg"}">${item.ch}</span>`
          )
          .join("")}
      </div>
    `;
  }

  function googleGIcon() {
    return `
      <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#428EFF" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.81Z"/>
        <path fill="#3EBC5C" d="M12 24c3.24 0 5.96-1.07 7.94-2.92l-3.88-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24Z"/>
        <path fill="#FFBB00" d="M5.29 14.28A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4.01-3.1Z"/>
        <path fill="#FF5145" d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.62l4.01 3.1C6.23 6.88 8.88 4.77 12 4.77Z"/>
      </svg>
    `;
  }

  function emptyStateArt() {
    return `<img src="assets/club/computer.png" alt="" class="px-art" style="height:56px;width:auto;" />`;
  }

  function allClearArt() {
    return `<img src="assets/club/cat.png" alt="" class="px-art" style="height:60px;width:auto;" />`;
  }

  const deptArt = {
    HR: `<img src="assets/club/library-green.png" alt="" class="px-art dept-px-img" />`,
    PR: `<img src="assets/club/library-red.png" alt="" class="px-art dept-px-img" />`,
    Event: `<img src="assets/club/b1-blue.png" alt="" class="px-art dept-px-img" />`,
  };

  window.GDG_ART = {
    ICONS,
    heroClubShowcase,
    loginClubScene,
    loginDoodleBadge,
    googleGIcon,
    emptyStateArt,
    allClearArt,
    deptArt,
  };
})();
