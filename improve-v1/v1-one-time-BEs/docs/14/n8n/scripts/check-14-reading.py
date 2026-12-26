import re,sys
D='/Users/joel/tsw-14/improve-v1/v1-one-time-BEs/docs/14/product/'
shape=open(D+'14-P2-shape.md').read()
tab=shape[shape.index('## The two sentences for each'):shape.index('## Which card falls where')]
S={m[1]:(m[2],m[3]) for m in re.finditer(r'\| \*\*(\d+)\*\* \| (.*?) \| (.*?) \|',tab)}
S['6']=("Leave it to her, she's the strong one, she'll manage, always has.","She's put it down now, so somebody else can pick it up.")
norm=lambda t:re.sub(r"[^a-z' ]",'',t.lower().replace('’',"'")).split()
for f in sys.argv[1:]:
    n=str(int(re.search(r'reading-(\d+)',f)[1])); raw=open(D+f).read(); bad=[]
    tags=['EXPRESSION A','SOUL URGE A','EXPRESSION B','SOUL URGE B']
    for t in tags:
        if raw.count(f'<!-- {t} -->')!=1 or raw.count(f'<!-- /{t} -->')!=1: bad.append('tag '+t)
    t=re.sub(r'<!--.*?-->','',raw,flags=re.S)
    old,new=S[n]
    if ' '.join(norm(old)) not in ' '.join(norm(t)): bad.append('old sentence missing')
    if ' '.join(norm(new)) not in ' '.join(norm(t)): bad.append('new sentence missing')
    bold=[' '.join(norm(b)) for b in re.findall(r'\*\*([^*]+)\*\*',t[:t.index('## The Twelve Words')])]
    ow=norm(old); i=0
    for b in bold:
        if i<12 and b==ow[i]: i+=1
    if i!=12: bad.append(f'only {i}/12 card words bold in order')
    for w in re.findall(r'\b(numerolog\w*|numbers?|digits?|vowels?|life path|expression|soul urge|sums?|crystals?|chakra|111|444|777)\b',t,re.I): bad.append('word: '+w)
    toks=set(re.findall(r'\{\{(\w+)\}\}',t))-{'FIRST_NAME','BIRTH_NAME','DOB'}
    if toks: bad.append(f'tokens {toks}')
    if '—' in t or '–' in t: bad.append('dash')
    print(f, len(t.split()),'words', 'first name x',t.count('{{FIRST_NAME}}'), bad or 'OK')
