import re, sys
p = sys.argv[1]
s = open(p, encoding='utf8', newline='').read()
lines = s.split('\n')
idx = [i for i, l in enumerate(lines) if l.startswith('add(')]
mt = re.compile(r'^add\(".*?",\s*"(\w+)",\s*\[')

def tpl(l):
    m = mt.match(l)
    return m.group(1) if m else ''

def nn(l):
    m = mt.match(l)
    if not m:
        return -1
    body = l[m.end():]
    inq = False
    esc = False
    d = 1
    cnt = 0
    for ch in body:
        if inq:
            if esc:
                esc = False
            elif ch == chr(92):
                esc = True
            elif ch == '"':
                inq = False
            continue
        if ch == '"':
            inq = True
        elif ch == '[':
            d += 1
            if d == 2:
                cnt += 1
        elif ch == ']':
            d -= 1
            if d == 0:
                break
    return cnt

need = {'zigzag': 3, 'timeline': 3, 'cycle': 3, 'grid': 4, 'list': 3, 'converge': 3, 'radial': 4, 'hub': 2}
fixed = 0
for k, i in enumerate(idx):
    l = lines[i]
    t = tpl(l)
    n = nn(l)
    if t in need and 0 < n < need[t]:
        prev = tpl(lines[idx[k - 1]]) if k > 0 else ''
        nxt = tpl(lines[idx[k + 1]]) if k + 1 < len(idx) else ''
        cands = ['ladder', 'flow', 'versus'] if n == 2 else ['ladder', 'flow']
        new = next((c for c in cands if c != prev and c != nxt), 'ladder')
        lines[i] = l.replace('"%s"' % t, '"%s"' % new, 1)
        fixed += 1
        print(k + 1, t, n, '->', new)
open(p, 'w', encoding='utf8', newline='').write('\n'.join(lines))
print('fixed', fixed)
