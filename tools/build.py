"""Builds public/index.html and a page for each episode in content/episodes/ (epN-guest-name.json for the summary, .txt for the transcript).
Page addresses match the Acast naming: 161laps.com/ep8-neil-crompton
New episode: add it to the top of content/episodes.json, then run: python3 tools/build.py"""
import json, re, html, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
E = json.loads((R / "content/episodes.json").read_text(encoding="utf-8"))
P = {d["n"]: d for d in (json.loads(x.read_text(encoding="utf-8")) for x in sorted((R / "content/episodes").glob("*.json")))}
esc = html.escape
YT = "https://www.youtube.com/@161laps"
SUB = YT + "?sub_confirmation=1"
APPLE = "https://podcasts.apple.com/podcast/id6835795306"
SPOTIFY = "https://open.spotify.com/show/0pjoymp2Grg8Ubv0090YK5"
# Smaller apps under the player. An empty link stays hidden until it's filled in.
MORE_APPS = [
    ("Amazon Music", "https://music.amazon.com/podcasts/d3c5da06-550c-4ba1-af83-537846a1c971/161-laps"),
    ("Audible", "https://www.audible.com.au/podcast/161-Laps/B0HRN1WZN5"),
    ("iHeartRadio", ""),
]
ACAST = "https://embed.acast.com/6afbd37a8b6a3d4d2ec7b8d2?theme=light&cover=false&episode-order=desc&accentColor=ffffff&bgColor=161616&secondaryColor=ffffff&feed=true"
TITLE = "161 Laps | The Business and Stories of Supercars, GT and NASCAR"
DESC = "161 Laps is a motorsport interview show hosted by Paul Burfitt. Long conversations with drivers, team owners and the people who run the sport, from Neil Crompton to Paul Dumbrell."

def badges(youtube):
    """YouTube, Spotify and Apple Podcasts buttons, always in that order on one line."""
    return '<div class="badges">' + "".join(
        f'<a href="{u}"><img src="/assets/badge-{n}.png" alt="{a}" width="298" height="77"></a>' for u, n, a in [
            (youtube, "youtube", "Watch on YouTube"), (SPOTIFY, "spotify", "Listen on Spotify"), (APPLE, "apple-podcasts", "Listen on Apple Podcasts")]) + "</div>"

def thumb(e, eager=False):
    i = f"https://i.ytimg.com/vi/{e['id']}/"
    return (f'<img src="{i}hq720.jpg" srcset="{i}mqdefault.jpg 320w, {i}hq720.jpg 1280w" sizes="(min-width: 900px) {"620px" if eager else "240px"}, {"92vw" if eager else "72vw"}" '
            f'alt="" width="1280" height="720" {"fetchpriority=high" if eager else "loading=lazy"} decoding="async">')

def card(e):
    more = f'<a class="read" href="/{P[e["n"]]["slug"]}">Read the interview</a>' if e["n"] in P else ""
    return f'''        <li><a class="card" href="https://www.youtube.com/watch?v={e['id']}" data-video="{e['id']}" data-title="{esc(e['title'])}">
          <span class="thumb">{thumb(e)}<span class="play" aria-hidden="true"></span></span>
          <strong>{esc(e['guest'])}</strong>
          <span class="role">{esc(e['role'])}</span>
          <span class="meta">Episode {e['n']} · {e['min']} min</span>
        </a>{more}</li>'''

def shelf(id_, heading, eps, more=""):
    return f'''    <section class="shelf" aria-labelledby="{id_}">
      <div class="shelf-head"><h2 id="{id_}">{heading}</h2>{more}</div>
      <ul class="row">
{chr(10).join(card(e) for e in eps)}
      </ul>
    </section>'''

