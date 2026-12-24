"""Draws the badges Kick has no pictures of, and those BetterTTV has only as SVG, and writes server/kick_badges.blood
and server/bttv_badges.blood. Our own drawings, not theirs.
Run it from the repository: python3 tools/badges/kick.py [FOLDER to also write the PNGs to]"""
import base64, math, struct, sys, zlib
SIZE, FINE = 36, 6
WHITE = (255, 255, 255)

def box(x0, y0, x1, y1, r=0):
    def f(x, y):
        dx, dy = max(x0 + r - x, 0, x - (x1 - r)), max(y0 + r - y, 0, y - (y1 - r))
        return x0 <= x <= x1 and y0 <= y <= y1 and dx * dx + dy * dy <= r * r + 1e-9
    return f
def disc(cx, cy, r): return lambda x, y: (x - cx) ** 2 + (y - cy) ** 2 <= r * r
def poly(*p):
    def f(x, y):
        inside = False
        for (ax, ay), (bx, by) in zip(p, p[1:] + p[:1]):
            if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax: inside = not inside
        return inside
    return f
def line(w, *p):
    def f(x, y):
        for (ax, ay), (bx, by) in zip(p, p[1:]):
            t = max(0, min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
            if (x - ax - t * (bx - ax)) ** 2 + (y - ay - t * (by - ay)) ** 2 <= w * w / 4: return True
        return False
    return f
def star(cx, cy, r):
    return poly(*[(cx + math.sin(i * math.pi / 5) * r * (0.45 if i % 2 else 1), cy - math.cos(i * math.pi / 5) * r * (0.45 if i % 2 else 1)) for i in range(10)])

def tile(color): return (box(2, 2, 34, 34, 7), color)
BADGES = {
    'broadcaster': [tile((224, 49, 81)), (box(7, 12, 21, 25, 3), WHITE), (poly((22, 18), (29, 12), (29, 25)), WHITE)],
    'moderator': [tile((0, 150, 72)), (poly((18, 6), (28, 10), (27, 20), (18, 30), (9, 20), (8, 10)), WHITE)],
    'vip': [tile((226, 104, 20)), (poly((11, 10), (25, 10), (30, 17), (18, 29), (6, 17)), WHITE)],
    'og': [tile((0, 138, 160)), (disc(12, 18, 6), WHITE), (disc(12, 18, 2.6), (0, 138, 160)), (line(3.2, (28, 14), (25, 12.5), (22, 14.5), (21.5, 18), (22, 21.5), (25, 23.3), (28, 22), (28, 18.5), (25.5, 18.5)), WHITE)],
    'founder': [tile((196, 146, 0)), (star(18, 19, 12), WHITE)],
    'subscriber': [tile((130, 80, 223)), (star(18, 19, 12), WHITE)],
    'sub_gifter': [tile((60, 110, 230)), (box(8, 17, 28, 28, 1.5), WHITE), (box(7, 12, 29, 16, 1), WHITE), (line(2.6, (18, 12), (12, 7)), WHITE), (line(2.6, (18, 12), (24, 7)), WHITE), (box(16.7, 12, 19.3, 28), (60, 110, 230))],
    'verified': [(disc(18, 18, 16), (0, 150, 72)), (line(4.2, (10, 18.5), (16, 24.5), (26, 12.5)), WHITE)],
    'bot': [tile((98, 104, 120)), (box(8, 13, 28, 27, 3), WHITE), (disc(14, 20, 2.4), (98, 104, 120)), (disc(22, 20, 2.4), (98, 104, 120)), (line(2.4, (18, 13), (18, 8)), WHITE)],
    'staff': [tile((30, 34, 40)), (line(4.4, (13, 8.5), (13, 27.5)), (83, 252, 24)), (line(4.4, (24, 9), (14, 18), (24, 27)), (83, 252, 24))],
    'sidekick': [tile((190, 60, 170)), (disc(13, 14, 4.5), WHITE), (disc(24, 15, 3.6), WHITE), (box(6, 20, 20, 28, 4), WHITE), (box(21.5, 20, 30, 28, 3.5), WHITE)],
}

def png(shapes):
    rows = b''
    for py in range(SIZE):
        rows += b'\0'
        for px in range(SIZE):
            seen, total = 0, [0, 0, 0]
            for sy in range(FINE):
                for sx in range(FINE):
                    x, y, color = px + (sx + .5) / FINE, py + (sy + .5) / FINE, None
                    for f, c in shapes:
                        if f(x, y): color = c
                    if color: seen += 1; total = [a + b for a, b in zip(total, color)]
            # Coarse steps, so that it packs well.
            rows += bytes([min(255, round(t / seen / 8) * 8) for t in total] + [round(seen / FINE ** 2 * 8) * 255 // 8]) if seen else bytes(4)
    def chunk(kind, body): return struct.pack('>I', len(body)) + kind + body + struct.pack('>I', zlib.crc32(kind + body))
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', SIZE, SIZE, 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(rows, 9)) + chunk(b'IEND', b'')

# In BetterTTV's colours.
def letter(color): return [tile(color), (box(10, 8, 25, 28, 5), WHITE), (box(10, 8, 16, 28), WHITE), (box(15, 12, 21, 16, 2), color), (box(15, 20, 21, 24, 2), color)]
BTTV = {'developer': letter((213, 0, 20)), 'support_volunteer': letter((80, 105, 165)), 'emote_approver': letter((42, 178, 99)), 'translator': letter((230, 128, 34))}

def write(file, about, name, badges):
    out = f"/// {about} Made by tools/badges/kick.py; don't edit.\nnamespace coven_server\n\nconst {name}: Vec<(str, str)> = [\n"
    for role, shapes in badges.items():
        b = png(shapes)
        if len(sys.argv) > 1: open(f'{sys.argv[1]}/{role}.png', 'wb').write(b)
        out += f'    ("{role}", "{base64.b64encode(b).decode()}")\n'
    open(file, 'w').write(out + ']\n')
write('server/kick_badges.blood', 'The badges Kick draws itself and has no pictures of.', 'KICK_ROLES', BADGES)
write('server/bttv_badges.blood', "The badges of BetterTTV's team, which it only has as SVG.", 'BTTV_ROLES', BTTV)
