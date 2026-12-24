// 161 Laps mailing list. Saves website sign-ups to this Google Sheet.
function setup() {
  var sh = SpreadsheetApp.getActive().getSheets()[0];
  sh.getRange(1, 1, 1, 5).setValues([['First name', 'Surname', 'Email', 'Phone', 'Signed up']]).setFontWeight('bold');
  sh.setFrozenRows(1);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var d = JSON.parse(e.postData.contents);
    var sh = SpreadsheetApp.getActive().getSheets()[0];
    var email = String(d.email).trim().toLowerCase();
    var emails = sh.getRange(1, 3, Math.max(1, sh.getLastRow()), 1).getValues().map(String);
    if (emails.indexOf(email) === -1) {
      var when = Utilities.formatDate(new Date(), 'Australia/Brisbane', 'yyyy-MM-dd HH:mm');
      sh.appendRow([safe(d.first_name), safe(d.surname), safe(email), safe(d.phone), when]);
    }
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function safe(v) {
  v = String(v || '').trim().slice(0, 200);
  return /^[=+\-@0-9]/.test(v) ? "'" + v : v;
}
function reply(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
