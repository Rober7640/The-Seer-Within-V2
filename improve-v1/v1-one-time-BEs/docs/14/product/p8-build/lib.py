import re
D='/Users/joel/tsw-14/improve-v1/v1-one-time-BEs/docs/14/product/'
MID="""Somebody said them when you were out of the room, and they've been in you ever since. Tonight I'm taking them out, one card at a time.

Each card answers one question about them and gives up one word. I draw the word out and put it down on my sheet, and then it isn't in you anymore. When I have all twelve, I'll show you the whole picture: what was said, why it was said, and the words that go in its place.

The date told me where to look, and the name told me the rest.

"""
class R:
    def __init__(s,n): s.n=n; s.t=open(D+f'14-P7-reading-{n}.md').read().replace(f'14-P7 reading {n}:',f'14-P8 reading {n} (a real object is the thread, no imagined scene; Joel 2026-12-26):',1)
    def r(s,a,b):
        assert s.t.count(a)==1,(s.n,s.t.count(a),a[:70]); s.t=s.t.replace(a,b)
    def cut(s,a,z,b):
        assert s.t.count(a)>=1,(s.n,'start',a[:60]); i=s.t.index(a); assert z in s.t[i:],(s.n,'end',z[:60]); j=s.t.index(z,i+1); s.t=s.t[:i]+b+s.t[j:]
    def opening(s,txt,child,keep=None):
        i=s.t.index('\n{{FIRST_NAME}},\n')+len('\n{{FIRST_NAME}},\n\n'); j=s.t.index(child,i); s.t=s.t[:i]+txt.strip()+'\n\nFirst, there are twelve words that have to come out. '+MID+s.t[j:]
    def act(s,txt):
        i=s.t.index('### The words that replace it\n\n')+len('### The words that replace it\n\n'); j=s.t.index('> **"',i); s.t=s.t[:i]+txt.strip()+'\n\n'+s.t[j:]
    def save(s): open(D+f'14-P8-reading-{s.n}.md','w').write(s.t)
