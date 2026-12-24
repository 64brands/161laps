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

// Episode pages: "Watch from" plays that moment in the video at the top. ?t=90 in the address does the same.
(function () {
  var frame = document.getElementById("ep-frame");
  if (!frame) return;
  var src = frame.src;
  document.querySelectorAll("[data-at]").forEach(function (link) {
    link.addEventListener("click", function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      frame.src = src + "&autoplay=1&start=" + link.dataset.at;
      document.getElementById("watch").scrollIntoView({ block: "start" });
    });
  });
  var t = parseInt(new URLSearchParams(location.search).get("t"), 10);
  if (t > 0) frame.src = src + "&start=" + t;
})();

// Touch screens have no mouse, so a thumbnail turns to colour as it reaches the middle of the screen.
(function () {
  if (!window.IntersectionObserver || !matchMedia("(hover: none)").matches) return;
  var watch = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { e.target.closest(".card").classList.toggle("mid", e.isIntersecting); });
  }, { rootMargin: "-38% -49% -38% -49%" });
  document.querySelectorAll(".card .thumb").forEach(function (t) { watch.observe(t); });
})();

// Mailing list
(function () {
  var form = document.getElementById("signup");
  if (!form) return;
  var offer = document.getElementById("offer");
  var status = document.getElementById("signup-status");
  var button = form.querySelector("[type=submit]");

  // Same country codes as the contact form.
  document.querySelectorAll("#contact-form [name=dial] option").forEach(function (o) {
    if (o.value) form.dial.appendChild(o.cloneNode(true));
  });
  form.dial.value = "+61";

  function done(heading, words) {
    form.hidden = true;
    offer.hidden = true;
    document.getElementById("done-h").textContent = heading;
    document.getElementById("done-p").textContent = words;
    var box = document.getElementById("signup-done");
    box.hidden = false;
    box.focus();
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var bad = Array.prototype.find.call(form.elements, function (el) { return el.willValidate && !el.checkValidity(); });
    if (bad) {
      status.textContent = bad.name === "email" ? "Please enter a valid email address."
        : "Please enter your " + bad.closest("label").firstChild.textContent.toLowerCase() + ".";
      bad.focus();
      return;
    }
    status.textContent = "";
    button.disabled = true;
    var data = Object.fromEntries(new FormData(form));
    var phone = data.phone.trim();
    data.phone = !phone || phone.charAt(0) === "+" ? phone : data.dial + " " + (data.dial === "+39" ? phone : phone.replace(/^0/, ""));
    delete data.dial;
    fetch("/api/signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d.ok) throw new Error();
        done("You’re on the list", "Thanks for joining. Cheers, Paul.");
      })
      .catch(function () {
        button.disabled = false;
        status.textContent = /pages\.dev$|workers\.dev$/.test(location.hostname)
          ? "This is the preview, so sign-ups aren’t switched on yet. Nothing was saved."
          : "That didn’t go through. Please try again.";
      });
  });
})();
