import json, sys
from collections import deque

def solve(rows):
    h = len(rows); w = max(map(len, rows))
    g = [r.ljust(w) for r in rows]
    walls, goals, boxes, p = set(), set(), set(), None
    for y, r in enumerate(g):
        for x, c in enumerate(r):
            if c == '#': walls.add((x, y))
            if c in '.*+': goals.add((x, y))
            if c in '$*': boxes.add((x, y))
            if c in '@+': p = (x, y)
    start = (p, frozenset(boxes))
    seen = {start}; q = deque([(start, 0)])
    while q:
        (p, b), d = q.popleft()
        if b == goals: return d
        for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
            n = (p[0]+dx, p[1]+dy)
            if n in walls: continue
            nb = b
            if n in b:
                m = (n[0]+dx, n[1]+dy)
                if m in walls or m in b: continue
                nb = (b - {n}) | {m}
            s = (n, nb)
            if s not in seen:
                seen.add(s); q.append((s, d+1))
    return None

levels = json.load(open(sys.argv[1]))
for i, l in enumerate(levels, 1):
    print(i, l["name"], solve(l["map"]))
