from lib import D
def f(n,*ps):
    p=D+f'14-P8-reading-{n}.md';s=open(p).read()
    for a,b in ps:
        assert s.count(a)==1,(n,s.count(a),a[:60]); s=s.replace(a,b)
    open(p,'w').write(s)
f('22',("I think you only told me to stop me from getting it wrong. But I rubbed it out, and I said, \"Where, then?\" And you told me.","I rubbed it out. \"Where, then?\" I said. And you told me."))
f('06',("I went back to the table. There were your keys, as good as in front of me, and the marks they'd left in your palm. I got my pencil, and I looked","I went back to the table and got my pencil, and I looked"))
f('08',("It was a brown button, {{FIRST_NAME}}.","It was an old gray button, {{FIRST_NAME}}."),("With my love, and one brown button,","With my love, and one gray button,"))
f('02',("and we went to that wedding together.","and we went to that wedding together. He'd called them up to say we'd come, so the little card never got sent."))
