/* Range la fiche d'un restaurant dans l'adresse du site (#d=...), compressée.
   Le site n'a donc besoin d'aucun serveur : le lien contient toute la carte. */
(function (global) {
  const toB64url = bytes => {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const fromB64url = str => {
    const s = atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4));
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  };
  const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

  async function encode(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    return toB64url(await pipe(bytes, new CompressionStream('deflate-raw')));
  }
  async function decode(str) {
    const bytes = await pipe(fromB64url(str), new DecompressionStream('deflate-raw'));
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  const api = { encode, decode };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.CDCodec = api;
})(this);
