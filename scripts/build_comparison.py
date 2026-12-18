"""Generate the paper's in-page comparison from its standalone gallery.

Run after updating 4/comparison. The 5 initial films and the two score tables
work even without scripting. No secondary HTML document needs to load.
"""

import base64
import json
import re
from html import escape
from pathlib import Path

paper = Path(__file__).resolve().parents[1] / "4"
src = paper / "comparison"
root = "#comparison-gallery"


def read_data(name):
    text = (src / "data" / f"{name}.js").read_text()
    return json.loads(text.split("=", 1)[1].strip().rstrip(";"))


def css_for_paper():
    # Scope the gallery's flat rules. Keep media queries and the paper's own
    # #memory, #results and simulation players independent.
    def scope(match):
        space, text = match.groups()
        if text.startswith("@"):
            return match.group(0)
        scoped = []
        for selector in text.split(","):
            selector = selector.strip()
            selector = re.sub(r"\b(main|footer)\b", r".cmp-\1", selector)
            selector = selector.replace("#", "#cmp-")
            if selector in (":root", "body"):
                selector = root
            elif selector.startswith(".embedded "):
                selector = selector.replace(".embedded", root, 1)
            else:
                selector = root + " " + selector
            scoped.append(selector)
        return space + ",".join(scoped) + "{"

    css = (src / "compare.css").read_text()
    css = css.replace("@page{", "@page comparison{")
    css = re.sub(r"(\s*)([^{}\s][^{}]*)\{", scope, css)
    return (
        """<style>
#comparison-gallery {text-align:left}
#comparison-gallery h2 {text-align:left;letter-spacing:normal;line-height:1.58}
#comparison-gallery .initial {padding:16px}
#comparison-gallery .initial video {margin-bottom:12px}
#comparison-gallery .initial nav {gap:10px 16px}
#comparison-gallery .initial nav a {padding:0;border:0}
@media print {
  body.print-comparison > :not(#main),
  body.print-comparison #main > :not(#comparison),
  body.print-comparison #comparison-title {display:none}
  body.print-comparison #comparison {padding:0;border:0;page:comparison}
}
"""
        + css.strip()
        + "\n</style>"
    )


def score_table(rows):
    header, *body = rows
    html = (
        "<thead><tr>"
        + "".join(f"<th>{escape(s)}</th>" for s in header)
        + "</tr></thead>"
    )
    return (
        html
        + "<tbody>"
        + "".join(
            "<tr><th>"
            + escape(label)
            + "</th>"
            + "".join(f"<td>{escape(s)}</td>" for s in values)
            + "</tr>"
            for label, *values in body
        )
        + "</tbody>"
    )


def native_player(clip, choices):
    links = "".join(
        f'<a href="comparison/media/{c["file"].split("/")[-1]}">{escape(c["map"] + " · " + c["title"])}</a>'
        for c in choices
    )
    name = escape(clip["map"] + " · " + clip["title"], quote=True)
    filename = clip["file"].split("/")[-1]
    poster = "comparison/" + clip["poster"] + "?v=en2"
    # Show the first preview even when the media directory is slow to respond.
    if clip["key"] == "nav2_S_B1_C1":
        thumb = (src / clip["poster"]).read_bytes()
        poster = "data:image/jpeg;base64," + base64.b64encode(thumb).decode("ascii")
    return f"""<div class="initial">
  <video controls muted playsinline preload="none" aria-label="{name}"
         src="comparison/media/{filename}" poster="{poster}"></video>
  <details><summary>{name} · Choose a video</summary><nav>{links}</nav></details>
</div>"""


def inline_json(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace(
        "<", r"\u003c"
    )


def gallery():
    clips = read_data("catalog")
    scores = read_data("tables")
    pages = {
        "table-I": ("nav2_S_B1_C1", ("whole", "beams", "stairs", "posts")),
        "table-II": ("P_nav3_S_445", ("ramp", "foot", "step")),
        "sink": ("C_H0__moving_On", ("sink", "feedback")),
        "memory": ("H2_nav2_B2_C2_B2", ("back", "short")),
        "geometry": ("H1_nav3_C1_G", ("geometry",)),
    }
    assert len(clips) == len({c["key"] for c in clips}) == 62
    for c in clips:
        assert (src / "media" / c["file"].split("/")[-1]).is_file()
        assert (src / c["poster"]).is_file()
        assert sum(c["group"] in groups for _, groups in pages.values()) == 1

    html = (src / "index.html").read_text().split("<body>")[1].split("</body>")[0]
    html = re.sub(r'<a class="brand".*?</a>', "", html, count=1, flags=re.S)
    html = html.replace(
        "</nav>",
        '<a href="./" target="_blank" rel="noopener">Open gallery ↗</a></nav>',
        1,
    )
    for tag in ("main", "footer"):
        html = html.replace(f'<{tag} class="wrap">', f'<div class="wrap cmp-{tag}">')
        html = html.replace(f"</{tag}>", "</div>")
    html = re.sub(r'(id|aria-labelledby)="', r'\1="cmp-', html)
    html = html.replace('href="#top"', 'href="#comparison"')
    html = re.sub(r'href="#(?!comparison")', 'href="#cmp-', html)
    html = re.sub(r'href="(?!#)', 'href="comparison/', html)
    html = html.replace('href="comparison/./"', 'href="comparison/?v=en2"')
    for key, table in (("I", "systemTable"), ("II", "placementTable")):
        start = html.index("</table>", html.index(f'id="cmp-{table}"'))
        html = html[:start] + score_table(scores[key]) + html[start:]
    for section, (key, groups) in pages.items():
        start = html.index("</section>", html.index(f'id="cmp-{section}"'))
        choices = [c for c in clips if c["group"] in groups]
        initial = next(c for c in choices if c["key"] == key)
        html = html[:start] + native_player(initial, choices) + html[start:]

    js = (src / "compare.js").read_text()
    js = js.replace("window.experiments", "clips").replace("window.scores", "scores")
    js = js.replace(
        "()=>window.print()",
        """()=>{
 document.body.classList.add('print-comparison');
 window.addEventListener('afterprint',()=>document.body.classList.remove('print-comparison'),{once:true});
 window.print();
}""",
    )
    assert "document.getElementById('comparison-gallery')" in js
    assert html.count('class="initial"') == 5
    return f"""<div id="comparison-gallery">{html}</div>
<script>
(() => {{
'use strict';
const clips={inline_json(clips)};
const scores={inline_json(scores)};
{js.removeprefix("'use strict';").strip()}
}})();
</script>"""


def replace(text, name, value):
    start = f"<!-- comparison {name} -->"
    stop = f"<!-- end comparison {name} -->"
    assert text.count(start) == text.count(stop) == 1
    before, rest = text.split(start)
    _, after = rest.split(stop)
    return (
        before
        + start
        + "\n<!-- Generated by scripts/build_comparison.py -->\n"
        + value
        + "\n"
        + stop
        + after
    )


if __name__ == "__main__":
    path = paper / "index.html"
    page = replace(path.read_text(), "styles", css_for_paper())
    page = replace(page, "gallery", gallery())
    assert not re.search(r"[\u4e00-\u9fff]", page), "Non-English text in Paper 4"
    path.write_text("\n".join(s.rstrip() for s in page.splitlines()) + "\n")
