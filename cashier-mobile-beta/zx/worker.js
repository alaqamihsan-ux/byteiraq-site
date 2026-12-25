/* قراءة الباركود في الخلفية حتى تبقى الكاميرا والأزرار سلسة */
importScripts('reader.js');
const ready = ZXingWASM.prepareZXingModule({ overrides: { locateFile: () => 'reader.wasm' }, fireImmediately: true });
ready.then(() => postMessage({ ready: true }), () => postMessage({ dead: true }));
onmessage = async (e) => {
  const { id, buf, w, h, opt } = e.data;
  try { await ready; postMessage({ id, r: (await ZXingWASM.readBarcodes(new ImageData(new Uint8ClampedArray(buf), w, h), opt)).map((x) => ({ text: x.text, isValid: x.isValid, position: x.position })) }); }
  catch (err) { postMessage({ id, err: 1 }); }
};