def page(path, title, desc, body, extra="", image="https://161laps.com/assets/hero.jpg"):
    url = "https://161laps.com" + path
    return f'''<!DOCTYPE html>
<html lang="en-AU">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>{esc(title)}</title>
  <meta name="description" content="{esc(desc)}">
  <link rel="canonical" href="{url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="161 Laps">
  <meta property="og:title" content="{esc(title)}">
  <meta property="og:description" content="{esc(desc)}">
  <meta property="og:url" content="{url}">
  <meta property="og:image" content="{image}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#0b0b0c">
  <link rel="icon" href="/assets/icon-32.png" sizes="32x32" type="image/png">
  <link rel="icon" href="/assets/icon-192.png" sizes="192x192" type="image/png">
  <link rel="apple-touch-icon" href="/assets/icon-180.png">
  <link rel="stylesheet" href="/css/site.css?v=15">
{extra}</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="bar">
    <a class="brand" href="/" aria-label="161 Laps home"><img src="/assets/logo.svg" alt="161 Laps" width="2710" height="1604"></a>
    <nav aria-label="Main">
      <a href="/#latest">Episodes</a>
      <a href="/#join">Mailing list</a>
      <a href="/#contact">Contact</a>
    </nav>
    <a class="pill" href="{SUB}">Subscribe</a>
  </header>
  <main id="main">
{body}
  </main>
  <footer>
    <nav aria-label="Listen and follow">
      <a href="{YT}">YouTube</a>
      <a href="{APPLE}">Apple Podcasts</a>
{f'      <a href="{SPOTIFY}">Spotify</a>' if SPOTIFY else ''}
      <a href="/#join">Mailing list</a>
      <a href="/#contact">Contact</a>
    </nav>
    <p>161 Laps is produced by <a href="https://64.com.au/">64 Brands</a> in Queensland, Australia. © 2026</p>
  </footer>
  <script src="/js/site.js?v=5" defer></script>
</body>
</html>
'''

f = next(e for e in E if e.get("featured"))
graph = {"@context": "https://schema.org", "@graph": [
    {"@type": "WebSite", "@id": "https://161laps.com/#website", "name": "161 Laps", "url": "https://161laps.com/", "publisher": {"@id": "https://161laps.com/#organization"}},
    {"@type": "Organization", "@id": "https://161laps.com/#organization", "name": "161 Laps", "url": "https://161laps.com/", "logo": "https://161laps.com/assets/icon-192.png", "sameAs": [YT, APPLE, SPOTIFY] + [u for _, u in MORE_APPS if u], "founder": {"@id": "https://161laps.com/#paul-burfitt"}, "parentOrganization": {"@type": "Organization", "name": "64 Brands", "url": "https://64.com.au/"}},
    {"@type": "PodcastSeries", "@id": "https://161laps.com/#show", "name": "161 Laps", "url": "https://161laps.com/", "description": DESC, "webFeed": "https://feeds.acast.com/public/shows/6afbd37a8b6a3d4d2ec7b8d2", "author": {"@id": "https://161laps.com/#paul-burfitt"}},
    {"@type": "Person", "@id": "https://161laps.com/#paul-burfitt", "name": "Paul Burfitt", "jobTitle": "Founder and Host", "url": "https://161laps.com/#host", "sameAs": ["https://www.linkedin.com/in/paulburfitt/", "https://64.com.au/"]},
]}
apps = [f'<a href="{esc(u)}">{n}</a>' for n, u in MORE_APPS if u]
also = " and ".join([", ".join(apps[:-1]), apps[-1]]) if len(apps) > 1 else apps[0]
old = (R / "content/contact.html").read_text(encoding="utf-8")
read = f' · <a href="/{P[f["n"]]["slug"]}">Read the interview</a>' if f["n"] in P else ""
home = f'''    <section class="intro">
      <h1>Inside the stories and business of motorsport</h1>
      <a class="feature" href="https://www.youtube.com/watch?v={f['id']}" data-video="{f['id']}" data-title="{esc(f['title'])}">
        <span class="thumb">{thumb(f, True)}<span class="play" aria-hidden="true"></span></span>
      </a>
      <div class="feature-text">
        <p class="meta">Episode {f['n']} · {f['min']} min{read}</p>
        <h2>{esc(f['guest'])}</h2>
        <p>{esc(f['intro'])}</p>
        {badges("https://www.youtube.com/watch?v=" + f["id"])}
      </div>
    </section>
{shelf("latest", "Latest episodes", E[:5], f'<a href="{YT}/videos">Show all</a>')}
    <section class="join" id="join" aria-labelledby="join-h">
      <div class="join-main">
        <h2 id="join-h">Get on the mailing list</h2>
        <p id="offer">New episodes, competitions and merch, straight to your inbox.</p>
        <form id="signup" novalidate>
          <div class="two">
            <label>First name<input name="first_name" autocomplete="given-name" maxlength="80" required></label>
            <label>Surname<input name="surname" autocomplete="family-name" maxlength="80" required></label>
          </div>
          <label>Email<input type="email" name="email" autocomplete="email" maxlength="200" required></label>
          <div class="contact-phone">
            <label>Code<select name="dial" aria-label="Country dial code"></select></label>
            <label>Phone (optional)<input type="tel" name="phone" autocomplete="tel-national" inputmode="tel" maxlength="24"></label>
          </div>
          <label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
          <p class="form-status" id="signup-status" role="status"></p>
          <button class="btn btn-main" type="submit">Join the list</button>
          <p class="small">Unsubscribe any time.</p>
        </form>
        <div class="done" id="signup-done" tabindex="-1" hidden>
          <h3 id="done-h"></h3><p id="done-p"></p>
          <a class="btn btn-main" href="{SUB}">Subscribe on YouTube</a>
        </div>
      </div>
    </section>
{shelf("more", "More from the show", E[5:])}
    <section class="listen" id="listen" aria-labelledby="listen-h">
      <h2 id="listen-h">Listen to the podcast</h2>
      <p>Every episode is also out as audio. Play it here, or follow the show in your podcast app.</p>
      <iframe src="{esc(ACAST)}" title="161 Laps podcast player" loading="lazy" allow="autoplay"></iframe>
      {badges(YT)}
      <p class="also">Also on {also}</p>
    </section>
    <section class="host" id="host" aria-labelledby="host-h">
      <h2 id="host-h">About the show</h2>
      <p>161 Laps is an interview show about the people, stories and lives behind motorsport, not just what happens on the racetrack. There’s no race recap and no press-conference script.</p>
      <p>I’m Paul Burfitt. I’ve raced cars, managed drivers and professional race teams, worked with sponsors, negotiated commercial partnerships and experienced both the excitement and the frustrations that come with being part of the sport.</p>
      <p>Bathurst is 161 laps. You can do everything right for 160 laps, and it can all change in an instant on the last.</p>
    </section>
    <section class="contact" id="contact" aria-labelledby="get-in-touch">
      <div class="contact-main">
      <h2 id="get-in-touch">Get in touch</h2>
      <p class="contact-intro">Know someone who should be on the show, or want to talk about working together? Send me a message.</p>
{old}
      </div>
    </section>
    <dialog class="player" id="player" aria-label="Video player">
      <div class="player-bar"><a id="player-yt" href="{YT}">Watch on YouTube</a><button type="button" id="player-close">Close</button></div>
      <div class="player-frame" id="player-frame"></div>
    </dialog>
    <script src="/contact-form.js" defer></script>'''
