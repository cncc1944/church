/**
 * 부서 주보 자동 정리: 선생님이 올린 주보 사진의 글자를 읽어요.
 * 드라이브의 글자 인식을 쓰고, 읽고 나면 임시 문서를 바로 지워요. 사진과 글은 저장하지 않아요.
 */
function ocr_(blob) {
  var id = drive_().Files.create({ name: '주보 글자 읽기 (임시)', mimeType: 'application/vnd.google-apps.document', parents: [folder_()] }, blob, { ocrLanguage: 'ko', fields: 'id' }).id;
  try {
    var r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + id + '/export?mimeType=text%2Fhtml', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('export ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 300));
    return r.getContentText();
  } finally { drive_().Files.remove(id); }
}
/** 잠깐 쓰는 시험: 이미 앱에 올라간 주보 그림만 읽어요. 확인하고 지웁니다. */
function ocrDemo_(q) {
  var n = Number(q.n); if ([1, 2, 4, 5].indexOf(n) < 0) return { ok: false };
  var c = CacheService.getScriptCache(), k = 'OCRD_' + n, h = c.get(k);
  if (!h) { try { h = ocr_(UrlFetchApp.fetch('https://cncc1944.github.io/church/img/dept/youth-20261227-p' + n + '.jpg').getBlob()); } catch (e) { h = 'ERR ' + e.message; } h = h.replace(/<style[\s\S]*?<\/style>/g, '').replace(/ (style|class)="[^"]*"/g, '').replace(/src="data:[^"]*"/g, '').slice(0, 60000); try { c.put(k, h, 3600); } catch (e) {} }
  return { ok: true, h: h };
}
