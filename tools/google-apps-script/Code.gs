/**
 * 161 Laps: mailing list and free sticker offer → Google Sheet
 * Lives inside the Google Sheet "161 Laps – Mailing List" (Extensions → Apps Script).
 * Deploy as a Web app (Execute as: Me, Who has access: Anyone).
 * The Web app URL goes into Cloudflare as the secret SIGNUP_SCRIPT_URL, never in this repo.
 */
var LIMIT = 100;
var LIST = { name: 'Mailing list', headers: ['Name', 'Email', 'Signed up', 'Country', 'Sticker no.'] };
var POST = { name: 'Sticker post', headers: ['No.', 'Name', 'Address 1', 'Address 2', 'City', 'State', 'Postcode', 'Country', 'Email', 'Requested', 'Posted'] };

/** Run once from the editor. Safe to run again. */
function setup() {
  var ss = SpreadsheetApp.getActive();
  [LIST, POST].forEach(function (t, i) {
    var sh = ss.getSheetByName(t.name) || ss.insertSheet(t.name);
    sh.getRange(1, 1, 1, t.headers.length).setValues([t.headers]).setFontWeight('bold');
    sh.setFrozenRows(1);
    ss.setActiveSheet(sh);
    ss.moveActiveSheet(i + 1);
  });
  var blank = ss.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0) ss.deleteSheet(blank);
}

function doGet() {
  return reply({ ok: true, full: used() >= LIMIT });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    return reply(add(JSON.parse(e.postData.contents)));
  } catch (err) {
    return reply({ ok: false, error: String(err && err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function add(d) {
  var email = clean(d.email).toLowerCase();
  if (email.indexOf('@') < 1) return { ok: false, error: 'invalid-email' };
  var list = tab(LIST);
  if (column(list, 2).indexOf(email) !== -1) return { ok: true, existing: true };

  var number = '';
  var count = used();
  var wants = d.sticker && clean(d.line1);
  var repeat = wants && sameHouse(d);
  if (wants && count < LIMIT && !repeat) {
    number = count + 1;
    tab(POST).appendRow([number, d.name, d.line1, d.line2, d.city, d.state, d.postcode, d.country, email, now(), ''].map(safe));
  }
  list.appendRow([d.name, email, now(), d.country, number].map(safe));
  SpreadsheetApp.flush();
  return { ok: true, sticker: number || false, household: !!repeat, full: used() >= LIMIT };
}

/** One sticker per household: same street address and postcode. */
function sameHouse(d) {
  var sh = tab(POST);
  var last = sh.getLastRow();
  if (last < 2) return false;
  var key = house(d.line1, d.line2, d.postcode, d.country);
  return sh.getRange(2, 3, last - 1, 6).getValues().some(function (r) { return house(r[0], r[1], r[4], r[5]) === key; });
}
function house(a, b, p, c) { return [a, b, p, c].join('|').toLowerCase().replace(/[^a-z0-9|\u0080-\uffff]/g, ''); }

function used() { return Math.max(0, tab(POST).getLastRow() - 1); }
function tab(t) {
  var ss = SpreadsheetApp.getActive();
  if (!ss.getSheetByName(t.name)) setup();
  return ss.getSheetByName(t.name);
}
function column(sh, n) {
  var last = sh.getLastRow();
  return last < 2 ? [] : sh.getRange(2, n, last - 1, 1).getValues().map(function (r) { return String(r[0]).toLowerCase(); });
}
function now() { return Utilities.formatDate(new Date(), 'Australia/Brisbane', 'yyyy-MM-dd HH:mm'); }
function clean(v) { return String(v == null ? '' : v).replace(/\u0000/g, '').trim().slice(0, 300); }
/** Text only: stops formulas running, and keeps leading zeros in postcodes. */
function safe(v) { return typeof v === 'number' ? v : (v = clean(v)) && (/^[=+\-@]/.test(v) || /^\d+$/.test(v)) ? "'" + v : v; }
function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
