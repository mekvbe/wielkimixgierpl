/* Blokada kopii strony. build.mjs wstawia ten kod na początek <head> każdej strony i podmienia __DOMENY__
   na skróty dozwolonych adresów, żeby zwykłe „znajdź i zamień” domeny nie odblokowało kopii.
   To utrudnienie, nie zabezpieczenie: kto zna JavaScript, może ten kod usunąć. */
window.__wmgOk = (function () {
  var host = location.hostname.toLowerCase().replace(/\.$/, ""), h = 2166136261;
  for (var i = 0; i < host.length; i++) h = Math.imul(h ^ host.charCodeAt(i), 16777619);
  if (__DOMENY__.indexOf(h >>> 0) >= 0) return 1;
  document.addEventListener("DOMContentLoaded", function () {
    var adres = ["www", "wielkimixgier", "pl"].join("."), a = document.createElement("a"), p = document.createElement("p");
    p.textContent = "To nieoficjalna kopia gry. Zagraj na ";
    a.href = "https://" + adres + "/";
    a.textContent = adres;
    a.style.color = "#ffb547";
    p.appendChild(a);
    p.style.cssText = "margin:0;padding:20vh 24px;text-align:center;font:700 28px/1.4 Arial,sans-serif;color:#e9edf8";
    document.body.textContent = "";
    document.body.appendChild(p);
  });
  return 0;
})();
