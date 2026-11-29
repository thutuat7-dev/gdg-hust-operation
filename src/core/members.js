(function () {
  "use strict";

  // Zero-PII Frontend: All club roster & member profiles are stored exclusively
  // in Cloud Firestore (/op_slices/clubRoster & /op_slices/people) behind
  // Firebase Email/Password Authentication.
  const CLUB_ROSTER = [];
  const OPERATION_PROFILES = [];

  window.GDG_MEMBERS = { CLUB_ROSTER, OPERATION_PROFILES };
})();
