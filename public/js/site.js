// Video player: opens on the page. Without JavaScript the links go to YouTube.
(function () {
  var box = document.getElementById("player");
  if (!box || !box.showModal) return;
  var frame = document.getElementById("player-frame");
  document.querySelectorAll("[data-video]").forEach(function (link) {
    link.addEventListener("click", function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      var f = document.createElement("iframe");
      f.src = "https://www.youtube.com/embed/" + link.dataset.video + "?autoplay=1&rel=0&playsinline=1";
      f.title = link.dataset.title;
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      f.referrerPolicy = "strict-origin-when-cross-origin";
      frame.replaceChildren(f);
      document.getElementById("player-yt").href = link.href;
      box.showModal();
    });
  });
  document.getElementById("player-close").addEventListener("click", function () { box.close(); });
  box.addEventListener("click", function (event) { if (event.target === box) box.close(); });
  box.addEventListener("close", function () { frame.replaceChildren(); });
})();

// Mailing list and free sticker form
(function () {
  var form = document.getElementById("signup");
  if (!form) return;
  var address = document.getElementById("address");
  var status = document.getElementById("signup-status");
  var button = form.querySelector("[type=submit]");
  var stickers = true;
  var ISO = "AU NZ GB US AF AL DZ AS AD AO AI AG AR AM AW AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BA BW BR VG BN BG BF BI KH CM CA CV KY CF TD CL CN CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FK FO FJ FI FR GF PF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT HN HK HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI XK KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NI NE NG NU NF KP MK MP NO OM PK PW PS PA PG PY PE PH PL PT PR QA RE RO RU RW WS SM ST SA SN RS SC SL SG SX SK SI SB SO ZA KR SS ES LK KN LC VC SD SR SE CH SY TW TJ TZ TH TL TG TK TO TT TN TR TM TC TV UG UA AE UY VI UZ VU VA VE VN WF YE ZM ZW".split(" ");
  var names = null;
  try { names = new Intl.DisplayNames(["en-AU"], { type: "region" }); } catch (e) {}
  var list = ISO.map(function (c) { return (names && names.of(c)) || c; });
  var top = list.slice(0, 4);
  var rest = list.slice(4).sort(function (a, b) { return a.localeCompare(b); });
  form.country.replaceChildren.apply(form.country, top.concat(rest).map(function (n) { return new Option(n, n); }));

  function noStickers() {
    stickers = false;
    address.hidden = true;
    address.disabled = true;
    document.querySelector(".signup h1").textContent = "Join the 161 Laps mailing list";
    document.getElementById("offer").textContent = "All 100 free stickers are gone, but you can still join for new episodes, competitions and merch.";
    form.querySelector(".small").hidden = true;
    button.textContent = "Join the mailing list";
  }
  fetch("/api/signup").then(function (r) { return r.json(); }).then(function (d) { if (d.full) noStickers(); }).catch(function () {});

  function done(heading, text) {
    form.hidden = true;
    document.getElementById("offer").hidden = true;
    document.getElementById("done-h").textContent = heading;
    document.getElementById("done-p").textContent = text;
    var box = document.getElementById("signup-done");
    box.hidden = false;
    box.focus();
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var bad = Array.prototype.find.call(form.elements, function (el) { return el.willValidate && !el.checkValidity(); });
    if (bad) {
      status.textContent = bad.name === "agree" ? "Please tick the box to join the mailing list."
        : bad.name === "email" ? "Please enter a valid email address."
        : "Please fill in: " + bad.closest("label").firstChild.textContent.toLowerCase() + ".";
      bad.focus();
      return;
    }
    status.textContent = "";
    button.disabled = true;
    var data = Object.fromEntries(new FormData(form));
    data.sticker = stickers;
    fetch("/api/signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d.ok) throw new Error();
        if (d.existing) done("You’re already on the list", "That email address has already signed up, so there’s nothing more to do.");
        else if (d.sticker) done("You’re in", "You’re number " + d.sticker + " of 100. Your sticker will be in the post soon.");
        else if (d.household) done("You’re on the list", "There’s already a sticker on its way to that address, and it’s one per household. Thanks for joining.");
        else if (stickers && d.full) done("You’re on the list", "The 100 free stickers have just run out, but you’ll be first to hear about new episodes, competitions and merch.");
        else done("You’re on the list", "Thanks for joining.");
      })
      .catch(function () {
        button.disabled = false;
        status.textContent = /pages\.dev$|workers\.dev$/.test(location.hostname)
          ? "This is the preview, so sign-ups aren’t switched on yet. Nothing was saved."
          : "That didn’t go through. Please try again.";
      });
  });
})();
