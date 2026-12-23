# Brings the pages and the CSS of the design artifact's artboard (project/Revista.dc.html) into the site.
# Run from the repository root:
#   python tools/artifact/to_site.py <Revista.dc.html downloaded from the artifact>
# Only the <style> and the leaves (the pages) of docs/index.html change; its script stays as it is.
# Pictures and videos must already be in docs/assets/ as <id>.<ext>: the script stops and names any missing one.
import re, sys, os, glob
art = open(sys.argv[1], encoding='utf-8').read()
f = 'docs/index.html'
raw = open(f, encoding='utf-8', newline='').read()
nl = '\r\n' if '\r\n' in raw else '\n'
site = raw.replace('\r\n', '\n')
css = re.search(r'<style>(.*?)</style>', art, re.S).group(1)
leaves = art[art.index('<div class="leaf l1'):art.index('<div class="fold-u"')]
# goN handlers back to jump(spread, page)
go = {m.group(1): (m.group(2), m.group(3)) for m in re.finditer(r"go(\d+): \(\) => this\.jump\((\d+), '(pg\d+)'\)", art)}
leaves = re.sub(r'onClick="\{\{go(\d+)\}\}"', lambda m: "onclick=\"jump(%s,'%s')\"" % go[m.group(1)], leaves)
leaves = re.sub(r' \{\{[fg]\d+\}\}', '', leaves)
leaves = re.sub(r'<button type="button" class="dog d[rl]" onClick="\{\{(next|prev)\}\}" tabIndex="-1" aria-hidden="true"></button>', '', leaves)
leaves = re.sub(r' \{\{c[ewi]\}\}', '', leaves)
leaves = re.sub(r' onClick="\{\{p[ewi]\}\}"', '', leaves)
leaves = re.sub(r' (autoplay|muted|loop|playsinline)=""', r' \1', leaves)
missing = []
def asset(m):
    hit = glob.glob('docs/assets/%s.*' % m.group(1))
    if not hit: missing.append(m.group(1)); return m.group(0)
    return 'assets/' + os.path.basename(hit[0])
leaves = re.sub(r'/_blob/([0-9a-f]{32})', asset, leaves)
if missing: sys.exit('missing in docs/assets: ' + ' '.join(sorted(set(missing))))
left = re.findall(r'\{\{[^}]*\}\}', leaves)
if left: sys.exit('holes left: ' + ' '.join(sorted(set(left))))
site = re.sub(r'<style>.*?</style>', lambda m: '<style>' + css + '</style>', site, count=1, flags=re.S)
i, j = site.index('<div class="leaf l1"'), site.index('<div class="fold-u"')
site = site[:i] + leaves + site[j:]
open(f, 'w', encoding='utf-8', newline='').write(site.replace('\n', nl))
print('ok')
