// Stessi valori di SITI e dal_sito. Non conservare il referrer.
window.provenienzaWebinar = function (params) {
  var chiavi = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
                'gclid', 'gbraid', 'wbraid', 'fbclid'];
  if (chiavi.some(function (chiave) { return params.has(chiave); })) return;
  if (!document.referrer) return;
  var dominio;
  try {
    dominio = new URL(document.referrer).hostname.toLowerCase();
  } catch (e) { return; }

  var siti = [
    ['ricerca', 'google', 'com.google.android.googlequicksearchbox'],
    ['ricerca', 'bing', 'bing.com'],
    ['ricerca', 'duckduckgo', 'duckduckgo.com'],
    ['ricerca', 'yahoo', 'search.yahoo.com'],
    ['ricerca', 'ecosia', 'ecosia.org'],
    ['ricerca', 'qwant', 'qwant.com'],
    ['ricerca', 'brave', 'search.brave.com'],
    ['ai', 'chatgpt', 'chatgpt.com', 'chat.openai.com'],
    ['ai', 'perplexity', 'perplexity.ai'],
    ['ai', 'gemini', 'gemini.google.com'],
    ['ai', 'copilot', 'copilot.microsoft.com'],
    ['ai', 'claude', 'claude.ai'],
    ['social', 'instagram', 'instagram.com', 'com.instagram.android'],
    ['social', 'facebook', 'facebook.com', 'fb.me', 'com.facebook.katana'],
    ['social', 'tiktok', 'tiktok.com'],
    ['social', 'youtube', 'youtube.com', 'youtu.be'],
    ['social', 'whatsapp', 'whatsapp.com', 'wa.me'],
    ['social', 'x', 'x.com', 'twitter.com', 't.co']
  ];
  var google = /^google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(dominio.replace(/^www\./, ''));
  var origine = google ? ['ricerca', 'google'] : siti.find(function (riga) {
    return riga.slice(2).some(function (sito) {
      return dominio === sito || dominio.endsWith('.' + sito);
    });
  });
  if (!origine) return;
  params.set('utm_source', origine[0]);
  params.set('utm_medium', origine[1]);
};
