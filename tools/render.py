"""Procedural renderer for EstateSphere demo media.

Produces equirectangular 360 panoramas of furnished rooms and rectilinear
"photos" (interiors and building exteriors). All output is original,
generated content owned by the project, suitable as demo placeholders.

Coordinates: x = east (right on plan), y = north (up on plan), z = up.
Plan coordinates (SVG, y down) map to render as (px, -py).
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageFilter


def srgb(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], dtype=np.float64)


def hash1(a):
    a = np.asarray(a, dtype=np.int64)
    a = (a * 374761393 + 668265263) & 0xFFFFFFFF
    a = ((a ^ (a >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((a ^ (a >> 16)) & 0xFFFF) / 65535.0


# ---------------------------------------------------------------- rays

def equirect_dirs(w, h):
    u = (np.arange(w) + 0.5) / w
    v = (np.arange(h) + 0.5) / h
    lon = (u - 0.5) * 2 * math.pi
    lat = (0.5 - v) * math.pi
    lon, lat = np.meshgrid(lon, lat)
    d = np.stack([np.cos(lat) * np.sin(lon), np.cos(lat) * np.cos(lon), np.sin(lat)], -1)
    return d.reshape(-1, 3)


def persp_dirs(w, h, yaw, pitch, fov):
    f = 1 / math.tan(math.radians(fov) / 2)
    xs = (np.arange(w) + 0.5) / w * 2 - 1
    ys = 1 - (np.arange(h) + 0.5) / h * 2
    xs, ys = np.meshgrid(xs, ys * h / w)
    fwd = np.array([math.sin(yaw) * math.cos(pitch), math.cos(yaw) * math.cos(pitch), math.sin(pitch)])
    right = np.array([math.cos(yaw), -math.sin(yaw), 0.0])
    up = np.cross(right, fwd)
    d = xs[..., None] * right + ys[..., None] * up + f * fwd
    d /= np.linalg.norm(d, axis=-1, keepdims=True)
    return d.reshape(-1, 3)


def slab(o, d, bmin, bmax):
    with np.errstate(divide='ignore', invalid='ignore'):
        inv = 1.0 / np.where(np.abs(d) < 1e-9, 1e-9, d)
    t1 = (bmin - o) * inv
    t2 = (bmax - o) * inv
    tmin = np.minimum(t1, t2)
    tmax = np.maximum(t1, t2)
    tn = tmin.max(-1)
    tf = tmax.min(-1)
    axis = tmin.argmax(-1)
    hit = (tf > np.maximum(tn, 1e-4))
    return np.where(hit, tn, np.inf), axis


def sky_color(d, sky):
    z = np.clip(d[:, 2], -0.2, 1)
    top, hor = srgb(sky[0]), srgb(sky[1])
    k = np.clip(z * 1.6, 0, 1)[:, None] ** 0.7
    return hor * (1 - k) + top * k


def skyline(d, seed, sky, tone):
    """Sky with a distant city silhouette, seen through windows."""
    col = sky_color(d, sky)
    lon = np.arctan2(d[:, 0], d[:, 1])
    el = np.arcsin(np.clip(d[:, 2], -1, 1))
    b = np.floor((lon + math.pi) / (2 * math.pi) * 90).astype(int)
    hgt = 0.02 + 0.16 * hash1(b + seed) ** 2.2
    b2 = np.floor((lon + math.pi) / (2 * math.pi) * 37).astype(int)
    hgt2 = 0.01 + 0.07 * hash1(b2 + seed * 3)
    far = el < hgt2
    near = el < hgt
    c_far = srgb(tone) * 0.55 + sky_color(d, sky) * 0.45
    c_near = srgb(tone) * 0.8
    col = np.where(far[:, None], c_far, col)
    col = np.where((near & ~far)[:, None], c_far * 0.9 + 0.1, col)
    col = np.where((el < hgt * 0.6)[:, None] & near[:, None], c_near, col)
    ground = el < -0.0
    # city blocks seen from above: roofs, streets and tree canopy
    gb = np.floor((lon + math.pi) / (2 * math.pi) * 160).astype(int)
    ge = np.floor(np.log(np.maximum(-el, 1e-3)) * 9).astype(int)
    hv = hash1(gb * 7919 + ge * 31 + seed)
    roof = srgb(tone) * 0.35 + np.array([0.62, 0.6, 0.56]) * 0.65
    gcol = np.where((hv < 0.22)[:, None], np.array([0.42, 0.5, 0.36]), roof * (0.85 + 0.25 * hv[:, None]))
    street = ((gb % 9) == 0) | ((ge % 5) == 0)
    gcol = np.where(street[:, None], np.array([0.5, 0.5, 0.5]), gcol)
    haze = np.clip(1 + el * 6, 0, 1)[:, None] * 0.55
    gcol = gcol * (1 - haze) + sky_color(d, sky) * haze
    col = np.where(ground[:, None], gcol, col)
    return col


# ---------------------------------------------------------------- interiors

def render_room(room, dirs, cam):
    """room: dict with bounds, height, palette, features, furniture."""
    x0, y0, x1, y1 = room['bounds']
    H = room['height']
    pal = room['palette']
    o = np.array(cam, dtype=np.float64)
    n = dirs.shape[0]

    bmin = np.array([x0, y0, 0.0])
    bmax = np.array([x1, y1, H])
    with np.errstate(divide='ignore'):
        tb = np.where(dirs > 0, (bmax - o) / dirs, (bmin - o) / np.where(dirs == 0, -1e-9, dirs))
    t_room = tb.min(-1)
    face = tb.argmin(-1)  # 0 x-wall, 1 y-wall, 2 floor/ceiling

    t_best = t_room.copy()
    obj = np.full(n, -1)
    obj_axis = np.zeros(n, dtype=int)
    for i, f in enumerate(room['furniture']):
        t, ax = slab(o, dirs, np.array(f['min']), np.array(f['max']))
        closer = t < t_best
        t_best = np.where(closer, t, t_best)
        obj = np.where(closer, i, obj)
        obj_axis = np.where(closer, ax, obj_axis)

    p = o + dirs * t_best[:, None]
    col = np.zeros((n, 3))
    normal = np.zeros((n, 3))
    emissive = np.zeros(n, dtype=bool)
    is_room = obj < 0

    # ---- floor
    fl = is_room & (face == 2) & (dirs[:, 2] < 0)
    if pal['floor_kind'] == 'tile':
        s = pal.get('tile', 0.8)
        gx = np.abs(((p[:, 0] - x0) / s) % 1 - 0.5)
        gy = np.abs(((p[:, 1] - y0) / s) % 1 - 0.5)
        grout = (gx > 0.49) | (gy > 0.49)
        ix = np.floor((p[:, 0] - x0) / s).astype(int)
        iy = np.floor((p[:, 1] - y0) / s).astype(int)
        var = 0.94 + 0.06 * hash1(ix * 131 + iy)
        base = srgb(pal['floor'])[None] * var[:, None]
        # soft marble veining
        vein = 0.5 + 0.5 * np.sin(p[:, 0] * 3.1 + np.sin(p[:, 1] * 2.3) * 2.0 + ix)
        base = base * (0.97 + 0.03 * vein[:, None])
        c = np.where(grout[:, None], base * 0.82, base)
    else:
        pw = 0.19
        ix = np.floor((p[:, 0] - x0) / pw).astype(int)
        off = hash1(ix) * 2.4
        iy = np.floor((p[:, 1] - y0 + off) / 2.4).astype(int)
        var = 0.86 + 0.14 * hash1(ix * 977 + iy * 31)
        grain = 0.96 + 0.04 * np.sin((p[:, 1] + off) * 40 + hash1(ix) * 6)
        base = srgb(pal['floor'])[None] * (var * grain)[:, None]
        seam = (((p[:, 0] - x0) / pw) % 1 < 0.025) | ((((p[:, 1] - y0 + off) / 2.4) % 1) < 0.004)
        c = np.where(seam[:, None], base * 0.7, base)
    col[fl] = c[fl]
    normal[fl] = [0, 0, 1]

    # ---- ceiling
    ce = is_room & (face == 2) & (dirs[:, 2] > 0)
    col[ce] = srgb('#f4f3ef')
    normal[ce] = [0, 0, -1]
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    lights = []
    nx_l = max(1, int((x1 - x0) // 2.4))
    ny_l = max(1, int((y1 - y0) // 2.4))
    for i in range(nx_l):
        for j in range(ny_l):
            lx = x0 + (x1 - x0) * (i + 0.5) / nx_l
            ly = y0 + (y1 - y0) * (j + 0.5) / ny_l
            lights.append((lx, ly))
            r = np.hypot(p[:, 0] - lx, p[:, 1] - ly)
            em = ce & (r < 0.09)
            emissive |= em
            col[em] = [1.0, 0.98, 0.93]
            ring = ce & (r >= 0.09) & (r < 0.11)
            col[ring] = srgb('#d9d6cf')

    # ---- walls
    wl = is_room & (face != 2)
    wall_col = srgb(pal['wall'])
    col[wl] = wall_col
    # identify wall name
    wx = face == 0
    wname = np.where(wx, np.where(dirs[:, 0] > 0, 'E', 'W'), np.where(dirs[:, 1] > 0, 'N', 'S'))
    normal[wl & wx & (dirs[:, 0] > 0)] = [-1, 0, 0]
    normal[wl & wx & (dirs[:, 0] <= 0)] = [1, 0, 0]
    normal[wl & ~wx & (dirs[:, 1] > 0)] = [0, -1, 0]
    normal[wl & ~wx & (dirs[:, 1] <= 0)] = [0, 1, 0]
    along = np.where(wx, p[:, 1], p[:, 0])
    # subtle paint texture
    col[wl] *= (0.985 + 0.015 * hash1((p[wl, 2] * 200).astype(int) + (along[wl] * 200).astype(int) * 7))[:, None]
    # feature wall
    if pal.get('feature_wall'):
        fw = wl & (wname == pal['feature_wall'][0])
        col[fw] = srgb(pal['feature_wall'][1])
        if pal['feature_wall'][2] == 'slats':
            sl = ((along * 10) % 1) < 0.18
            col[fw & sl] *= 0.8
    # baseboard
    bb = wl & (p[:, 2] < 0.09)
    col[bb] = srgb('#f1efe9') * 0.95

    win_mask = np.zeros(n, dtype=bool)
    for ft in room['features']:
        on = wl & (wname == ft['wall']) & (along >= ft['u0']) & (along <= ft['u1']) & (p[:, 2] >= ft['z0']) & (p[:, 2] <= ft['z1'])
        du = np.minimum(along - ft['u0'], ft['u1'] - along)
        dz = np.minimum(p[:, 2] - ft['z0'], ft['z1'] - p[:, 2])
        edge = np.minimum(du, dz)
        if ft['kind'] == 'window':
            glass = on & (edge > 0.05)
            sc = skyline(dirs[glass], room.get('seed', 3), pal['sky'], pal.get('city', '#7a8794'))
            col[glass] = sc
            emissive |= glass
            win_mask |= glass
            frame = on & (edge <= 0.05)
            col[frame] = srgb(pal.get('frame', '#2f3437'))
            mull = glass & (np.abs(((along - ft['u0']) / max(ft['u1'] - ft['u0'], 0.1) * ft.get('panes', 3)) % 1) < 0.02)
            col[mull] = srgb(pal.get('frame', '#2f3437'))
            # sheer curtains at edges
            if ft.get('curtain', True):
                cu = on & ((along - ft['u0'] < 0.35) | (ft['u1'] - along < 0.35))
                fold = 0.9 + 0.1 * np.sin(along * 60)
                col[cu] = (srgb(pal.get('curtain', '#e9e4da')) * fold[:, None])[cu]
                emissive &= ~cu
        elif ft['kind'] == 'door':
            col[on] = srgb(pal.get('door', '#a07a55'))
            panel = on & (edge > 0.06) & (edge < 0.08)
            col[panel] *= 0.85
            frame = on & (edge < 0.03)
            col[frame] = srgb('#efece6')
            knob_u = ft['u1'] - 0.12 if ft.get('hinge', 'L') == 'L' else ft['u0'] + 0.12
            knob = on & (np.abs(along - knob_u) < 0.02) & (np.abs(p[:, 2] - 1.0) < 0.06)
            col[knob] = srgb('#c9b27a')
        elif ft['kind'] == 'arch':
            inner = on & (edge > 0.05)
            # portal: continue the ray into the next room (depth 4 m) for a believable glimpse
            dd = dirs[inner]
            pp = p[inner]
            perp = np.abs(dd[:, 0]) if ft['wall'] in ('E', 'W') else np.abs(dd[:, 1])
            t2 = ft.get('depth', 4.0) / np.maximum(perp, 1e-3)
            far = pp + dd * t2[:, None]
            zc = far[:, 2]
            # where does the ray hit floor or ceiling before the far wall?
            with np.errstate(divide='ignore', invalid='ignore'):
                tf = np.where(dd[:, 2] < 0, -pp[:, 2] / dd[:, 2], np.inf)
                tc = np.where(dd[:, 2] > 0, (H - pp[:, 2]) / dd[:, 2], np.inf)
            c = np.tile(srgb(ft.get('beyond', pal['wall'])) * 0.86, (inner.sum(), 1))
            fl_hit = tf < t2
            ce_hit = tc < t2
            fp = pp + dd * np.where(np.isfinite(tf), tf, 0)[:, None]
            plank = 0.85 + 0.12 * hash1(np.floor(fp[:, 0] / 0.19).astype(int) * 31 + np.floor(fp[:, 1] / 2.4).astype(int))
            c[fl_hit] = (srgb(pal['floor'])[None] * plank[:, None] * 0.82)[fl_hit]
            c[ce_hit] = srgb('#e9e8e3') * 0.9
            # soft falloff into the next room
            dist = np.minimum(np.minimum(tf, tc), t2)
            c *= (1 - 0.18 * np.clip(dist / 8, 0, 1))[:, None]
            # a window glow on the far wall
            if ft.get('far_window', True):
                along_far = far[:, 1] if ft['wall'] in ('E', 'W') else far[:, 0]
                mid = (ft['u0'] + ft['u1']) / 2
                win = (~fl_hit) & (~ce_hit) & (np.abs(along_far - mid) < 0.9) & (zc > 0.9) & (zc < 2.2)
                c[win] = sky_color(dd[win], pal['sky']) * 0.95
            col[inner] = c
            emissive |= inner
            col[on & (edge <= 0.05)] = srgb('#e8e5de')
        elif ft['kind'] == 'art':
            col[on] = srgb(ft['color'])
            inner = on & (edge > 0.04)
            a = (np.sin(along * ft.get('freq', 5)) * 0.5 + 0.5)[:, None]
            art = srgb(ft['color']) * (1 - a) + srgb(ft['color2']) * a
            col[inner] = art[inner]
        elif ft['kind'] == 'panel':
            col[on] = srgb(ft['color'])
        elif ft['kind'] == 'mirror':
            col[on] = srgb('#c9d3d6') * (0.9 + 0.1 * (p[on, 2] - ft['z0'])[:, None]) if False else srgb('#c4ced2')
            col[on & (edge < 0.03)] = srgb('#d8c79a')

    # ---- furniture
    for i, f in enumerate(room['furniture']):
        m = obj == i
        if not m.any():
            continue
        ax = obj_axis[m]
        nrm = np.zeros((m.sum(), 3))
        dd = dirs[m]
        nrm[np.arange(m.sum()), ax] = -np.sign(dd[np.arange(m.sum()), ax])
        normal[m] = nrm
        c = np.tile(srgb(f['color']), (m.sum(), 1))
        top = f.get('top')
        if top is not None:
            tm = nrm[:, 2] > 0.5
            c[tm] = srgb(top)
        if f.get('kind') == 'rug':
            pp = p[m]
            stripe = (np.sin((pp[:, 0] + pp[:, 1]) * 9) > 0.85)
            c[stripe] *= 0.88
        if f.get('kind') == 'screen':
            fr = nrm[:, 1] != 0
            c[fr] = srgb('#141719')
        if f.get('emit'):
            emissive[m] = True
        col[m] = c

    # ---- lighting
    shade = np.full(n, 0.6)
    for (lx, ly) in lights:
        L = np.array([lx, ly, H - 0.05]) - p
        dist = np.linalg.norm(L, axis=-1)
        Ln = L / np.maximum(dist, 1e-6)[:, None]
        ndl = np.clip((normal * Ln).sum(-1), 0, 1)
        shade += 0.45 * ndl / (1 + 0.09 * dist ** 2) / max(1, len(lights) ** 0.6)
    # window light
    for ft in room['features']:
        if ft['kind'] != 'window':
            continue
        wc = {'N': (None, y1), 'S': (None, y0), 'E': (x1, None), 'W': (x0, None)}[ft['wall']]
        if wc[0] is None:
            wp = np.array([(ft['u0'] + ft['u1']) / 2, wc[1], (ft['z0'] + ft['z1']) / 2])
        else:
            wp = np.array([wc[0], (ft['u0'] + ft['u1']) / 2, (ft['z0'] + ft['z1']) / 2])
        L = wp - p
        dist = np.linalg.norm(L, axis=-1)
        Ln = L / np.maximum(dist, 1e-6)[:, None]
        ndl = np.clip((normal * Ln).sum(-1), 0, 1)
        shade += 0.35 * ndl / (1 + 0.12 * dist ** 2)

    # ambient occlusion along room edges
    def edge_ao(d):
        return 1 - 0.28 * np.exp(-np.maximum(d, 0) / 0.22)
    ao = np.ones(n)
    ao[wl] *= edge_ao(p[wl, 2])
    ao[wl] *= edge_ao(H - p[wl, 2])
    dx = np.minimum(p[:, 0] - x0, x1 - p[:, 0])
    dy = np.minimum(p[:, 1] - y0, y1 - p[:, 1])
    ao[fl | ce] *= edge_ao(dx[fl | ce]) * edge_ao(dy[fl | ce])
    ao[wl & wx] *= edge_ao(dy[wl & wx])
    ao[wl & ~wx] *= edge_ao(dx[wl & ~wx])

    # contact shadows from furniture on floor and walls
    for f in room['furniture']:
        if f.get('kind') == 'rug' or f['min'][2] > 0.3:
            continue
        fx0, fy0, _ = f['min']
        fx1, fy1, fz1 = f['max']
        ddx = np.maximum(np.maximum(fx0 - p[:, 0], p[:, 0] - fx1), 0)
        ddy = np.maximum(np.maximum(fy0 - p[:, 1], p[:, 1] - fy1), 0)
        dd = np.hypot(ddx, ddy)
        flr = (fl | (obj >= 0) & (normal[:, 2] > 0.5) & (p[:, 2] < 0.05))
        ao[flr] *= 1 - 0.42 * np.exp(-dd[flr] / 0.14)
        # furniture sides near the floor
    fur = obj >= 0
    ao[fur & (normal[:, 2] < 0.5)] *= (0.78 + 0.22 * np.clip(p[fur & (normal[:, 2] < 0.5), 2] / 0.5, 0, 1))
    ao[fur & (normal[:, 2] < -0.5)] *= 0.6

    lit = col * (shade * ao)[:, None]
    lit = np.where(emissive[:, None], col, lit)
    tint = srgb(pal.get('tint', '#fff6ea'))
    lit = lit * (0.9 + 0.1 * tint)
    return np.clip(lit, 0, 1)


# ---------------------------------------------------------------- exteriors

def render_exterior(ext, dirs, cam):
    o = np.array(cam, dtype=np.float64)
    n = dirs.shape[0]
    col = sky_color(dirs, ext['sky'])
    # sun haze
    sun = np.array(ext.get('sun', [0.5, 0.7, 0.35]))
    sun /= np.linalg.norm(sun)
    s = np.clip((dirs * sun).sum(-1), 0, 1)
    col += (s ** 40)[:, None] * 0.25
    t_best = np.full(n, np.inf)
    kind = np.full(n, -1)
    normal = np.zeros((n, 3))

    # ground
    with np.errstate(divide='ignore', invalid='ignore'):
        tg = np.where(dirs[:, 2] < -1e-6, -o[2] / dirs[:, 2], np.inf)
    t_best = tg
    kind[np.isfinite(tg)] = 0
    normal[np.isfinite(tg)] = [0, 0, 1]

    for i, b in enumerate(ext['boxes']):
        t, ax = slab(o, dirs, np.array(b['min']), np.array(b['max']))
        closer = t < t_best
        t_best = np.where(closer, t, t_best)
        kind = np.where(closer, 10 + i, kind)
        m = closer
        nn = np.zeros((m.sum(), 3))
        nn[np.arange(m.sum()), ax[m]] = -np.sign(dirs[m][np.arange(m.sum()), ax[m]])
        normal[m] = nn

    for i, tr in enumerate(ext.get('trees', [])):
        c = np.array(tr['c'])
        r = tr['r']
        oc = o - c
        bq = (dirs * oc).sum(-1)
        cq = (oc * oc).sum() - r * r
        disc = bq * bq - cq
        t = np.where(disc > 0, -bq - np.sqrt(np.maximum(disc, 0)), np.inf)
        t = np.where(t > 0, t, np.inf)
        closer = t < t_best
        t_best = np.where(closer, t, t_best)
        kind = np.where(closer, 100 + i, kind)
        pp = o + dirs[closer] * t[closer][:, None]
        normal[closer] = (pp - c) / r
        # trunk
        tb, ax = slab(o, dirs, np.array([c[0] - 0.12, c[1] - 0.12, 0]), np.array([c[0] + 0.12, c[1] + 0.12, c[2] - r * 0.6]))
        closer = tb < t_best
        t_best = np.where(closer, tb, t_best)
        kind = np.where(closer, 200, kind)
        normal[closer] = [0, -1, 0]

    p = o + dirs * np.where(np.isfinite(t_best), t_best, 0)[:, None]
    hitg = kind == 0
    gk = ext.get('ground', 'lawn')
    if gk == 'lawn':
        gcol = srgb('#7f9a5f') * (0.9 + 0.1 * hash1((p[:, 0] * 3).astype(int) * 91 + (p[:, 1] * 3).astype(int)))[:, None]
    else:
        gcol = srgb('#cbc6bb') * (0.92 + 0.08 * hash1((p[:, 0] * 2).astype(int) * 91 + (p[:, 1] * 2).astype(int)))[:, None]
    # paving path / road
    for rd in ext.get('paths', []):
        on = (p[:, 0] > rd[0]) & (p[:, 0] < rd[2]) & (p[:, 1] > rd[1]) & (p[:, 1] < rd[3])
        gcol[on] = srgb(rd[4]) * (0.95 + 0.05 * hash1((p[on, 0] * 4).astype(int) + (p[on, 1] * 4).astype(int) * 13))[:, None]
    fog = 1 - np.exp(-np.where(np.isfinite(t_best), t_best, 0) / 260)
    col[hitg] = gcol[hitg]

    for i, b in enumerate(ext['boxes']):
        m = kind == 10 + i
        if not m.any():
            continue
        pp = p[m]
        nn = normal[m]
        c = np.tile(srgb(b['color']), (m.sum(), 1))
        if b.get('facade'):
            fz = b['facade']
            side = nn[:, 2] == 0
            along = np.where(nn[:, 0] != 0, pp[:, 1], pp[:, 0])
            fh = fz.get('floor', 3.2)
            zz = (pp[:, 2] - b['min'][2]) % fh
            ww = (along % fz.get('bay', 2.4))
            glass = side & (zz > fz.get('sill', 0.8)) & (zz < fh - 0.35) & (ww > 0.3) & (ww < fz.get('bay', 2.4) - 0.3) & (pp[:, 2] > b['min'][2] + fz.get('base', 0.3))
            refl = np.array(dirs[m])
            refl[:, :2] *= -1
            gc = sky_color(refl, ext['sky']) * 0.55 + srgb(fz.get('glass', '#3c5563')) * 0.45
            c[glass] = gc[glass]
            slab_line = side & (zz < 0.18)
            c[slab_line] = srgb(fz.get('band', '#e9e6df'))
            if fz.get('balcony'):
                bal = side & (zz > 0.18) & (zz < 1.1) & ((along // fz.get('bay', 2.4)) % 2 == 0)
                c[bal] = c[bal] * 0.55 + srgb('#9fb3bb') * 0.45
        if b.get('top'):
            c[nn[:, 2] > 0.5] = srgb(b['top'])
        col[m] = c

    for i, tr in enumerate(ext.get('trees', [])):
        m = kind == 100 + i
        leaf = srgb(tr.get('color', '#4f6b3a')) * (0.8 + 0.2 * hash1((p[m] * 9).astype(int).sum(-1)))[:, None]
        col[m] = leaf
    col[kind == 200] = srgb('#5b4636')

    solid = kind >= 0
    ndl = np.clip((normal * sun).sum(-1), 0, 1)
    shade = 0.62 + 0.5 * ndl
    # cheap shadows on ground from boxes: test ray toward sun
    gpts = hitg
    if gpts.any():
        sh = np.zeros(gpts.sum(), dtype=bool)
        for b in ext['boxes']:
            t, _ = slab(p[gpts] + 0.01, np.tile(sun, (gpts.sum(), 1)), np.array(b['min']), np.array(b['max']))
            sh |= np.isfinite(t)
        s2 = shade[gpts]
        s2[sh] *= 0.62
        shade[gpts] = s2
    col[solid] = col[solid] * shade[solid][:, None]
    col[solid] = col[solid] * (1 - fog[solid])[:, None] + sky_color(dirs[solid], ext['sky']) * fog[solid][:, None]
    return np.clip(col, 0, 1)


def to_image(arr, w, h, blur=0.0):
    img = Image.fromarray((arr.reshape(h, w, 3) ** (1 / 1.0) * 255).astype(np.uint8))
    if blur:
        img = img.filter(ImageFilter.GaussianBlur(blur))
    return img


def supersample(fn, w, h, ss=2):
    arr = fn(w * ss, h * ss)
    img = Image.fromarray((arr.reshape(h * ss, w * ss, 3) * 255).astype(np.uint8))
    return img.resize((w, h), Image.LANCZOS)
