(function () {
var COINS_C = {
  xmr: { name: 'Monero', c: '#f26822', addr: '8Ahxk91aBHfCgLmqUji5NQXVHg9Y6pAj1EpdnsZvm5Nf4M4D9Uam6hr4FXZoBhNuZoKMH9V31pYZF6fkyf4pvK6q4pCmynj' },
  btc: { name: 'Bitcoin', c: '#f7931a', addr: 'bc1qkgq5xpue5se32xu53s4nuvn866u4xgpl0xs27t' }
};
var dialog = document.getElementById('coin'), nameEl = document.getElementById('coinName'),
  addrEl = document.getElementById('coinAddr'), copyBtn = document.getElementById('coinCopy'),
  qrBtn = document.getElementById('coinQrToggle'), cmQrCanvas = document.getElementById('coinQr'), resetCopy = null;
function renderCoinQr(text) {
  var qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  var count = qr.getModuleCount(), cell = 5, margin = 4;
  var size = (count + margin * 2) * cell;
  cmQrCanvas.width = size; cmQrCanvas.height = size;
  var qctx = cmQrCanvas.getContext('2d');
  qctx.fillStyle = '#fff';
  qctx.fillRect(0, 0, size, size);
  qctx.fillStyle = '#0c0c11';
  for (var r = 0; r < count; r++) {
    for (var c2 = 0; c2 < count; c2++) {
      if (qr.isDark(r, c2)) qctx.fillRect((c2 + margin) * cell, (r + margin) * cell, cell, cell);
    }
  }
}
function setCopyLabel(text) {
  clearTimeout(resetCopy);
  copyBtn.textContent = text;
  if (text !== 'Copy address') resetCopy = setTimeout(setCopyLabel, 1800, 'Copy address');
}
function showQr(on) {
  if (on) renderCoinQr(addrEl.textContent);
  cmQrCanvas.hidden = !on;
  qrBtn.textContent = on ? 'Hide QR' : 'Show QR';
}
document.querySelectorAll('[data-coin]').forEach(function (btn) {
  btn.addEventListener('click', function () {
    var coin = COINS_C[btn.dataset.coin];
    dialog.style.setProperty('--c', coin.c);
    nameEl.textContent = coin.name;
    addrEl.textContent = coin.addr;
    setCopyLabel('Copy address');
    showQr(false);
    dialog.showModal();
  });
});
copyBtn.addEventListener('click', function () {
  navigator.clipboard.writeText(addrEl.textContent).then(
    function () { setCopyLabel('Copied'); },
    function (err) { setCopyLabel('Copy failed: ' + err.message); });
});
qrBtn.addEventListener('click', function () { showQr(cmQrCanvas.hidden); });
dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
})();
