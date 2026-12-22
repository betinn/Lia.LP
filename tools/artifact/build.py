# Builds the design artifact's artboard (project/Revista.dc.html) from the site, docs/index.html.
# Run from the repository root:
#   python tools/artifact/build.py <current Revista.dc.html from the artifact> <output path> tools/artifact/logic.js
# The current artboard gives the <head>, the jump handlers (goN) and the x-dc script tag.
# The build stops if the text or the pictures of the pages differ between the site and the artifact:
# bring those changes across by hand first.
import re,sys
art=open(sys.argv[1],encoding='utf-8').read()
site=open('docs/index.html',encoding='utf-8').read().replace('\r\n','\n')
def one(p,s): m=re.search(p,s,re.S); assert m,p; return m
css=one(r'<style>(.*?)</style>',site).group(1)
leaves=site[site.index('<div class="leaf l1"'):site.index('<div class="fold-u"')]
art_leaves=art[art.index('<div class="leaf l1'):art.index('<button type="button" class="dog dr')]
go={(m.group(2),m.group(3)):m.group(1) for m in re.finditer(r"go(\d+): \(\) => this\.jump\((\d+), '(pg\d+)'\)",art)}
leaves=re.sub(r"onclick=\"jump\((\d+),'(pg\d+)'\)\"",lambda m:'onClick="{{go%s}}"'%go[(m.group(1),m.group(2))],leaves)
leaves=re.sub(r'<div class="leaf l(\d+)" id="leaf\1">',r'<div class="leaf l\1 {{f\1}}" id="leaf\1">',leaves)
leaves=re.sub(r'<section class="(pg[^"]*)" id="pg(\d+)">',r'<section class="\1 {{g\2}}" id="pg\2">',leaves)
for a in ('autoplay','muted','loop','playsinline'): leaves=re.sub(r'(<video[^>]* )%s(?=[ >])'%a,r'\g<1>%s=""'%a,leaves)
leaves=leaves.replace('<a class="ctc ou" href="mailto:','<a class="ctc ou {{ce}}" href="mailto:')
leaves=re.sub(r'(<a class="ctc ou \{\{ce\}\}"[^>]*?rel="noopener")>',r'\1 onClick="{{pe}}">',leaves)
leaves=re.sub(r'<a class="ctc" (href="https://wa\.me/[^>]*?rel="noopener")>',r'<a class="ctc {{cw}}" \1 onClick="{{pw}}">',leaves)
leaves=re.sub(r'<a class="ctc" (href="https://www\.instagram\.com/juliagold\._/"[^>]*?rel="noopener")>',r'<a class="ctc {{ci}}" \1 onClick="{{pi}}">',leaves)
assert leaves.count('onClick="{{p')==3
leaves=re.sub(r'assets/([0-9a-f]{32})\.\w+',r'/_blob/\1',leaves)
R='<button type="button" class="dog dr" onClick="{{next}}" tabIndex="-1" aria-hidden="true"></button>'
L='<button type="button" class="dog dl" onClick="{{prev}}" tabIndex="-1" aria-hidden="true"></button>'
leaves=re.sub(r'(<section class="pg[^"]*" id="pg(\d+)">.*?)</section>',lambda m:m.group(1)+(R if int(m.group(2))<22 else '')+(L if int(m.group(2))>1 else '')+'</section>',leaves,flags=re.S)
def words(s): return re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',s)).strip()
assert words(leaves)==words(art_leaves)
assert sorted(set(re.findall(r'/_blob/\w+',leaves)))==sorted(set(re.findall(r'/_blob/\w+',art_leaves)))
head=art[:art.index('<style>')]
body_head=art[art.index('</helmet>'):art.index('<main')]
fold=site[site.index('<div class="fold-u"'):site.index('</main>')].strip()
ctl=art[art.index('<div class="ctl">'):art.index('<p class="hint d">')]
ctl=ctl.replace('class="ar" onClick="{{prev}}"','class="ar" disabled="{{atStart}}" onClick="{{prev}}"').replace('class="ar" onClick="{{next}}"','class="ar" disabled="{{atEnd}}" onClick="{{next}}"')
hints=one(r'<p class="hint d">.*?</p>\n<p class="hint m">.*?</p>',site).group(0)
oldscript=one(r'<script type="text/x-dc"[^>]*>',art).group(0)
gos=",\n".join("      go%s: () => this.jump(%s, '%s')"%(n,s,p) for (s,p),n in sorted(go.items(),key=lambda x:int(x[1])))
js=open(sys.argv[3],encoding='utf-8').read().replace('/*GOS*/',gos)
out=head+'<style>'+css+'</style>\n'+body_head+'<main class="book {{bookCls}}" id="topo">\n'+leaves+fold+'\n</main>\n'+ctl+hints+'\n</div>\n</x-dc>\n'+oldscript+'\n'+js+'</script>\n</body>\n</html>\n'
open(sys.argv[2],'w',encoding='utf-8',newline='\n').write(out)
print('ok',len(out))
