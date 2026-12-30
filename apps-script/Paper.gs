/**
 * 부서 주보 자동 정리: 선생님이 올린 주보 사진의 글자를 읽어 줄로 돌려줘요. 나누는 일은 js/paper.js가 해요.
 * 구글 드라이브의 글자 인식을 쓰고, 읽고 나면 임시 문서를 바로 지워요.
 */
var PAPER_ORGS = ['O02', 'O03'];

function ocr_(blob) {
  var id = drive_().Files.create({ name: '주보 글자 읽기 (임시)', mimeType: 'application/vnd.google-apps.document', parents: [folder_()] }, blob, { ocrLanguage: 'ko', fields: 'id' }).id;
  try {
    var r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + id + '/export?mimeType=text%2Fplain', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('export ' + r.getResponseCode());
    return r.getContentText('UTF-8');
  } finally { drive_().Files.remove(id); }
}

function paperRead_(q, me) {
  if (PAPER_ORGS.indexOf(q.org) < 0 || !all_(me) && me.org !== q.org) fail_('denied');
  var c = CacheService.getScriptCache(), k = 'OCRN_' + me.id, n = Number(c.get(k) || 0), bytes;
  if (n >= 40) fail_('many');
  c.put(k, String(n + 1), 600);
  try { bytes = Utilities.base64Decode(String(q.data || '')); } catch (e) { fail_('bad_file'); }
  if (!bytes.length || bytes.length > 6 * 1024 * 1024) fail_('big_file');
  if ((bytes[0] & 255) !== 255 || (bytes[1] & 255) !== 216) fail_('bad_file');
  var t = ocr_(Utilities.newBlob(bytes, 'image/jpeg', 'page.jpg'));
  return { ok: true, lines: t.replace(/^\uFEFF/, '').split(/[\r\n]+/).map(function (l) { return l.replace(/^_+$/, '').trim().slice(0, 1000); }).filter(Boolean).slice(0, 200) };
}
