"""Paints the signboards of Bhabhar and Sanva: signs.webp, signs_hd.webp and signs.json in site/bhabhar/.

Every shop name here is made up. No company's name, mark or phone number may go on a board.
A shop picks one of three boards of its trade by itself (kirana0, kirana1, kirana2 ...), so keep the ids.

    python3 map/bhabhar/signs.py

Needs pillow, playwright and Google Chrome; set CHROME to use another Chromium.
"""

import base64, io, json, os
from playwright.sync_api import sync_playwright
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'site', 'bhabhar')
W = 2048
font = lambda p: base64.b64encode(open(os.path.join(HERE, '..', 'fonts', p), 'rb').read()).decode()
FACES = {
    'Baloo': ['baloo-bhai-2-gujarati-700-normal.woff2', 'baloo-bhai-2-latin-700-normal.woff2'],
    'Hind': ['hind-vadodara-gujarati-600-normal.woff2', 'hind-vadodara-latin-600-normal.woff2', 'hind-devanagari-600-normal.woff2'],
    'Mogra': ['mogra-gujarati-400-normal.woff2'],
    'Farsan': ['farsan-gujarati-400-normal.woff2'],
    'Shri': ['shrikhand-gujarati-400-normal.woff2'],
    'Rasa': ['rasa-gujarati-700-normal.woff2'],
    'Anek': ['anek-gujarati-gujarati-800-normal.woff2'],
}
css, FAM = '', {}
for name, files in FACES.items():
    for i, f in enumerate(files):
        css += f'@font-face{{font-family:{name}{i};src:url(data:font/woff2;base64,{font(f)})}}'
    FAM[name] = ','.join(f'{name}{i}' for i in range(len(files))) + ',Baloo0,Baloo1,Hind2'
