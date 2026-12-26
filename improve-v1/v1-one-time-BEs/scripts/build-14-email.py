#!/usr/bin/env python3
"""Offer 14's sales emails from the approved letters. Usage: python3 scripts/build-14-email.py [e1|e3|e5]   (from v1-one-time-BEs; no argument = all three)
Reads  docs/14/sales-emails/<letter>.md
Writes <letter>.html (paste into AWeber), <letter>.txt (plain-text twin), <letter>-preview.html (look at it here).
The page shell is 11's, taken from build-11-email.py's layout, so the two match in the inbox."""
import re, os, sys
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../docs/14/sales-emails/')
NAME = '{{ subscriber.first_name | capitalize }}'
S3 = 'https://luna-assets-tsw.s3.ap-southeast-2.amazonaws.com/evelyn/'
LETTERS = {  # key: (letter file, picture, picture's alt text, first link number)
    'e1': ('14-E1-esl-v1', 'hero-twelve-words.jpg', 'Three tarot cards lying face-down, beside a notebook with twelve blank dashes', 1),
    'e3': ('promo/14-E3-same-card-three-times', 'hero-betrayal-card.jpg', 'The Seven of Swords lying face up on a kitchen table, beside the deck', 21),
    'e5': ('promo/14-E5-face-down', 'hero-face-down.jpg', 'Three tarot cards in a row on a kitchen table, the third one still face down', 41)}
PAGE = 'https://www.theseerwithin.com/tarot/twelve-words'
link = lambda c: f'{PAGE}?c={c}&fn={NAME}&utm_source=aweber&utm_medium=email&utm_campaign=be14_{KEY}&utm_content=c{c}'
CARD = {'the Sun': ('the-sun', 'The Sun: a small child on a white horse with arms flung wide, sunflowers along the wall behind'),
        'Strength': ('strength', 'Strength: a calm woman in white with both hands on the jaws of a lion'),
        'Justice': ('justice', 'Justice: a crowned figure in red between two stone pillars, a sword in one hand and scales in the other'),
        'Two of Cups': ('two-of-cups', 'Two of Cups: a young man and woman facing each other, each holding out a gold cup'),
        'Four of Cups': ('four-of-cups', 'Four of Cups: a young man under a tree with folded arms, a hand from a cloud offering him a cup'),
        'Seven of Swords': ('seven-of-swords', 'Seven of Swords: a man creeping away from bright tents with five swords in his arms'),
        'Three of Cups': ('three-of-cups', 'Three of Cups: three women dancing in a ring with their cups raised'),
        'Six of Wands': ('six-of-wands', 'Six of Wands: a rider with a wreath on a white horse, moving through a crowd'),
        'Page of Swords': ('page-of-swords', 'Page of Swords: a young person on a windy hill holding up a sword')}
def typo(s):
    s = s.replace('&', '&amp;'); s = re.sub(r"(?<=\w)'", '&rsquo;', s); s = re.sub(r"(^|[\s(])'", r'\1&lsquo;', s)
    s = re.sub(r'(^|[\s(>*])"', r'\1&ldquo;', s); return s.replace('"', '&rdquo;').replace("'", '&rsquo;')
def inline(s):
    names = s.count(NAME); s = s.replace(NAME, '@@N@@'); links = []
    s = re.sub(r'\[([^\]]+)\]\(\{\{BOOKING_URL\}\}\?c=(\d+)\)', lambda m: links.append((m[1], m[2])) or f'@@L{len(links)-1}@@', s)
    s = typo(s); s = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', s); s = re.sub(r'\*(.+?)\*', r'<em>\1</em>', s)
    for i, (label, c) in enumerate(links):
        s = s.replace(f'@@L{i}@@', f'<a href="{link(c).replace("&", "&amp;")}" target="_blank" rel="noopener noreferrer" style="color:#0000ff;text-decoration:underline;font-weight:bold;">{typo(label)}</a>')
    return s.replace('@@N@@', NAME)
def build(key):
    global KEY
    KEY = key; FILE, PIC, ALT, FIRST = LETTERS[key]; HERO = S3 + 'backend-14/' + PIC
    src = open(D + FILE + '.md').read(); body = src.split('<!-- LETTER START -->')[1].split('<!-- LETTER END -->')[0]
    out, txt = [], []
    for b in [' '.join(x.split('\n')).strip() for x in re.split(r'\n\s*\n', body) if x.strip()]:
        plain = re.sub(r'\*\*\[([^\]]+)\]\(\{\{BOOKING_URL\}\}\?c=(\d+)\)\*\*', lambda m: f'{m[1]}:\n{link(m[2])}', b)
        m = re.fullmatch(r'\*\[image: (.+?)\]\*', b)
        if m:
            k, alt = CARD[m[1]]; out.append(f'<p style="margin:0 0 20px;text-align:center;"><img src="{S3}tarot-rws/{k}.jpg" alt="{alt}" width="240" style="display:inline-block;width:240px;max-width:100%;height:auto;border-radius:16px;"></p>'); continue
        if b.startswith('# '):
            out.append(f'<p style="margin:0 0 14px;line-height:1.3;font-size:23px;font-weight:bold;color:#1a1a1a;text-align:center;">{inline(b[2:])}</p>'); txt.append(plain[2:]); continue
        if b.startswith('## '):
            out.append(f'<p style="margin:26px 0 12px;line-height:1.3;font-size:20px;font-weight:bold;color:#1a1a1a;">{inline(b[3:])}</p>'); txt.append(plain[3:].upper()); continue
        out.append(f'<p style="margin:0 0 16px;line-height:1.6;">{inline(b)}</p>'); txt.append(re.sub(r'\*+', '', plain))
        if len(out) == 2: out.append(f'<p style="margin:0 0 22px;"><img src="{HERO}" alt="{ALT}" width="540" style="display:block;width:100%;max-width:540px;height:auto;margin:0 auto;"></p>')
    shell = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build-11-email.py')).read().split("html=f'''")[1].split("'''\nopen(")[0]
    pre = re.search(r'\*\*Preheader:\*\* (.+)', src)[1].strip()
    shell = shell.replace('{{', '\x01').replace('}}', '\x02').replace('{chr(10).join(out)}', '\n'.join(out).replace('{{', '\x01').replace('}}', '\x02')).replace('I wasn&rsquo;t looking for them.', typo(pre))
    page = shell.replace('\x01', '{').replace('\x02', '}').replace('{ subscriber.first_name | capitalize }', NAME)
    assert re.findall(r'\?c=(\d+)', page) == [str(FIRST + i) for i in range(5)] and 'BOOKING_URL' not in page and '—' not in ''.join(out)
    open(D + FILE + '.html', 'w').write(page); open(D + FILE + '.txt', 'w').write('\n\n'.join(txt) + '\n')
    open(D + FILE + '-preview.html', 'w').write(page.replace(NAME, 'Sarah').replace(HERO, ('../' if '/' in FILE else '') + 'img/' + PIC))
    print(KEY, 'names', page.count(NAME), 'links', page.count('?c='), 'blocks', len(out), 'words', len(' '.join(txt).split()))
for k in sys.argv[1:] or LETTERS: build(k)