(R / "public/index.html").write_text(page("/", TITLE, DESC, home, '  <script type="application/ld+json">' + json.dumps(graph, ensure_ascii=False) + "</script>\n"), encoding="utf-8")

def secs(t):
    v = 0
    for x in t.split(":"): v = v * 60 + int(x)
    return v

def episode(d):
    e = next(x for x in E if x["n"] == d["n"])
    url = f"https://161laps.com/{d['slug']}"
    yt = f"https://www.youtube.com/watch?v={e['id']}"
    img = f"https://i.ytimg.com/vi/{e['id']}/maxresdefault.jpg"
    host, guest = "Paul Burfitt", e["guest"]
    # First names in the transcript, or "Paul B" and "Paul D" when the guest is a Paul too
    (h1, h2), (g1, g2) = host.split()[:2], guest.split()[:2]
    names = {host: h1, guest: g1} if h1 != g1 else {host: f"{h1} {h2[0]}", guest: f"{g1} {g2[0]}"}
    at = lambda t, words, c="": f'<a class="at{c}" href="{yt}&amp;t={secs(t)}s" data-at="{secs(t)}">{words}</a>'
    raw = (R / f"content/episodes/{d['slug']}.txt").read_text(encoding="utf-8")
    parts, chapters = [], []
    for block in re.split(r"^## ", raw, flags=re.M)[1:]:
        head, _, body = block.partition("\n")
        t, name = head.split(" ", 1)
        chapters.append((t, name))
        said = []
        for line in filter(None, (x.strip() for x in body.split("\n"))):
            m = re.match(r"([PN]): (.*)", line)
            if m:
                who = host if m[1] == "P" else guest
                said.append(f'<p class="{"host-says" if m[1] == "P" else "guest-says"}"><b>{names[who]}:</b> {esc(m[2], quote=False)}</p>')
            else:
                said.append(f"<p>{esc(line, quote=False)}</p>")
        parts.append(f"""        <details>
          <summary><h3>{esc(name)}</h3><span>{t}</span></summary>
          <p>{at(t, "Watch this part")}</p>
          {chr(10).join("          " + x for x in said).strip()}
        </details>""")
    topics = "\n".join(f"""        <li>
          <h3>{esc(h)}</h3>
          <p>{esc(p)}</p>
          {at(t, f"Watch from {t}")}
        </li>""" for t, h, p in d["topics"])
    more = [x for x in E if x["n"] != d["n"]][:5]
    ends = [secs(t) for t, _ in chapters][1:] + [d["seconds"]]
    graph = {"@context": "https://schema.org", "@graph": [
        {"@type": "VideoObject", "@id": url + "#video", "name": e["title"], "description": d["desc"], "thumbnailUrl": [img], "uploadDate": d.get("uploaded", d["date"]), "duration": f"PT{d['seconds']}S", "embedUrl": f"https://www.youtube.com/embed/{e['id']}", "url": url,
         "hasPart": [{"@type": "Clip", "name": n, "startOffset": secs(t), "endOffset": z, "url": f"{url}?t={secs(t)}"} for (t, n), z in zip(chapters, ends)]},
        {"@type": "PodcastEpisode", "@id": url + "#episode", "name": e["title"], "episodeNumber": d["n"], "datePublished": d["date"], "description": d["desc"], "url": url, "duration": f"PT{d['seconds']}S", "video": {"@id": url + "#video"},
         "partOfSeries": {"@type": "PodcastSeries", "@id": "https://161laps.com/#show", "name": "161 Laps", "url": "https://161laps.com/"},
         "author": {"@type": "Person", "@id": "https://161laps.com/#paul-burfitt", "name": host}, "actor": {"@type": "Person", "name": guest}},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "161 Laps", "item": "https://161laps.com/"}, {"@type": "ListItem", "position": 2, "name": guest, "item": url}]},
    ]}
    when = "{2} {1} {0}".format(d["date"][:4], ["January","February","March","April","May","June","July","August","September","October","November","December"][int(d["date"][5:7]) - 1], int(d["date"][8:]))
    body = f"""    <article class="ep">
      <header class="ep-head">
        <h1>{esc(d['h1'])}</h1>
        <p class="meta">Episode {d['n']} · {e['min']} min · <time datetime="{d['date']}">{when}</time></p>
      </header>
      <div class="ep-video" id="watch"><iframe id="ep-frame" src="https://www.youtube.com/embed/{e['id']}?rel=0&amp;playsinline=1" title="{esc(e['title'])}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
      <div class="ep-text">
        {"".join(f"<p>{esc(x)}</p>" for x in d["intro"])}
        {badges(yt)}
        <h2>What we talked about</h2>
        <ul class="topics">
{topics}
        </ul>
        <h2 id="transcript">Full transcript</h2>
        <p class="meta">Edited lightly so it’s easier to read. Choose a section to open it.</p>
{chr(10).join(parts)}
        <aside class="ep-join">
          <h2>Get on the mailing list</h2>
          <p>New episodes, competitions and merch, straight to your inbox.</p>
          <a class="btn btn-main" href="/#join">Join the list</a>
        </aside>
      </div>
    </article>
{shelf("more", "More episodes", more)}
    <dialog class="player" id="player" aria-label="Video player">
      <div class="player-bar"><a id="player-yt" href="{YT}">Watch on YouTube</a><button type="button" id="player-close">Close</button></div>
      <div class="player-frame" id="player-frame"></div>
    </dialog>"""
    (R / f"public/{d['slug']}.html").write_text(page(f"/{d['slug']}", d["title"], d["desc"], body, '  <script type="application/ld+json">' + json.dumps(graph, ensure_ascii=False) + "</script>\n", img), encoding="utf-8")

for d in P.values(): episode(d)
urls = ["/"] + [f"/{d['slug']}" for d in P.values()]
(R / "public/sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"  <url><loc>https://161laps.com{u}</loc></url>\n" for u in urls) + "</urlset>\n", encoding="utf-8")
print("built", len(E), "episodes,", len(P), "episode pages")
