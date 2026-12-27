"""Paints Khanpur's Gujarati signboards: signs.webp and signs.json in site/khanpur/.

Each s(...) line is one board: id, x, y, width, height on a 1024 x 2010 sheet, background,
text colour, then the lines of text with their sizes. Keep the ids: the page looks boards up by id.
Uses the Google Chrome already installed on the computer, through Playwright; set CHROME to use another Chromium.
"""

import base64, io, json, os
from playwright.sync_api import sync_playwright
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'site', 'khanpur')
f = lambda p: base64.b64encode(open(os.path.join(HERE, '..', 'fonts', p), 'rb').read()).decode()
F = [
    ('Baloo', 'baloo-bhai-2-gujarati-700-normal.woff2', 700),
    ('Baloo', 'baloo-bhai-2-latin-700-normal.woff2', 700),
    ('Hind', 'hind-vadodara-gujarati-600-normal.woff2', 600),
    ('Hind', 'hind-vadodara-latin-600-normal.woff2', 600),
]
css = ''.join(f"@font-face{{font-family:{a}{i};src:url(data:font/woff2;base64,{f(p)});}}" for i, (a, p, w) in enumerate(F))
S = []


def s(id, x, y, w, h, bg, fg, lines, extra=''):
    S.append((id, x, y, w, h, bg, fg, lines, extra))


