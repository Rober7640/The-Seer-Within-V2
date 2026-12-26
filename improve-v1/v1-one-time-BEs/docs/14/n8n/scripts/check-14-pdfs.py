#!/usr/bin/env python3
"""Look at every page of the PDFs in runs/ and say what a reader would trip over. Needs poppler and Pillow.
    python3 scripts/check-14-pdfs.py [name …]
Checks: US Letter, under 5 MB, page 1 the cover, page numbers, no near-empty page (last mark above a quarter of the page),
no page ending on a heading, a question or a card's label, twelve cards each with one picture, and one cards page
with twelve pictures and both sentences, on the page straight after "The words that replace it",
The Answer alone on the last page for bump buyers and nowhere for anyone else, no single line left at the top or foot."""
import collections, glob, json, os, re, subprocess, sys, tempfile
import xml.etree.ElementTree as ET
HERE = os.path.dirname(os.path.abspath(__file__)); RUNS = os.path.join(HERE, '../runs')
run = lambda *a: subprocess.run(a, check=True, capture_output=True, text=True).stdout
names = sys.argv[1:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(RUNS + '/*.pdf'))
bad = 0; pages_seen = collections.Counter(); biggest = 0; lowest = (1, ''); fills = []
def lines_of(page):
    out = []
    for w in page.iter('{http://www.w3.org/1999/xhtml}word'):
        y0, y1, x0, x1 = (float(w.get(k)) for k in ('yMin', 'yMax', 'xMin', 'xMax'))
        out.append((y1, y1 - y0, x0, x1, w.text))
    out.sort(); rows = []
    for w in out:
        if rows and abs(rows[-1][0][0] - w[0]) < 4: rows[-1].append(w)
        else: rows.append([w])
    return [dict(y=max(w[0] for w in r), h=max(w[1] for w in r), x=min(w[2] for w in r), right=max(w[3] for w in r),
                 t=' '.join(w[4] for w in sorted(r, key=lambda w: w[2]))) for r in rows]
HEADS = {'How the words got in', 'Why it was said', "What they’ve stood in front of", 'How they lose their hold', 'What was said', 'The words that replace it', 'The Twelve Words', 'Before I Put the Cards Away'}
flat = lambda s: re.sub(r'[^a-z ]', '', s.lower().replace('’', '')).split()
for n in names:
    f = f'{RUNS}/{n}.pdf'; meta = json.load(open(f'{RUNS}/{n}.json')); probs = []
    info = run('pdfinfo', f); pages = int(re.search(r'Pages:\s+(\d+)', info)[1]); size = os.path.getsize(f); biggest = max(biggest, size)
    if 'letter' not in info: probs.append('not US Letter')
    if size > 5e6: probs.append(f'{size/1e6:.1f} MB')
    tmp = tempfile.mktemp('.html'); run('pdftotext', '-bbox', f, tmp)
    pg = [lines_of(p) for p in ET.parse(tmp).getroot().iter('{http://www.w3.org/1999/xhtml}page')]; os.remove(tmp)
    if not pg[0] or 'The Twelve Words' not in pg[0][0]['t']: probs.append('page 1 is not the cover')
    spreads, answers = [], []
    for i, rows in enumerate(pg[1:], 2):
        if not rows or rows[-1]['t'] != str(i): probs.append(f'p{i}: no page number'); continue
        rows = rows[:-1]; last = rows[-1]; fill = last['y'] / 792
        if fill < lowest[0]: lowest = (fill, f'{n} p{i}')
        if fill < .30: probs.append(f'p{i}: near-empty ({fill:.0%})')
        spread = any('The twelve that replace it' in r['t'] for r in rows); fills.append(fill)
        if not spread and last['t'] != 'Evelyn' and (last['h'] > 26 or last['t'] in HEADS or re.match(r'Card \d+, ', last['t'])): probs.append(f'p{i}: ends on a heading "{last["t"]}"')
        # a lone line: one line of a paragraph on this page, the rest of it on the other
        before = pg[i - 2][-2] if i > 2 and len(pg[i - 2]) > 1 else None
        if before and len(rows) > 1 and rows[0]['h'] < 25 and before['right'] > 455 and rows[1]['y'] - rows[0]['y'] > 27 and not before['t'].endswith(('.', '”', '?', '!', ':')):
            probs.append(f'p{i}: a lone last line "{rows[0]["t"]}"')
        if len(rows) > 1 and last['right'] > 455 and last['y'] - rows[-2]['y'] > 27 and last['h'] < 25 and i < len(pg) and not last['t'].endswith(('.', '”', '?', '!', ':')):
            probs.append(f'p{i}: a lone first line "{last["t"]}"')
        if spread: spreads.append((i, rows))
        if any(r['t'] == 'The Answer' for r in rows): answers.append((i, rows))
    if len(spreads) != 1: probs.append(f'{len(spreads)} cards pages')
    else:
        i, rows = spreads[0]; words = flat(' '.join(r['t'] for r in rows))
        want = flat('What was said ' + meta['said'] + ' The twelve that replace it ' + meta['replacement'])
        if words != want: probs.append(f'cards page reads: {" ".join(words)}')
        imgs = [l for l in run('pdfimages', '-list', '-f', str(i), '-l', str(i), f).splitlines()[2:] if ' image ' in l]
        if len(imgs) != 12: probs.append(f'{len(imgs)} pictures on the cards page')
    total = len(run('pdfimages', '-list', f).splitlines()) - 2
    if total != 24: probs.append(f'{total} pictures in the file, not 24')
    cards = [int(m[1]) for rows in pg for r in rows if (m := re.match(r'Card (\d+), ', r['t']))]
    if cards != list(range(1, 13)): probs.append(f'card headings: {cards}')
    seen = [i for i, rows in enumerate(pg, 1) for r in rows if r['t'] == 'The words that replace it']
    close = [i for i, rows in enumerate(pg, 1) if rows and rows[0]['t'] == 'Before I Put the Cards Away']
    if not (spreads and seen and seen[0] < spreads[0][0] and close == [spreads[0][0] + 1]): probs.append(f'the cards page is out of place: scene p{seen}, cards p{[s[0] for s in spreads]}, close p{close}')
    if meta['bump'] and [a[0] for a in answers] != [pages]: probs.append(f'The Answer is on {[a[0] for a in answers]}, last page {pages}')
    if meta['bump'] and answers and answers[0][1][0]['t'] != 'The Answer': probs.append('The Answer shares its page')
    if not meta['bump'] and answers: probs.append('The Answer in a PDF that did not buy it')
    pages_seen[pages] += 1; bad += bool(probs)
    print(f"  {'FAIL' if probs else 'ok  '} {n}: {pages} pages, {size/1e6:.2f} MB" + ''.join(f'\n         {p}' for p in probs))
print(f'\n  {len(names) - bad} of {len(names)} PDFs clean · pages {dict(sorted(pages_seen.items()))} · biggest {biggest/1e6:.2f} MB · emptiest page {lowest[1]} filled to {lowest[0]:.0%} · pages under half full: {sum(x < .5 for x in fills)} of {len(fills)}\n')
sys.exit(1 if bad else 0)
