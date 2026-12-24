// 161 Laps mailing list. Saves website sign-ups to this Google Sheet.
var HEADERS = ['No.', 'First name', 'Surname', 'Email', 'Phone', 'Signed up', 'Free sticker'];
var STICKERS = 100;

function setup() {
  var sh = SpreadsheetApp.getActive().getSheets()[0];
  sh.setName('Mailing list');
  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
  sh.setFrozenRows(1);
}

function doGet() {
  return reply({ ok: true, full: list().getLastRow() - 1 >= STICKERS });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var d = JSON.parse(e.postData.contents);
    var sh = list();
    var last = sh.getLastRow();
    var email = text(d.email).toLowerCase();
    if (email.indexOf('@') < 1) return reply({ ok: false, error: 'invalid-email' });
    var known = last < 2 ? [] : sh.getRange(2, 4, last - 1, 1).getValues();
    for (var i = 0; i < known.length; i++) {
      if (String(known[i][0]).toLowerCase() === email) return reply({ ok: true, existing: true });
    }
    var number = last;
    var when = Utilities.formatDate(new Date(), 'Australia/Brisbane', 'yyyy-MM-dd HH:mm');
    sh.appendRow([number, safe(d.first_name), safe(d.surname), safe(email), safe(d.phone), when, number <= STICKERS ? 'Yes' : '']);
    SpreadsheetApp.flush();
    return reply({ ok: true, number: number });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function list() {
  var ss = SpreadsheetApp.getActive();
  if (!ss.getSheetByName('Mailing list')) setup();
  return ss.getSheetByName('Mailing list');
}
function text(v) { return String(v == null ? '' : v).trim().slice(0, 200); }
function safe(v) { v = text(v); return /^[=+\-@0-9]/.test(v) ? "'" + v : v; }
function reply(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