for i, (n, t, b, c) in enumerate(
    [
        ('shenal', 'શ્રી શેણલ માતાજી મંદિર', '#fff3d6', '#b3261e'),
        ('sikotar', 'શ્રી સિકોતર માં મંદિર', '#fff', '#c2571a'),
        ('naklang', 'શ્રી નકળંગ ભગવાન મંદિર', '#fff3d6', '#8a2f12'),
        ('sachiyar', 'શ્રી સચિયાર માતાજી મંદિર', '#fff', '#b3261e'),
    ]
):
    s(n, 512 * (i % 2), 75 * (i // 2), 512, 75, b, c, [(t, 42)], f'border:4px solid {c};')
s('panchayat', 0, 150, 512, 128, '#1f4f8f', '#fff', [('ખાનપુર ગ્રામ પંચાયત', 50), ('તા. થરાદ, જિ. વાવ-થરાદ', 28)])
s('school', 512, 150, 512, 128, '#f3c33c', '#6b1f12', [('ખાનપુર પ્રાથમિક શાળા', 50), ('ભણશે ગુજરાત', 30)])
s('dairy', 0, 278, 512, 110, '#e8f1fb', '#0d3f86', [('દૂધ મંડળી – ખાનપુર', 52)], 'border:6px solid #0d3f86;')
s('anganwadi', 512, 278, 512, 110, '#e9893a', '#fff', [('આંગણવાડી કેન્દ્ર – ખાનપુર', 46)])
s('temple', 0, 388, 512, 110, '#fff3d6', '#b3261e', [('શ્રી ગોગા મહારાજ મંદિર', 54)], 'border:6px solid #b3261e;')
s('samadhi', 512, 388, 512, 110, '#fff', '#c2571a', [('શ્રી ભજનપુરી બાપુ સમાધિ', 50)], 'border:5px solid #c2571a;')
s('dukan', 0, 498, 512, 96, '#e9f3f6', '#1f7fa8', [('પાન પાર્લર & પ્રસાદ સેન્ટર', 44)])
# Vijay store on the main street, wording as on its own boards. The phone company's and the ice cream maker's names are left out.
s(
    'vjk',
    512,
    498,
    440,
    94,
    'linear-gradient(90deg,#d3212c 0 34%,#fff 34% 68%,#d3212c 68%)',
    '#c8202b',
    [('વિજય', 27), ('કરીયાણા', 27), ('સ્ટોર', 27)],
    'line-height:1.02;',
)
s_cone = (512 + 440 - 100, 500)
s('pan1', 0, 594, 340, 64, '#dcd8e4', '#2c3f86', [('સત્ય મેવ જયતે', 44)])
s('pan2', 340, 594, 342, 64, '#f4efe6', '#b02a22', [('ખાનપુર ગ્રામ પંચાયત', 36)])
s('pan3', 682, 594, 342, 64, 'linear-gradient(#e98a3a 0 14%,#f4efe6 14% 86%,#3f8a4a 86%)', '#b02a22', [])
s('atm', 0, 658, 110, 32, '#8a3f30', '#f2dcc0', [('A.T.M.', 25)])
s('godown', 110, 658, 250, 32, '#8a3f30', '#f2dcc0', [('દાણ ગોડાઉન', 26)])
s('sachiv', 0, 690, 320, 60, '#f3ece0', '#b5562f', [('ગ્રામ સચિવાલય ખાનપુર', 32)])
s('vjs', 0, 750, 320, 36, '#f6ead6', '#a5302a', [('વિજય પશુઆહાર', 32)], 'paint-order:stroke fill;-webkit-text-stroke:1px #2a7d74;')
s('slogan0', 512, 690, 512, 96, '#eef3ea', '#1d5c2f', [('સ્વચ્છ ગામ, સ્વસ્થ ગામ', 46)])
s(
    'road0',
    0,
    786,
    340,
    140,
    '#0b6b3a',
    '#fff',
    [('↑ થરાદ  4', 50), ('← ખાનપુર  1', 44)],
    'border:5px solid #fff;outline:4px solid #0b6b3a;outline-offset:-4px;',
)
s('road1', 340, 786, 342, 140, '#0b6b3a', '#fff', [('↑ નાગલા  3', 46), ('→ ખાનપુર  1', 46)], 'border:5px solid #fff;')
s('road2', 682, 786, 342, 140, '#0b6b3a', '#fff', [('↑ ડોડગામ  5', 46), ('↓ થરાદ  4', 46)], 'border:5px solid #fff;')
s('name', 0, 926, 256, 98, '#1c3f94', '#fff', [('ખાનપુર', 44), ('KHANPUR', 30)], 'border:3px solid #fff;line-height:1;')
s('kh08', 256, 926, 384, 98, '#0b6b3a', '#fff', [('ખાનપુર  0.80', 40), ('KHANPUR  0.80 KM', 28)], 'border:4px solid #fff;')
for i, (a, b, c) in enumerate([('થરાદ', '4', '#f0c419'), ('નાગલા', '3', '#e07b28'), ('ખાનપુર', '1', '#e07b28')]):
    S.append(
        (
            f'mile{i}',
            640 + i * 128,
            926,
            128,
            98,
            f'linear-gradient({c} 0 34%,#f4f1e8 34%)',
            '#111',
            [(a, 30), (b, 40)],
            '',
        )
    )
s(
    'scharch',
    0,
    1024,
    1024,
    82,
    '#fbf1e0',
    '#d8542a',
    [('શ્રી ખાનપુર પ્રાથમિક શાળા', 66)],
    'letter-spacing:7px;paint-order:stroke fill;-webkit-text-stroke:1.5px #5a2413;',
)
s('shiv', 0, 1106, 512, 75, '#fff', '#b4532a', [('શ્રી શિવ મંદિર', 46)], 'border:4px solid #b4532a;')
# the brown and white tiles of the block beside the Shiv temple's gate, drawn here
tl = '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="110"><rect width="220" height="110" fill="#6b5548"/>'
for r_ in range(14):
    for c_ in range(-1, 14):
        X, Y = c_ * 17 + (r_ % 2) * 8.5, r_ * 7.86
        tl += f'<path d="M{X + 1} {Y + 1}h13v3h-5v2.6h-8z" fill="#d9ccc1"/><path d="M{X + 9.5} {Y + 4.4}h5v2.4h-5z" fill="#93796a"/>'
tl = 'url(data:image/svg+xml;base64,' + base64.b64encode((tl + '</svg>').encode()).decode() + ')'
s('tile', 520, 1106, 220, 110, tl, '#000', [])
s('gogab', 0, 1220, 512, 70, '#eeeae0', '#a4553c', [('શ્રી ગોગા મહારાજ', 54)])
# the painted wall of the Goga Maharaj temple: hills, a lake and trees, drawn here
mu = '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="110"><rect width="220" height="110" fill="#a9d3e6"/><circle cx="176" cy="20" r="8" fill="#fbe9a8"/>'
for p_, c_ in (('0 58 34 28 66 56 98 20 138 58 170 34 220 60 220 80 0 80', '#7d95ad'), ('0 66 48 50 96 68 150 52 220 70 220 90 0 90', '#5f8f63')):
    mu += f'<polygon points="{p_}" fill="{c_}"/>'
mu += '<rect y="78" width="220" height="32" fill="#4c9fb4"/><path d="M0 92q40 -10 80 0t80 0t60 0V110H0z" fill="#69a552"/>'
for X, Y, q in ((22, 84, 15), (50, 88, 11), (196, 84, 16), (168, 90, 10)):
    mu += f'<rect x="{X - 1.5}" y="{Y}" width="3" height="14" fill="#6b4a2f"/><circle cx="{X}" cy="{Y - 4}" r="{q}" fill="#2f7a41"/>'
s('mural', 744, 1106, 220, 110, 'url(data:image/svg+xml;base64,' + base64.b64encode((mu + '</svg>').encode()).decode() + ')', '#000', [])
cone = '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="90"><path d="M14 40h32l-16 46z" fill="#e0a458"/><circle cx="21" cy="32" r="14" fill="#fff3ea"/><circle cx="39" cy="32" r="14" fill="#f3b6c4"/><circle cx="30" cy="19" r="13" fill="#fff"/></svg>'
bg = lambda v: 'url(data:image/svg+xml;base64,' + base64.b64encode(v.encode()).decode() + ')'
s(
    'vjp',
    0,
    1296,
    512,
    150,
    'linear-gradient(#fbf3e2 0 62%,#f1c08a 62% 76%,#fbf3e2 76%)',
    '#c4571c',
    [('<i style="color:#d2691e">વિજય</i><i style="color:#2f8f8a">પ્રોવિજન</i> <i style="color:#3f8f4c">સ્ટોર્સ</i>', 62), ('ખાનપુર', 25)],
    'border:7px solid #4a2a22;paint-order:stroke fill;-webkit-text-stroke:1.2px #5b2a1c;',
)
inf = '<svg xmlns="http://www.w3.org/2000/svg" width="258" height="150"><rect width="258" height="150" fill="#eef0ec"/>'
for a in range(4):
    for b in range(2):
        inf += f'<rect x="{12 + a * 60}" y="{30 + b * 34}" width="50" height="26" fill="{["#8f9a94", "#a9a08c", "#7f8f9a"][(a + b) % 3]}"/>'
for b in range(6):
    inf += f'<rect x="12" y="{104 + b * 7}" width="{230 - (b * 37) % 90}" height="2.4" fill="#9aa09c"/>'
s('info', 512, 1296, 258, 150, bg(inf + '<rect x="70" y="10" width="118" height="9" fill="#5d6a66"/></svg>'), '#000', [])
s('phone', 770, 1296, 254, 110, '#dc2a30', '#fff', [('મોબાઇલ રિચાર્જ', 36)])
wave = '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="104"><rect width="1024" height="104" fill="#c8252b"/><g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"><path d="M96 70a22 22 0 0 1 44 0M76 70a42 42 0 0 1 84 0"/></g><circle cx="118" cy="72" r="7" fill="#fff"/><rect x="210" y="16" width="5" height="72" fill="#fff"/></svg>'
s('netw', 0, 1446, 1024, 104, bg(wave), '#fff', [('નેટવર્ક હવે ખાનપુરમાં', 58)], 'padding-left:170px;')
cup = '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="180"><rect width="1024" height="180" fill="#ecd2dc"/><rect y="166" width="1024" height="14" fill="#6f2163"/><rect width="14" height="180" fill="#6f2163"/><rect x="1010" width="14" height="180" fill="#6f2163"/><g fill="#74206a"><path d="M150 72h124c2 44-18 74-62 74s-64-30-62-74z"/><ellipse cx="212" cy="152" rx="84" ry="7"/></g><path d="M274 84c40-8 44 38-6 40" fill="none" stroke="#74206a" stroke-width="11"/><g fill="none" stroke="#74206a" stroke-width="7" stroke-linecap="round"><path d="M186 60c-14-14 12-20 0-38M212 58c-14-14 12-22 0-42M238 60c-14-14 12-20 0-38"/></g></svg>'
s('chai', 0, 1550, 1024, 180, bg(cup), '#74206a', [('કડક મીઠી ચા', 100)], 'padding-left:200px;')
# the painted roof wall of the Chamunda temple: small pillars, a flower at each end, zigzags; the second one, for the sides, has no name
for id_, y_, t_ in (('chamunda', 1730, [('શ્રી ચામુંડા માં', 46)]), ('chambaj', 1870, [])):
    rw = '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="140"><rect width="640" height="140" fill="#f2c9b6"/><rect x="78" y="14" width="484" height="50" fill="#d9a07c"/>'
    for a in range(23):
        X = 82 + a * 21
        rw += f'<path d="M{X} 64V52q-2 -8 3 -14q3 -5 0 -12V14h10v12q-3 7 0 12q5 6 3 14v12z" fill="#f8dd9c"/>'
    for X in (40, 600):
        rw += f'<g fill="none" stroke="#cf5f5c" stroke-width="5"><circle cx="{X}" cy="40" r="25"/><circle cx="{X}" cy="40" r="13"/></g><circle cx="{X}" cy="40" r="6" fill="#c23c3a"/>'
    for a in range(33):
        X = a * 20 - 10
        rw += f'<path d="M{X} 126l10 -20l10 20" fill="none" stroke="#c9514e" stroke-width="6"/><path d="M{X} 106l10 -20l10 20" fill="none" stroke="#fbe6d6" stroke-width="5"/>'
    rw += '<rect y="132" width="640" height="8" fill="#e58a86"/><rect y="70" width="640" height="6" fill="#e9a29c"/>'
    if t_:
        rw += '<rect x="176" y="74" width="288" height="56" rx="6" fill="#f6d6c4"/>'
    s(id_, 0, y_, 640, 140, bg(rw + '</svg>'), '#a81418', t_, 'padding-top:66px;')
HT = 2010
CONE = f'<div style="left:{s_cone[0]}px;top:{s_cone[1]}px;width:60px;height:90px;background:{bg(cone)}"></div><div style="left:530px;top:520px;width:110px;height:50px;color:#fff;font-size:30px">આઈસ્ક્રીમ</div>'
h = f"<style>{css}*{{margin:0;box-sizing:border-box}}body{{width:1024px;height:{HT}px;background:#888;position:relative}}div{{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;line-height:1.12;white-space:pre;font-family:Baloo0,Baloo1,Hind2,Hind3}}i{{font-style:normal}}</style>"
for id, x, y, w, hh, bg, fg, L, e in S:
    h += (
        f'<div style="left:{x}px;top:{y}px;width:{w}px;height:{hh}px;background:{bg};color:{fg};{e}">'
        + ''.join(f'<span style="font-size:{z}px">{t}</span>' for t, z in L)
        + '</div>'
    )
with sync_playwright() as p:
    exe = os.environ.get('CHROME')
    b = p.chromium.launch(executable_path=exe) if exe else p.chromium.launch(channel='chrome')
    pg = b.new_page(viewport=dict(width=1024, height=HT))
    pg.set_content(h + CONE)
    pg.wait_for_function('document.fonts.ready.then(()=>true)')
    pg.wait_for_timeout(300)
    shot = pg.screenshot()
    b.close()
Image.open(io.BytesIO(shot)).convert('RGB').save(os.path.join(OUT, 'signs.webp'), quality=84, method=6)
with open(os.path.join(OUT, 'signs.json'), 'w') as o:
    json.dump({i: [x / 1024, y / HT, w / 1024, hh / HT] for i, x, y, w, hh, *_ in S}, o)
print(len(S), 'boards')
