'use strict';
// Preview wrapper. Not part of gameplay commit fc37ef58caee6fd70591961f6877b74b0fad47b8.
// Installs before src/game.js so the first localStorage read cannot use toilet_g1_v1.
(function () {
  var OFFICIAL = 'toilet_g1_v1';
  var PREVIEW = 'toilet_g1_preview_pr7_fc37ef58';
  var NOTICE = 'toilet_g1_preview_pr7_fc37ef58_notice';
  var ls = window.localStorage;
  var rawGet = ls.getItem.bind(ls);
  var rawSet = ls.setItem.bind(ls);
  var rawRemove = ls.removeItem.bind(ls);

  function officialName(key) { return String(key) === OFFICIAL; }

  try {
    var params = new URLSearchParams(location.search);
    if (params.get('fresh') === '1') {
      rawRemove(PREVIEW);
      params.delete('fresh');
      var qs = params.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    }
  } catch (e) {}

  ls.getItem = function (key) {
    return rawGet(officialName(key) ? PREVIEW : key);
  };
  ls.setItem = function (key, value) {
    return rawSet(officialName(key) ? PREVIEW : key, String(value));
  };
  ls.removeItem = function (key) {
    return rawRemove(officialName(key) ? PREVIEW : key);
  };
  ls.clear = function () {
    rawRemove(PREVIEW);
  };

  var NativeAudio = window.AudioContext || window.webkitAudioContext;
  if (NativeAudio) {
    var WrappedAudio = function PreviewAudioContext() {
      var ctx = new NativeAudio();
      window.__previewAudio = ctx;
      return ctx;
    };
    WrappedAudio.prototype = NativeAudio.prototype;
    window.AudioContext = WrappedAudio;
    window.webkitAudioContext = WrappedAudio;
  }

  function unlockAudio() {
    try {
      if (typeof audioInit === 'function') audioInit();
      var ctx = window.__previewAudio;
      if (ctx && ctx.state === 'suspended') ctx.resume();
    } catch (e) {}
  }
  window.addEventListener('pointerdown', unlockAudio, true);

  function clearPreviewOnly() {
    rawRemove(PREVIEW);
    try { sessionStorage.removeItem(NOTICE); } catch (e) {}
  }

  function isolationText() {
    var preview = rawGet(PREVIEW);
    if (preview) return '隔离正常：预览键 toilet_g1_preview_pr7_fc37ef58 已有存档。正式键 toilet_g1_v1 未使用。';
    return '隔离已接上：游戏读写会进预览键 toilet_g1_preview_pr7_fc37ef58。正式键 toilet_g1_v1 未使用。';
  }

  function bind() {
    var badge = document.getElementById('pr7-badge');
    if (badge) badge.textContent = 'fc37ef58 / PR7 候选';
    var iso = document.getElementById('pr7-iso');
    function paint() { if (iso) iso.textContent = isolationText(); }
    paint();
    setTimeout(paint, 300);
    setTimeout(paint, 1200);
    var notice = document.getElementById('pr7-entry');
    var seen = false;
    try { seen = sessionStorage.getItem(NOTICE) === '1'; } catch (e) {}
    if (notice && seen) notice.hidden = true;
    var enter = document.getElementById('pr7-enter');
    if (enter) enter.addEventListener('click', function () {
      unlockAudio();
      try { sessionStorage.setItem(NOTICE, '1'); } catch (e) {}
      if (notice) notice.hidden = true;
    });
    var fresh = document.getElementById('pr7-fresh');
    if (fresh) fresh.addEventListener('click', function () {
      clearPreviewOnly();
      location.reload();
    });
  }

  window.__PREVIEW = {
    gameplaySha: 'fc37ef58caee6fd70591961f6877b74b0fad47b8',
    shortSha: 'fc37ef58',
    pr: 7,
    officialKey: OFFICIAL,
    previewKey: PREVIEW,
    clearPreviewOnly: clearPreviewOnly
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
