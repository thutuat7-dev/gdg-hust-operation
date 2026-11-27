(function () {
  "use strict";

  function heroClubShowcase() {
    return `
      <div class="club-stage" aria-hidden="true">
        <img src="assets/club/cloud1.png" alt="" class="px-art stage-cloud-a" />
        <img src="assets/club/cloud2.png" alt="" class="px-art stage-cloud-b" />
        <img src="assets/club/b1-blue.png" alt="" class="px-art stage-b1" />
        <img src="assets/club/library-green.png" alt="" class="px-art stage-lib" />
        <img src="assets/club/blackHat.png" alt="" class="px-art stage-mascot" />
        <img src="assets/club/cat.png" alt="" class="px-art stage-cat" />
        <img src="assets/club/mail.png" alt="" class="px-art stage-mail" />
      </div>
    `;
  }

  function loginClubScene() {
    return `
      <div class="login-pixel-scene" aria-hidden="true">
        <img src="assets/club/cat.png" alt="" class="px-art login-cat" />
        <img src="assets/club/blackHat.png" alt="" class="px-art login-mascot" />
        <img src="assets/club/computer.png" alt="" class="px-art login-pc" />
      </div>
    `;
  }

  function loginDoodleBadge() {
    const letters = [
      { ch: "G", bg: "#E8F2FF", fg: "#1859C9" },
      { ch: "D", bg: "#FFECEA", fg: "#C62820" },
      { ch: "G", bg: "#FFF4CC", fg: "#8C5E00" },
      { ch: "·", bg: "#FFFDF9", fg: "#202124" },
      { ch: "H", bg: "#E6F7EB", fg: "#147A33" },
      { ch: "U", bg: "#E8F2FF", fg: "#1859C9" },
      { ch: "S", bg: "#FFECEA", fg: "#C62820" },
      { ch: "T", bg: "#FFF4CC", fg: "#8C5E00" },
    ];
    return `
      <div class="doodle-pills" aria-hidden="true">
        ${letters
          .map(
            (item, idx) =>
              `<span class="doodle-pill" style="--pill-bg:${item.bg};--pill-fg:${item.fg};--tilt:${idx % 2 === 0 ? "-3deg" : "3deg"}">${item.ch}</span>`
          )
          .join("")}
      </div>
    `;
  }

  function googleGIcon() {
    return `
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#428EFF" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.81Z"/>
        <path fill="#3EBC5C" d="M12 24c3.24 0 5.96-1.07 7.94-2.92l-3.88-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24Z"/>
        <path fill="#FFBB00" d="M5.29 14.28A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4.01-3.1Z"/>
        <path fill="#FF5145" d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.62l4.01 3.1C6.23 6.88 8.88 4.77 12 4.77Z"/>
      </svg>
    `;
  }

  function emptyStateArt() {
    return `
      <div class="empty-art-box" aria-hidden="true">
        <img src="assets/club/computer.png" alt="" class="px-art" style="height:68px;width:auto;" />
      </div>
    `;
  }

  function allClearArt() {
    return `
      <div class="empty-art-box" aria-hidden="true">
        <img src="assets/club/cat.png" alt="" class="px-art" style="height:74px;width:auto;" />
      </div>
    `;
  }

  const deptArt = {
    HR: `<img src="assets/club/library-green.png" alt="" class="px-art dept-px-img" />`,
    PR: `<img src="assets/club/mail.png" alt="" class="px-art dept-px-img" />`,
    Event: `<img src="assets/club/b1-blue.png" alt="" class="px-art dept-px-img" />`,
  };

  window.GDG_ART = {
    heroClubShowcase,
    loginClubScene,
    loginDoodleBadge,
    googleGIcon,
    emptyStateArt,
    allClearArt,
    deptArt,
  };
})();
