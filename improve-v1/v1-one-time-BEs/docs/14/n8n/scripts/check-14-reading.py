"""Check the approved-shape readings (14-P7-reading-NN.md). Usage: python3 check-14-reading.py [NN ...]"""
import re,sys,os,glob
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../product/')
shape=open(D+'14-P2-shape.md').read()
tab=shape[shape.index('## The two sentences for each'):shape.index('## Which card falls where')]
S={m[1]:(m[2],m[3]) for m in re.finditer(r'\| \*\*(\d+)\*\* \| (.*?) \| (.*?) \|',tab)}
S['6']=("Leave it to her, she's the strong one, she'll manage, always has.","She's put it down now, so somebody else can pick it up.")
deal=shape[shape.index('## Which card falls where'):shape.index('**What is really')]
C={m[1]:[x.strip() for x in m[2].split('|')] for m in re.finditer(r'\| \*\*(\d+)\*\* \| (.*) \|',deal)}
Q=['What were they looking at when they said it?','What was going on when it was said?','How did I end up obeying words I never heard?','Was it to protect me, or to keep me small?','What was really behind it?','Was any of it true?','What do they make me do?','Is this what\'s been holding me back?','What have they kept me from?','What have I wanted all this time?','What will it sound like next time?','What do I do when I hear it?']
SMALL={'2','3','4','5','7','8','33'}
norm=lambda t:re.sub(r"[^a-z' ]",' ',t.lower().replace('’',"'")).split()
P=re.split(r'\n## ',open(D+'14-P4-passages.md').read())
bank={}
for p in P:
    k=p.split('\n')[0].strip()
    if k.isdigit():
        for t in('Expression A','Expression B','Soul Urge A','Soul Urge B'):
            m=re.search(rf'\*\*{t}\*\*\n\n(.*?)(?=\n\n\*\*|\Z)',p,re.S); bank.setdefault(t.upper(),[]).append(' '.join(m[1].split()))
files=[D+f'14-P7-reading-{a}.md' for a in sys.argv[1:]] or sorted(glob.glob(D+'14-P7-reading-*.md')); ok=True
for f in files:
    n=str(int(f[-5:-3])); raw=open(f).read(); bad=[]
    for t in bank:
        m=re.findall(rf'<!-- {t} -->\n(.*?)\n<!-- /{t} -->',raw,re.S)
        if len(m)!=1: bad.append('tag '+t)
        elif ' '.join(m[0].split()) not in bank[t]: bad.append('passage not word for word: '+t)
    t=re.sub(r'<!--.*?-->','',raw,flags=re.S); old,new=S[n]
    heads=re.findall(r'^\*\*Card (\d+), (?:the )?(.*?): (.*?)\*\*$',t,re.M)
    if len(heads)!=12: bad.append(f'{len(heads)} card headings')
    for i,(a,c,q) in enumerate(heads[:12]):
        want=C[n][i].replace('Wheel','Wheel of Fortune') if C[n][i]=='Wheel' else C[n][i]
        if int(a)!=i+1 or c!=want: bad.append(f'card {a} is {c}, want {want}')
        if q!=Q[i]: bad.append(f'question {i+1}')
    for h in('### How the words got in','### Why it was said','### What they\'ve stood in front of','### How they lose their hold','## The Twelve Words','### What was said','### The words that replace it','## Before I Put the Cards Away'):
        if h not in t: bad.append('heading '+h)
    if t.count('### Why it was said')!=2: bad.append('needs both "Why it was said" headings')
    if bad and any('heading' in b for b in bad): print(os.path.basename(f),bad); ok=False; continue
    a,b,c=t.index('### How the words got in'),t.index('## The Twelve Words\n'),t.index('## Before I Put the Cards Away'); cards,piece=t[a:b],t[b:c]
    i=0; ow=norm(old)
    for x in re.findall(r'\*\*([^*]+)\*\*',cards):
        if i<12 and norm(x)==[ow[i]]: i+=1
    if i!=12: bad.append(f'only {i}/12 words come out in order')
    if f'> **"{old}"**' not in piece: bad.append('old sentence not set in the centerpiece')
    if f'> **"{new}"**' not in piece: bad.append('new sentence not set in the centerpiece')
    if ' '.join(norm(new)) not in ' '.join(norm(piece.split(f'> **"{new}"**')[-1])): bad.append('new sentence not heard again in the second room')
    if ' '.join(norm(old)) in ' '.join(norm(t[:b])): bad.append('old sentence given away before the centerpiece')
    v='To keep you small' if n in SMALL else 'To protect you'
    if v.lower() not in cards.lower(): bad.append('card 4 verdict: '+v)
    for l in("Tonight I'm taking them out, one card at a time.","and then it isn't in you anymore.","I'll show you the whole picture: what was said, why it was said, and the words that go in its place.","The date told me where to look, and the name told me the rest.","So I went back up to the top of the sheet and read your name again, slowly, the way you'd read it if you'd never met you.","That's what twelve words have been standing in front of.","I said your name softly, the way you'd call it down a street at suppertime, and listened to the part that carries.","They're out, {{FIRST_NAME}}, all twelve.","there isn't one of them left in you. Now I can show you the whole picture.","This is what it looks like with the words gone:","**Is it too late for me?**"):
        if l not in t: bad.append('shared line: '+l[:45])
    for w in re.findall(r"\b(numerolog\w*|numbers?|digits?|vowels?|life path|expression|soul urge|sums?|crystals?|chakra|bracelet|quartz|citrine|you've felt|you've noticed|should have been said)\b",t,re.I): bad.append('word: '+w)
    if set(re.findall(r'\{\{(\w+)\}\}',t))-{'FIRST_NAME','BIRTH_NAME','DOB'}: bad.append('tokens')
    if t.count('{{FIRST_NAME}}')>7: bad.append(f"first name x{t.count('{{FIRST_NAME}}')}")
    if '—' in t or '–' in t: bad.append('dash')
    w=len(t.split()); wp=len(piece.split())
    if not 3400<=w<=4100: bad.append(f'{w} words')
    if not 850<=wp<=1200: bad.append(f'centerpiece {wp} words')
    print(os.path.basename(f),w,'words, centerpiece',wp,bad or 'OK'); ok&=not bad
sys.exit(not ok)