svg = lambda w, h, body: (
    'url(data:image/svg+xml;base64,'
    + base64.b64encode(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{body}</svg>'.encode()).decode()
    + ')'
)

# ---- small pictures for the ends of the boards, 100 x 100 ----
PIC = dict(
    kirana='<path d="M22 40h56l-6 48H28z" fill="#e9c98a"/><path d="M30 40c0-30 40-30 40 0" fill="none" stroke="#7a4b20" stroke-width="5"/><circle cx="38" cy="36" r="11" fill="#c8432b"/><circle cx="55" cy="32" r="12" fill="#e8a13a"/><circle cx="66" cy="38" r="9" fill="#5a9a3c"/>',
    kapad='<path d="M50 14c14 0 16 14 16 24l14 46H20l14-46c0-10 2-24 16-24z" fill="#c2185b"/><path d="M34 40c12 10 20 10 32-2l8 26c-18 14-34 12-48 0z" fill="#ffca3a"/><path d="M42 16c4 8 12 8 16 0" fill="none" stroke="#fff" stroke-width="3"/>',
    dava='<rect x="14" y="14" width="72" height="72" rx="14" fill="#fff"/><path d="M41 24h18v17h17v18H59v17H41V59H24V41h17z" fill="#1c9a4a"/>',
    mobile='<rect x="30" y="8" width="40" height="84" rx="8" fill="#14171c"/><rect x="34" y="17" width="32" height="60" fill="#58b8f0"/><circle cx="50" cy="84" r="4" fill="#888"/><path d="M36 60l10-16 9 9 9-20" stroke="#fff" stroke-width="4" fill="none"/>',
    farsan='<ellipse cx="50" cy="74" rx="40" ry="12" fill="#fff"/><g fill="none" stroke="#f08a18" stroke-width="8"><circle cx="38" cy="52" r="15"/><circle cx="62" cy="52" r="15"/><circle cx="50" cy="36" r="15"/></g>',
    lokhand='<path d="M20 78l34-36 10 10-34 36z" fill="#f1c232"/><path d="M52 40a20 20 0 0 1 30-22l-13 12 4 8 9 2 11-10a20 20 0 0 1-30 22z" fill="#dfe3e8"/>',
    bij='<path d="M50 90V44" stroke="#2f7d32" stroke-width="6"/><path d="M50 56C22 56 16 34 16 24c24 0 34 12 34 32zM50 46c0-22 12-34 36-34 0 16-8 34-36 34z" fill="#59b04c"/><ellipse cx="50" cy="92" rx="26" ry="7" fill="#7a4b20"/>',
    soni='<path d="M18 30c6 44 58 44 64 0" fill="none" stroke="#ffd34d" stroke-width="7"/><circle cx="50" cy="72" r="12" fill="#ffd34d"/><circle cx="50" cy="72" r="6" fill="#d11f3a"/><g fill="#fff3b0"><circle cx="26" cy="50" r="5"/><circle cx="74" cy="50" r="5"/><circle cx="37" cy="61" r="5"/><circle cx="63" cy="61" r="5"/></g>',
    cha='<path d="M22 42h46v22c0 20-46 20-46 0z" fill="#fff"/><path d="M68 46c18-2 18 20 0 20" fill="none" stroke="#fff" stroke-width="6"/><path d="M34 34c-8-10 8-12 0-22M50 34c-8-10 8-12 0-22" stroke="#fff" stroke-width="4" fill="none"/><ellipse cx="45" cy="44" rx="21" ry="5" fill="#a7552a"/>',
    vaal='<g fill="none" stroke="#fff" stroke-width="6"><circle cx="28" cy="76" r="11"/><circle cx="60" cy="80" r="11"/><path d="M36 67l32-52M54 70L34 14"/></g>',
    darji='<path d="M18 74h64v8H18z" fill="#7a4b20"/><path d="M26 74V46h34v-8H40V28h36v46H66V56H38v18z" fill="#15181d"/><circle cx="76" cy="40" r="8" fill="#c0c5cc"/>',
    chappal='<path d="M12 66c18-2 26-14 38-20 16 12 38 8 38 24v6H12z" fill="#7b3f1d"/><path d="M34 58c10 2 14-2 20 10" stroke="#ffd34d" stroke-width="6" fill="none"/>',
    chopdi='<path d="M50 28c-12-9-28-9-38-5v52c10-4 26-4 38 5 12-9 28-9 38-5V23c-10-4-26-4-38 5z" fill="#fff"/><path d="M50 28v52" stroke="#8a8f98" stroke-width="4"/><g stroke="#4b7bc0" stroke-width="3"><path d="M20 38h20M20 48h20M20 58h20M60 38h20M60 48h20M60 58h20"/></g>',
    vij='<path d="M56 6L22 56h22l-8 38 40-54H52z" fill="#ffe14d"/>',
    garage='<circle cx="50" cy="50" r="40" fill="#1c1d20"/><circle cx="50" cy="50" r="24" fill="#c9ced6"/><g stroke="#1c1d20" stroke-width="5"><path d="M50 26v48M26 50h48M33 33l34 34M67 33L33 67"/></g>',
    dudh='<path d="M36 14h28v14l10 16v44H26V44l10-16z" fill="#fff"/><path d="M26 58h48v14H26z" fill="#2f73c4"/>',
    shak='<circle cx="34" cy="60" r="22" fill="#d8362a"/><path d="M34 40l6-12M34 40l-8-8" stroke="#2f7d32" stroke-width="5"/><path d="M54 80c-4-30 14-52 36-56-2 26-14 50-36 56z" fill="#6a2f8a"/><path d="M86 28l8-12" stroke="#2f7d32" stroke-width="6"/>',
    lot='<path d="M22 40h56l-8 50H30z" fill="#fff"/><path d="M30 40l6-16h28l6 16z" fill="#e8dcc4"/><path d="M50 52v24M42 60l8-8 8 8M42 70l8-8 8 8" stroke="#c98a2b" stroke-width="4" fill="none"/>',
    vasan='<path d="M22 36h56c2 34-10 50-28 50S20 70 22 36z" fill="#d7dce2"/><rect x="18" y="30" width="64" height="8" rx="4" fill="#f4f6f8"/><path d="M34 46c0 20 4 28 10 32" stroke="#fff" stroke-width="5" fill="none"/>',
    photo='<rect x="12" y="30" width="76" height="52" rx="8" fill="#16181c"/><rect x="36" y="20" width="28" height="14" fill="#16181c"/><circle cx="50" cy="56" r="18" fill="#8fd0f5"/><circle cx="50" cy="56" r="9" fill="#123"/>',
)
S = []


def s(id, w, h, bg, lines, extra='', pics=None):
    """lines: (text, size, colour, font, more css)"""
    S.append((id, w, h, bg, lines, extra, pics or []))


rays = lambda a, b: f'repeating-conic-gradient(from 0deg at 50% 130%,{a} 0 5deg,{b} 5deg 10deg)'
edge = lambda c, n=4: f'paint-order:stroke fill;-webkit-text-stroke:{n}px {c};'
drop = lambda c='rgba(0,0,0,.45)', d=3: f'text-shadow:{d}px {d}px 0 {c};'
LOOK = [  # background, big text, its outline or shadow, small text, border
    ('linear-gradient(#e3222a,#a80f1b)', '#fff', drop('#5b0008'), '#ffe27a', 'border:4px solid #ffd23c;'),
    ('linear-gradient(#ffe34d,#ffb700)', '#c8102e', edge('#fff', 5), '#143c8c', 'border:4px solid #c8102e;'),
    ('linear-gradient(#1556b8,#0a2f72)', '#ffe14d', drop('#041634'), '#fff', 'border:4px solid #fff;'),
    (rays('#fdf3d0', '#fbe3a0'), '#b3141d', edge('#fff', 6), '#0b5f33', 'border:5px solid #b3141d;'),
    ('linear-gradient(#0b8a4a,#045a2c)', '#fff', drop('#013417'), '#ffef9a', 'border:4px solid #ffef9a;'),
    ('linear-gradient(90deg,#e3222a 0,#e3222a 20%,#fff 20%)', '#c8102e', '', '#1a3e8c', 'border:3px solid #999;'),
    ('#f7f4ea', '#1f3f8f', '', '#b3261e', 'border:5px solid #1f3f8f;'),
    ('linear-gradient(100deg,#7a1fa2,#d81b60)', '#fff', drop('#3a0448'), '#ffe27a', ''),
    ('linear-gradient(#19a3b8,#0b6d7d)', '#fff', drop('#043c45'), '#fff6c2', 'border:4px solid #fff;'),
    ('linear-gradient(#fff 0 58%,#1b4fa0 58%)', '#d0021b', '', '#fff', 'border:3px solid #1b4fa0;'),
    ('linear-gradient(#ff8c1a,#e85d04)', '#fff', drop('#7a2c00'), '#fff2c0', 'border:4px solid #fff2c0;'),
    ('#e8f3ea', '#0c6b39', '', '#a3261b', 'border:5px solid #0c6b39;'),
]
# trade: three shops (name, what it sells, look, lettering)
SHOP = dict(
    kirana=[
        ('શ્રી ગણેશ કિરાણા સ્ટોર', 'અનાજ, કરિયાણું અને ઘરવખરી', 0, 'Baloo'),
        ('જલારામ પ્રોવિઝન સ્ટોર્સ', 'જથ્થાબંધ અને છૂટક', 3, 'Mogra'),
        ('મહાકાળી કરિયાણા ભંડાર', 'તેલ • ખાંડ • ચા • મસાલા', 1, 'Anek'),
    ],
    kapad=[
        ('અંબિકા સાડી સેન્ટર', 'સાડી, ડ્રેસ મટીરીયલ, ચણિયાચોળી', 7, 'Shri'),
        ('રાધે ફેશન', 'જેન્ટ્સ • લેડીઝ • ચિલ્ડ્રન વેર', 2, 'Mogra'),
        ('શ્રીનાથજી વસ્ત્ર ભંડાર', 'શૂટિંગ શર્ટિંગ અને પાઘડી', 3, 'Rasa'),
    ],
    dava=[
        ('સંજીવની મેડિકલ સ્ટોર', 'દવાઓ અને સર્જિકલ સામાન', 11, 'Baloo'),
        ('આરોગ્ય મેડિકલ', 'અંગ્રેજી અને આયુર્વેદિક દવા', 9, 'Anek'),
        ('ધન્વંતરિ મેડિકલ સ્ટોર્સ', 'દિવસ-રાત સેવા', 4, 'Baloo'),
    ],
    mobile=[
        ('જય અંબે મોબાઇલ', 'વેચાણ • રિપેરિંગ • રિચાર્જ', 2, 'Mogra'),
        ('ડિજિટલ મોબાઇલ પોઇન્ટ', 'એસેસરીઝ અને સીમ કાર્ડ', 7, 'Anek'),
        ('ઓમ મોબાઇલ કેર', 'બધી કંપનીના ફોન રિપેર', 5, 'Baloo'),
    ],
    farsan=[
        ('મહાલક્ષ્મી ફરસાણ હાઉસ', 'ગાંઠિયા • ફાફડા • જલેબી', 1, 'Shri'),
        ('સ્વાદ સ્વીટ એન્ડ નમકીન', 'તાજી મીઠાઈ અને નાસ્તો', 10, 'Mogra'),
        ('બાલાજી દાબેલી વડાપાંઉ', 'ગરમ નાસ્તા સેન્ટર', 0, 'Baloo'),
    ],
    lokhand=[
        ('વિશ્વકર્મા હાર્ડવેર', 'પાઇપ • કલર • સેનેટરી', 2, 'Anek'),
        ('શિવ શક્તિ આયર્ન એન્ડ સ્ટીલ', 'સળિયા, પતરાં, સિમેન્ટ', 9, 'Baloo'),
        ('કનૈયા પાઇપ્સ એન્ડ પેઇન્ટ્સ', 'ડ્રીપ, ફુવારા અને ફિટિંગ', 8, 'Baloo'),
    ],
    bij=[
        ('કિસાન એગ્રો સેન્ટર', 'બિયારણ • ખાતર • જંતુનાશક દવા', 4, 'Baloo'),
        ('ધરતી બીજ ભંડાર', 'એરંડા, રાયડો, જીરું, બાજરી', 1, 'Mogra'),
        ('ખેડૂત મિત્ર ફર્ટિલાઇઝર', 'ખેતીવાડીની તમામ વસ્તુઓ', 11, 'Anek'),
    ],
    soni=[
        ('શ્રીજી જ્વેલર્સ', 'સોના-ચાંદીના દાગીના', 0, 'Shri'),
        ('ઓમ સુવર્ણ ભંડાર', 'કંદોરા • ઝાંઝર • મંગળસૂત્ર', 7, 'Rasa'),
        ('મા આશાપુરા જ્વેલર્સ', 'હોલમાર્ક દાગીના', 4, 'Shri'),
    ],
    cha=[
        ('ગોપાલ ટી સ્ટોલ', 'કડક મીઠી ચા • પાન • ઠંડું', 0, 'Mogra'),
        ('મોમાઈ ટી એન્ડ પાન પાર્લર', 'ચા, કોફી, નાસ્તો', 10, 'Baloo'),
        ('રજવાડી ચા', 'મસાલેદાર કડક ચા', 1, 'Shri'),
    ],
    vaal=[('સ્ટાઇલ હેર આર્ટ', 'જેન્ટ્સ પાર્લર', 7, 'Mogra'), ('ન્યુ લુક હેર સલૂન', 'વાળ • દાઢી • ફેશિયલ', 2, 'Baloo'), ('રોયલ હેર કટિંગ સલૂન', 'એ.સી.', 0, 'Anek')],
    darji=[
        ('લક્ષ્મી ટેલર્સ', 'જેન્ટ્સ સ્પેશિયાલિસ્ટ', 6, 'Rasa'),
        ('જય માતાજી લેડીઝ ટેલર', 'બ્લાઉઝ અને ચણિયાચોળી', 3, 'Mogra'),
        ('ભારત ટેલર્સ', 'સૂટ • સફારી • કુર્તા', 9, 'Baloo'),
    ],
    chappal=[('સોનલ ફૂટવેર', 'ચપ્પલ • બૂટ • મોજડી', 10, 'Mogra'), ('પગરખાં ઘર', 'વાજબી ભાવ', 1, 'Shri'), ('ન્યુ ભારત બૂટ હાઉસ', 'બધી જાતનાં પગરખાં', 2, 'Baloo')],
    chopdi=[
        ('સરસ્વતી પુસ્તક ભંડાર', 'સ્કૂલ બુક્સ અને સ્ટેશનરી', 6, 'Baloo'),
        ('વિદ્યા સ્ટેશનર્સ', 'ઝેરોક્ષ • લેમિનેશન • ફોર્મ', 8, 'Anek'),
        ('જ્ઞાનગંગા બુક સ્ટોલ', 'નોટબુક, પેન, રમકડાં', 5, 'Mogra'),
    ],
    vij=[
        ('દીપ ઇલેક્ટ્રિક', 'મોટર રિવાઇન્ડિંગ • વાયરિંગ', 1, 'Anek'),
        ('પ્રકાશ ઇલેક્ટ્રિકલ્સ', 'પંખા • લાઇટ • કુલર', 2, 'Baloo'),
        ('ખોડલ ઇલેક્ટ્રોનિક્સ', 'ટી.વી. • ફ્રીજ • વોશિંગ મશીન', 0, 'Baloo'),
    ],
    garage=[
        ('પવન ઓટો ગેરેજ', 'બાઇક રિપેરિંગ અને સ્પેરપાર્ટ્સ', 2, 'Anek'),
        ('બજરંગ ટાયર પંચર', 'હવા • પંચર • ટ્યૂબલેસ', 10, 'Mogra'),
        ('ખેતેશ્વર ટ્રેક્ટર ગેરેજ', 'ટ્રેક્ટર અને જીપનું કામ', 4, 'Baloo'),
    ],
    dudh=[
        ('રાધે ક્રિષ્ના ડેરી પાર્લર', 'દૂધ • છાશ • ઘી • પનીર', 9, 'Baloo'),
        ('ગોકુલ દૂધ ઘર', 'તાજું દૂધ અને માવો', 6, 'Mogra'),
        ('નંદનવન આઈસ્ક્રીમ', 'કુલ્ફી • લસ્સી • શેક', 7, 'Shri'),
    ],
    shak=[('તાજાં શાકભાજી', 'રોજ સવારે ખેતરથી', 4, 'Mogra'), ('ભોલેનાથ ફ્રૂટ સેન્ટર', 'કેળાં • દાડમ • સફરજન', 3, 'Baloo'), ('ખેતરનું શાક', 'જથ્થાબંધ અને છૂટક', 11, 'Baloo')],
    lot=[
        ('અન્નપૂર્ણા ફ્લોર મિલ', 'અનાજ દળવાની ઘંટી', 6, 'Rasa'),
        ('જય ભવાની અનાજ દળવાની ઘંટી', 'ઘઉં • બાજરી • મસાલા', 1, 'Baloo'),
        ('શક્તિ મસાલા મિલ', 'હળદર, મરચું, ધાણાજીરું', 0, 'Baloo'),
    ],
    vasan=[
        ('મહાવીર વાસણ ભંડાર', 'સ્ટીલ • પિત્તળ • તાંબું', 5, 'Baloo'),
        ('લક્ષ્મીનારાયણ મેટલ', 'કરિયાવરનાં વાસણ', 8, 'Rasa'),
        ('નવરંગ ગિફ્ટ એન્ડ વાસણ', 'ઘરવખરીનો સામાન', 7, 'Mogra'),
    ],
    photo=[
        ('સ્વપ્ન ફોટો સ્ટુડિયો', 'લગ્ન • વિડિયો • પાસપોર્ટ ફોટા', 7, 'Shri'),
        ('દર્શન ડિજિટલ સ્ટુડિયો', 'ફોટો ફ્રેમ અને આલ્બમ', 2, 'Mogra'),
        ('યાદગાર ફોટોગ્રાફી', 'લગ્ન અને પ્રસંગના ફોટા', 9, 'Baloo'),
    ],
    bandh=[('ચામુંડા ટ્રેડર્સ', '', 6, 'Rasa'), ('હરિઓમ એન્ટરપ્રાઇઝ', '', 2, 'Baloo'), ('મારુતિ ટ્રેડિંગ', 'કમિશન એજન્ટ', 11, 'Baloo')],
)
BW, BH = 409, 82
for k, three in SHOP.items():
    for i, (big, small, look, fam) in enumerate(three):
        bg, fg, fx, sm, ex = LOOK[look]
        s(
            f'{k}{i}',
            BW,
            BH,
            bg,
            [(big, 39 if small else 44, fg, fam, fx + 'line-height:1.2;')] + ([(small, 17, sm, 'Hind', '')] if small else []),
            ex,
            [(PIC[k], 'left' if i != 1 else 'right')] if k in PIC else [],
        )
s('dukan', BW, BH, LOOK[0][0], [('કિરાણા સ્ટોર', 46, '#fff', 'Baloo', drop('#5b0008'))], LOOK[0][4])

# ---- offices, schools, temples: words as they stand on such boards; the places are real, the boards are not copied from them ----
A, B = 512, 102


def office(id, big, small, bg, fg, sm, size=44, fam='Baloo', extra='border:5px solid rgba(255,255,255,.85);'):
    s(id, A, B, bg, [(big, size, fg, fam, '')] + ([(small, 22, sm, 'Hind', '')] if small else []), extra)


office('nagar', 'ભાભર નગરપાલિકા', 'ભાભર, જિ. વાવ-થરાદ', '#1c4a8c', '#fff', '#ffe27a', 48)
office('chc', 'સામૂહિક આરોગ્ય કેન્દ્ર – ભાભર', 'સરકારી દવાખાનું', '#fff', '#c8102e', '#1c4a8c', 38, extra='border:5px solid #1c7a4a;')
office('eye', 'આંખની હોસ્પિટલ', 'ભાભર', '#0b6d5a', '#fff', '#fff6c2', 50)
office('library', 'તાલુકા પુસ્તકાલય', 'ભાભર', '#7a4a20', '#fff2d0', '#ffd98a', 46, 'Rasa')
office('post', 'ભારતીય ડાક  •  પોસ્ટ ઓફિસ ભાભર', 'डाक घर  •  BHABHAR POST OFFICE', '#c4161c', '#ffe14d', '#fff', 32)
office('adarsh', 'આદર્શ હાઈસ્કૂલ', 'ભાભર', '#fbe9b8', '#8a1f14', '#1c4a8c', 50, 'Rasa', 'border:5px solid #8a1f14;')
office('school1', 'સરકારી પ્રાથમિક શાળા નં. ૧', 'ભણશે ગુજરાત  •  ભાભર', '#f3c33c', '#6b1f12', '#1c4a8c', 40, extra='border:5px solid #6b1f12;')
office('sarvodayb', 'સર્વોદય વિદ્યામંદિર', 'ભાભર', '#fff', '#6a1f7a', '#c2571a', 46, 'Rasa', 'border:5px solid #6a1f7a;')
office('model', 'મોડેલ સ્કૂલ – ભાભર', 'ગુજરાત સરકાર', '#fff', '#c2571a', '#1c4a8c', 46, extra='border:5px solid #c2571a;')
office('vidya', 'સર્વોદય વિદ્યાલય – સનવા', 'તા. ભાભર', '#e2f1f6', '#1c4a8c', '#b3261e', 44, 'Rasa', 'border:5px solid #1c4a8c;')
office('station', 'ભાભર   भाभर', 'BHABHAR', '#ffd400', '#111', '#111', 50, extra='border:5px solid #111;')
office('pump', 'પેટ્રોલ પંપ', '', '#1e6e82', '#fff', '#fff', 58, 'Baloo', '')
office('apmc', 'ખેતીવાડી ઉત્પન્ન બજાર સમિતિ', 'માર્કેટ યાર્ડ – ભાભર', '#b34e38', '#fff4d6', '#ffe27a', 36)
s('bhint1', 620, 118, '#f8c81e', [('પાણી બચાવો, જીવન બચાવો', 50, '#b3261e', 'Baloo', '')], 'border:7px solid #1c4a8c;')
s('bhint2', 620, 118, '#f8c81e', [('વૃક્ષો વાવો, ગામ શોભાવો', 50, '#1c4a8c', 'Baloo', '')], 'border:7px solid #1c4a8c;')
s('sutra', 512, 56, '#c9d8ea', [('સ્વચ્છ ગામ  •  સ્વસ્થ ગામ', 32, '#1c4a8c', 'Hind', '')], 'border:4px solid #a5483a;')
bars = '<rect width="620" height="220" fill="#45454a"/>'
for b in range(11):
    for a, n in ((24, 200), (260, 130), (420, 170)):
        bars += f'<rect x="{a}" y="{78 + b * 12}" width="{n - (b * 53 + a) % 70}" height="4" fill="#c9c9c6"/>'
s('yojna', 620, 220, svg(620, 220, bars), [('ગામ વિકાસની યોજનાઓ', 42, '#f2f2ee', 'Baloo', 'transform:translateY(-74px);')])
s('tmkt', 620, 64, '#f3e6c0', [('તિરુપતિ માર્કેટ', 44, '#7a4a2a', 'Baloo', '')])
office('latigate', 'લાટી બજાર', 'ભાભર', '#2b2320', '#f1d48a', '#f1d48a', 50, 'Rasa', 'border:4px solid #b98a72;')
office('bus', 'ભાભર બસ સ્ટેશન', '', '#f6f2e4', '#c4161c', '#1c4a8c', 56, extra='border:5px solid #c4161c;')
office('harigau', 'શ્રી હરિધામ ગૌશાળા', 'ગાય માતાની સેવા', '#fff3d6', '#b3261e', '#0b6b3a', 46, 'Mogra', 'border:5px solid #b3261e;')
office('jalgau', 'શ્રી જલારામ ગૌશાળા', 'ગૌસેવા એ જ પ્રભુસેવા', '#ffe9b0', '#a3261b', '#1c4a8c', 46, 'Mogra', 'border:5px solid #a3261b;')
office('mandali', 'સનવા દૂધ ઉત્પાદક સહકારી મંડળી', 'તા. ભાભર', '#f4f8fc', '#1c4a8c', '#b3261e', 36, extra='border:5px solid #1c4a8c;')
office('derasar', 'શ્રી જૈન શ્વેતાંબર દેરાસર', '', '#fbf7ee', '#a3682a', '#a3682a', 42, 'Rasa', 'border:5px double #c79a4e;')
TW, TH = 512, 75
s('jalaram', TW, TH, '#fff3d6', [('શ્રી જલારામ બાપા મંદિર', 42, '#b3261e', 'Mogra', '')], 'border:4px solid #b3261e;')
s('ramji', TW, TH, '#fff', [('શ્રી રામજી મંદિર', 46, '#c2571a', 'Shri', '')], 'border:4px solid #c2571a;')
s('gayatri', TW, TH, '#fff6d8', [('શ્રી ગાયત્રી માતા મંદિર', 40, '#a3261b', 'Mogra', '')], 'border:4px solid #e08a1c;')
s('temple', TW, TH, '#fff3d6', [('॥ જય માતાજી ॥', 46, '#b3261e', 'Mogra', '')], 'border:4px solid #b3261e;')
s('sachiv', A, 94, '#f3ece0', [('ગ્રામ સચિવાલય – સનવા', 46, '#b5562f', 'Baloo', '')])
s('pan1', 342, 64, '#dcd8e4', [('સત્યમેવ જયતે', 44, '#2c3f86', 'Baloo', '')])
s('pan2', 342, 64, '#f4efe6', [('સનવા ગ્રામ પંચાયત', 36, '#b02a22', 'Baloo', '')])
s('pan3', 342, 64, 'linear-gradient(#e98a3a 0 14%,#f4efe6 14% 86%,#3f8a4a 86%)', [('તા. ભાભર', 34, '#1c4a8c', 'Baloo', '')])
inf = '<rect width="258" height="150" fill="#eef0ec"/><rect x="70" y="10" width="118" height="9" fill="#5d6a66"/>'
for a in range(4):
    for b in range(2):
        inf += f'<rect x="{12 + a * 60}" y="{30 + b * 34}" width="50" height="26" fill="{["#8f9a94", "#a9a08c", "#7f8f9a"][(a + b) % 3]}"/>'
for b in range(6):
    inf += f'<rect x="12" y="{104 + b * 7}" width="{230 - (b * 37) % 90}" height="2.4" fill="#9aa09c"/>'
s('info', 258, 150, svg(258, 150, inf), [])

# ---- beside the roads ----
G = '#0b6b3a'
rb = 'border:4px solid #fff;outline:3px solid #0b6b3a;outline-offset:-3px;'
s('nbh', 300, 150, '#ffd21f', [('ભાભર', 72, '#111', 'Baloo', ''), ('BHABHAR', 34, '#111', 'Hind', '')], 'border:6px solid #111;')
s('nsa', 300, 150, '#ffd21f', [('સનવા', 72, '#111', 'Baloo', ''), ('SANVA', 34, '#111', 'Hind', '')], 'border:6px solid #111;')
way = lambda t, z=40: (t, z, '#fff', 'Baloo', 'align-self:flex-start;margin-left:26px;')
s('dnhs', 400, 200, G, [way('← સુઈગામ', 48), way('→ ભાભર બજાર, થરાદ', 44)], rb)
s('dnh', 400, 200, G, [way('↑ સુઈગામ', 48), way('← રાધનપુર', 48)], rb)
s('dsuigam', 400, 200, G, [way('↑ ભાભર બજાર, થરાદ', 42), way('→ રાધનપુર', 48)], rb)
s('dtw', 300, 150, G, [way('→ સનવા  1', 44), way('↑ મોરવાડા', 38)], rb)
s('dte', 300, 150, G, [way('← સનવા  1', 44), way('↑ ભાભર  6', 38)], rb)
s('dsa', 300, 150, G, [way('← સનવા  2', 44), way('↑ સુઈગામ', 38)], rb)
s('dsb', 300, 150, G, [way('→ સનવા  2', 44), way('↑ ભાભર  5', 38)], rb)
s(
    'swachh',
    400,
    200,
    'linear-gradient(#fff 0 76%,#0c6b39 76%)',
    [('સ્વચ્છ ભાભર', 64, '#0c6b39', 'Mogra', ''), ('સુંદર ભાભર', 52, '#c2571a', 'Mogra', ''), ('ભાભર નગરપાલિકા', 26, '#fff', 'Hind', 'margin-top:10px;')],
    'border:5px solid #0c6b39;',
)
s(
    'welcome',
    400,
    200,
    rays('#fff4d0', '#ffe08a'),
    [('ભાભરમાં', 58, '#c8102e', 'Shri', edge('#fff', 6)), ('આપનું સ્વાગત છે', 48, '#1556b8', 'Mogra', edge('#fff', 6))],
    'border:8px solid #c8102e;',
)
ring = lambda t: svg(
    100,
    100,
    f'<rect width="100" height="100" fill="#c8102e"/><circle cx="50" cy="50" r="38" fill="#fff"/><text x="50" y="66" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="46" text-anchor="middle" fill="#111">{t}</text>',
)
tri = lambda t: svg(100, 100, f'<rect width="100" height="100" fill="#c8102e"/><path d="M50 20L85 86H15z" fill="#fff"/>{t}')
s('s40', 100, 100, ring(40), [])
s('s30', 100, 100, ring(30), [])
s('wjn', 100, 100, tri('<path d="M50 38v44M50 60h20" stroke="#111" stroke-width="8" fill="none"/>'), [])
s(
    'wrb',
    100,
    100,
    tri('<g fill="none" stroke="#111" stroke-width="6"><path d="M38 72a14 14 0 0 1 2-18M47 48a14 14 0 0 1 16 10M61 70a14 14 0 0 1-15 7"/></g>'),
    [],
)
s(
    'wsc',
    100,
    100,
    tri(
        '<circle cx="42" cy="49" r="5"/><circle cx="58" cy="52" r="4.5"/><path d="M42 55v16M42 71l-7 12M42 71l6 12M58 57v13M58 70l-5 12M58 70l6 12M34 62l24-1" stroke="#111" stroke-width="5" fill="none"/>'
    ),
    [],
)
s(
    'plat',
    360,
    180,
    '#ffd400',
    [('ભાભર', 58, '#111', 'Baloo', ''), ('भाभर', 46, '#111', 'Hind', ''), ('BHABHAR', 34, '#111', 'Hind', '')],
    'border:6px solid #111;',
)
s('ruko', 200, 100, '#fff', [('રોકો', 60, '#c8102e', 'Baloo', '')], 'border:6px solid #c8102e;')

# ---- at the cow circle: a hospital without its name, the waiting shelter, adverts on the hoardings ----
s('hosp', 624, 51, '#fbfbf8', [('મલ્ટી સ્પેશિયાલિટી હોસ્પિટલ', 34, '#c8202a', 'Baloo', '')])
s('hosp2', 480, 41, '#f6f7f8', [('ઇમરજન્સી ૨૪ કલાક  •  મેડિકલ સ્ટોર', 27, '#1c4a8c', 'Baloo', '')])
s('vishram', 624, 41, 'linear-gradient(#a9bccb,#93a8ba)', [('મુસાફર વિશ્રામ સ્થાન  •  ભાભર', 27, '#40566b', 'Baloo', 'opacity:.8;')])
HO, HI = 409, 182
s(
    'hoard0',
    HO,
    HI,
    '#fbfaf6',
    [('ખેડૂત મેળો', 66, '#c8202a', 'Mogra', ''), ('માર્કેટ યાર્ડ, ભાભર', 34, '#0b6b3a', 'Baloo', ''), ('સૌ ખેડૂત મિત્રોને ભાવભર્યું આમંત્રણ', 20, '#333', 'Hind', '')],
    'border:3px solid #ddd;',
)
s(
    'hoard1',
    HO,
    HI,
    'linear-gradient(#2b3f8c 0 30%,#fbfaf6 30% 86%,#c8202a 86%)',
    [
        ('નવું વર્ષ મુબારક', 34, '#fff', 'Baloo', 'margin-bottom:12px;'),
        ('કિસાન એગ્રો સેન્ટર', 44, '#2b3f8c', 'Anek', ''),
        ('બિયારણ • ખાતર • દવા', 27, '#c8202a', 'Baloo', 'margin-bottom:16px;'),
    ],
    'border:3px solid #ddd;',
)
s(
    'hoard2',
    HO,
    HI,
    'linear-gradient(90deg,#ffd64a,#ffb21e)',
    [('જાહેરાત માટે', 50, '#9c1420', 'Baloo', ''), ('જગ્યા ખાલી છે', 58, '#9c1420', 'Mogra', '')],
    'border:4px solid #9c1420;',
)

# ---- painted on walls: slogans that stand on walls all over Gujarat, and adverts of the made-up shops above ----
PW, PH = 409, 170
wear = (
    '<filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".05 .055" numOctaves="5" seed="{}"/><feColorMatrix values="0 0 0 0 .93  0 0 0 0 .88  0 0 0 0 .80  0 0 0 2.6 -1.35"/></filter><rect width="409" height="170" filter="url(#n)" opacity=".34"/>'
    '<filter id="d"><feTurbulence type="fractalNoise" baseFrequency=".012 .004" numOctaves="3" seed="{}"/><feColorMatrix values="0 0 0 0 .36  0 0 0 0 .29  0 0 0 0 .22  0 0 0 2.2 -1.2"/></filter><rect width="409" height="170" filter="url(#d)" opacity=".5"/>'
)
MURAL = [
    ('#f4f1e6', '#0b6b3a', [('સ્વચ્છતા ત્યાં પ્રભુતા', 46, '#0b6b3a', 'Mogra'), ('કચરો કચરાપેટીમાં જ નાખો', 25, '#b3261e', 'Hind')]),
    ('#fbe3ea', '#c2185b', [('બેટી બચાવો', 50, '#c2185b', 'Mogra'), ('બેટી પઢાવો', 50, '#1c4a8c', 'Mogra')]),
    ('#e6f2fa', '#1556b8', [('જળ એ જ જીવન', 54, '#1556b8', 'Shri'), ('પાણી બચાવો', 34, '#0b6b3a', 'Baloo')]),
    ('#eef5df', '#2f7d32', [('વૃક્ષો વાવો', 56, '#2f7d32', 'Mogra'), ('વરસાદ લાવો', 40, '#1c4a8c', 'Mogra')]),
    ('#fff1c9', '#8a1f14', [('સૌ ભણે, સૌ આગળ વધે', 44, '#8a1f14', 'Baloo'), ('બાળકને રોજ શાળાએ મોકલો', 25, '#1c4a8c', 'Hind')]),
    ('#fff6a8', '#b3261e', [('બે ટીપાં જિંદગીનાં', 48, '#b3261e', 'Mogra'), ('પોલિયો રવિવાર', 32, '#143c8c', 'Baloo')]),
    ('#f4f4f0', '#111', [('ઝડપની મજા, મોતની સજા', 41, '#c8102e', 'Baloo'), ('હેલ્મેટ પહેરો, સલામત રહો', 27, '#111', 'Hind')]),
    ('#1556b8', '#ffe14d', [('જ્ઞાનદીપ ટ્યુશન ક્લાસીસ', 42, '#ffe14d', 'Baloo'), ('ધોરણ ૫ થી ૧૨  •  ભાભર', 28, '#fff', 'Hind')]),
    ('#e3222a', '#fff', [('વિશ્વકર્મા હાર્ડવેર', 50, '#fff', 'Anek'), ('પાઇપ • કલર • સેનેટરી  –  ભાભર', 26, '#ffe27a', 'Hind')]),
    ('#0b8a4a', '#ffe14d', [('કિસાન એગ્રો સેન્ટર', 50, '#ffe14d', 'Mogra'), ('બિયારણ • ખાતર • દવા  –  ભાભર', 26, '#fff', 'Hind')]),
    ('#ffcf1a', '#143c8c', [('ખેતેશ્વર ટ્રેક્ટર ગેરેજ', 48, '#143c8c', 'Baloo'), ('હાઈવે, ભાભર', 30, '#c8102e', 'Baloo')]),
    ('#fdf0f4', '#7a1fa2', [('અંબિકા સાડી સેન્ટર', 50, '#7a1fa2', 'Shri'), ('લગ્નની ખરીદી માટે  –  મેઇન બજાર', 25, '#c2185b', 'Hind')]),
    ('#f7ead2', '#b3261e', [('॥ જય માતાજી ॥', 58, '#b3261e', 'Mogra')]),
    ('#f1efe8', '#b3261e', [('અહીં કચરો નાખવો નહીં', 45, '#b3261e', 'Baloo'), ('ગામ આપણું, ચોખ્ખું આપણું', 27, '#0b6b3a', 'Hind')]),
    ('#e9f3f7', '#0b6d7d', [('વિદ્યા કમ્પ્યૂટર ક્લાસ', 48, '#0b6d7d', 'Anek'), ('ટાઇપિંગ • CCC • ઇન્ટરનેટ', 28, '#b3261e', 'Hind')]),
]
for i, (bg, line, words) in enumerate(MURAL):
    old = svg(PW, PH, wear.format(i + 3, i + 60))
    s(
        f'wall{i}',
        PW,
        PH,
        f'{old},{bg}',
        [(t, z, c, f, 'line-height:1.25;opacity:.93;') for t, z, c, f in words],
        f'border:5px solid {line};filter:saturate(.82) contrast(.94);',
    )

# painted on the parapet of the shelter at Sanva's turn-off, faded
s('patiyu', 400, 80, svg(400, 80, wear.format(9, 71)) + ',#ece3c8', [('સનવા પાટિયું', 54, '#a8321f', 'Mogra', 'opacity:.9;')], 'filter:saturate(.8);')

# ---- put the boards on the sheet, tallest first, row by row ----
order = sorted(range(len(S)), key=lambda i: (-S[i][2], -S[i][1]))
at, shelf = {}, []
for i in order:
    w, h = S[i][1], S[i][2]
    row = next((r for r in shelf if r[1] >= h and r[1] < h * 1.35 and r[2] + w <= W), None)
    if not row:
        row = [sum(r[1] for r in shelf), h, 0]
        shelf.append(row)
    at[i] = (row[2], row[0])
    row[2] += w
need = sum(r[1] for r in shelf)
H = -(-need // 64) * 64
print(len(S), 'boards on', W, 'x', H)
assert H <= 4096  # some phones take no bigger picture
page = f'<meta charset="utf-8"><style>{css}*{{margin:0;box-sizing:border-box}}body{{width:{W}px;height:{H}px;background:#777;position:relative}}div{{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;white-space:pre;line-height:1.1}}b{{position:absolute;top:8%;height:84%;aspect-ratio:1;background-size:contain;background-repeat:no-repeat}}span{{font-weight:400}}</style>'
for i, (id, w, h, bg, lines, extra, pics) in enumerate(S):
    x, y = at[i]
    pad = f'padding-{pics[0][1]}:{round(h * 0.86)}px;' if pics else ''
    page += f'<div data-fit="{1 if pics else 0}" style="left:{x}px;top:{y}px;width:{w}px;height:{h}px;background:{bg};{pad}{extra}">'
    page += ''.join(f'<b style="{side}:2%;background-image:{svg(100, 100, p)}"></b>' for p, side in pics)
    page += ''.join(f'<span style="font-size:{z}px;color:{c};font-family:{FAM[f]};{e}">{t}</span>' for t, z, c, f, e in lines) + '</div>'
# a line that is too long for its board gets smaller
fit = '''() => { for (const d of document.querySelectorAll('div')) { const p = getComputedStyle(d), room = d.clientWidth - parseFloat(p.paddingLeft) - parseFloat(p.paddingRight) - 14;
  for (const t of d.querySelectorAll('span')) { const w = t.getBoundingClientRect().width, r = room - (parseFloat(getComputedStyle(t).marginLeft) || 0); if (w > r) t.style.fontSize = parseFloat(t.style.fontSize) * r / w + 'px'; } } return document.fonts.size }'''
with sync_playwright() as p:
    exe = os.environ.get('CHROME')
    b = p.chromium.launch(executable_path=exe) if exe else p.chromium.launch(channel='chrome')
    pg = b.new_page(viewport=dict(width=W, height=H), device_scale_factor=1.5)
    pg.set_content(page)
    pg.wait_for_function('document.fonts.ready.then(()=>true)')
    pg.evaluate(fit)
    pg.wait_for_timeout(300)
    shot = pg.screenshot()
    b.close()
big = Image.open(io.BytesIO(shot)).convert('RGB')
# one and a half times as large for computers, plain for phones
big.save(os.path.join(OUT, 'signs_hd.webp'), quality=84, method=6)
big.resize((W, H), Image.LANCZOS).save(os.path.join(OUT, 'signs.webp'), quality=86, method=6)
e = 0.75  # half a dot inside, so that no neighbour shows at the edge
with open(os.path.join(OUT, 'signs.json'), 'w') as o:
    json.dump(
        {S[i][0]: [round((x + e) / W, 6), round((y + e) / H, 6), round((S[i][1] - 2 * e) / W, 6), round((S[i][2] - 2 * e) / H, 6)] for i, (x, y) in at.items()},
        o,
    )
print(os.path.getsize(os.path.join(OUT, 'signs.webp')) // 1024, 'KB')
