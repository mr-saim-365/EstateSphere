"""Scene definitions for EstateSphere demo media. Writes images + tours.json."""
import json
import math
import os
import sys
import time

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from render import (equirect_dirs, persp_dirs, render_room, render_exterior, supersample)

OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/estatesphere/public/media'
QUICK = '--quick' in sys.argv
os.makedirs(OUT, exist_ok=True)

# ------------------------------------------------------------------ layouts
# plan coords in metres (x right, y down). Each room: id, name, type, rect, anchor wall (plan sense)
LAYOUTS = {
    'apartment': {
        'rooms': [
            dict(id='living', name='Living room', type='living', rect=(0, 0, 6, 5), anchor='W', tv=False),
            dict(id='kitchen', name='Kitchen & dining', type='kitchen', rect=(6, 0, 4.5, 5), anchor='N'),
            dict(id='master', name='Master bedroom', type='bedroom', rect=(0, 5, 5, 4.5), anchor='W'),
            dict(id='bedroom2', name='Second bedroom', type='bedroom', rect=(5, 5, 3.2, 4.5), anchor='S'),
            dict(id='bath', name='Bathroom', type='bath', rect=(8.2, 5, 2.3, 4.5), anchor='S'),
        ],
        'links': [
            ('living', 'kitchen', 'arch', 1.4, 3.6),
            ('living', 'master', 'door', 3.6, 4.5),
            ('living', 'bedroom2', 'door', 5.1, 5.95),
            ('bedroom2', 'bath', 'door', 5.5, 6.35),
        ],
        'windows': [
            ('living', 'N', 1.0, 5.0), ('living', 'W', 0.8, 4.2),
            ('kitchen', 'E', 0.8, 2.6),
            ('master', 'S', 1.0, 4.0), ('bedroom2', 'E', 0, 0),
            ('bath', 'E', 6.2, 7.6),
        ],
        'start': 'living',
    },
    'house': {
        'rooms': [
            dict(id='drawing', name='Drawing room', type='drawing', rect=(0, 0, 5, 5.5), anchor='N'),
            dict(id='living', name='Family lounge', type='living', rect=(5, 0, 6.5, 5.5), anchor='N'),
            dict(id='kitchen', name='Kitchen', type='kitchen', rect=(11.5, 0, 4.5, 5.5), anchor='E'),
            dict(id='master', name='Master bedroom', type='bedroom', rect=(0, 5.5, 5.5, 5), anchor='S'),
            dict(id='bedroom2', name='Bedroom 2', type='bedroom', rect=(5.5, 5.5, 4.5, 5), anchor='S'),
            dict(id='bath', name='Master bath', type='bath', rect=(10, 5.5, 3, 5), anchor='S'),
            dict(id='bedroom3', name='Bedroom 3', type='bedroom', rect=(13, 5.5, 3, 5), anchor='E'),
        ],
        'links': [
            ('drawing', 'living', 'arch', 1.3, 4.2),
            ('living', 'kitchen', 'arch', 1.2, 3.8),
            ('drawing', 'master', 'door', 3.6, 4.5),
            ('living', 'bedroom2', 'door', 7.0, 7.9),
            ('living', 'bath', 'door', 10.4, 11.2),
            ('kitchen', 'bedroom3', 'door', 14.0, 14.9),
        ],
        'windows': [
            ('drawing', 'W', 1.0, 4.5), ('living', 'N', 1.5, 5.0), ('kitchen', 'N', 1.0, 3.5),
            ('master', 'W', 6.5, 9.5), ('bedroom2', 'S', 6.2, 9.2), ('bath', 'S', 10.8, 12.2),
            ('bedroom3', 'S', 13.6, 15.4),
        ],
        'start': 'drawing',
    },
}

PALETTES = {
    'oak': dict(wall='#e8e5de', floor='#c39a6b', floor_kind='wood', sofa='#4f6d74', accent='#c7a46a', rug='#d9d2c4',
                feature_wall=('W', '#7b5b41', 'slats'), wood='#8a6748', counter='#f0eee9', cabinet='#3f5157',
                bed='#e9e4da', throw='#4f6d74', sky=('#7fa8c9', '#dfe9ef'), city='#8592a0', tint='#fff4e6', door='#a98563'),
    'marble': dict(wall='#e6e8e2', floor='#ebe8e2', floor_kind='tile', tile=0.9, sofa='#8b9b7d', accent='#d9c8a4', rug='#cfd3c7',
                   feature_wall=None, wood='#b99a74', counter='#f4f3f0', cabinet='#9fae96',
                   bed='#f1eee8', throw='#8b9b7d', sky=('#6e9cc4', '#e3edf2'), city='#7c8a96', tint='#fbf8f2', door='#d8d2c6'),
    'walnut': dict(wall='#d8d3cb', floor='#7a5a40', floor_kind='wood', sofa='#2f3b41', accent='#b8873b', rug='#a39b8e',
                   feature_wall=('W', '#34444a', 'flat'), wood='#4d3a2c', counter='#e8e4dc', cabinet='#26343a',
                   bed='#ece7df', throw='#b8873b', sky=('#3f6f9b', '#f0c99b'), city='#56606b', tint='#ffe9cf', door='#5e4636'),
    'family': dict(wall='#eee7da', floor='#b98b5f', floor_kind='wood', sofa='#c49d55', accent='#4c6a5b', rug='#e4dccb',
                   feature_wall=('N', '#9fb2a4', 'flat'), wood='#9b744f', counter='#efebe3', cabinet='#f3efe6',
                   bed='#f3eee4', throw='#4c6a5b', sky=('#86b0cf', '#e6eef1'), city='#8b97a1', tint='#fff2e0', door='#b28d66'),
    'stone': dict(wall='#e2e0dc', floor='#bdb6ab', floor_kind='tile', tile=0.6, sofa='#6c5e55', accent='#a7b6bb', rug='#d3cdc3',
                  feature_wall=None, wood='#7d6a58', counter='#2c3134', cabinet='#5f6b6f',
                  bed='#ebe8e3', throw='#6c5e55', sky=('#7ea3c2', '#e2e8ec'), city='#7d8893', tint='#f8f6f2', door='#cfc8bd'),
    'coastal': dict(wall='#eef0ec', floor='#d7c3a3', floor_kind='wood', sofa='#5f87a1', accent='#e2d3b5', rug='#e8e2d4',
                    feature_wall=('W', '#c9d8de', 'slats'), wood='#c2a57f', counter='#fafaf8', cabinet='#d9e3e6',
                    bed='#f6f4ef', throw='#5f87a1', sky=('#6fa6d6', '#eaf2f6'), city='#93a1ac', tint='#f7fbff', door='#e0d8c8'),
    'charcoal': dict(wall='#cfd0cc', floor='#5d5852', floor_kind='tile', tile=1.2, sofa='#8f7a66', accent='#c9b48a', rug='#8d8880',
                     feature_wall=('W', '#2e3335', 'flat'), wood='#3e3631', counter='#ecebe7', cabinet='#2f3436',
                     bed='#e7e4de', throw='#8f7a66', sky=('#5c86ad', '#dfe7ec'), city='#66717c', tint='#fff3e3', door='#3e3631'),
    'blush': dict(wall='#efe8e4', floor='#cdb08e', floor_kind='wood', sofa='#a88f86', accent='#6f8475', rug='#e7ddd6',
                  feature_wall=None, wood='#a07e60', counter='#f5f2ee', cabinet='#c9bdb3',
                  bed='#f4efea', throw='#6f8475', sky=('#86aecb', '#ece9e4'), city='#8c96a0', tint='#fff6ef', door='#c9b49c'),
}


SHORT = {'living': 'Living', 'kitchen': 'Kitchen', 'master': 'Master bed', 'bedroom2': 'Bed 2', 'bedroom3': 'Bed 3', 'bath': 'Bath', 'drawing': 'Drawing'}


def plan_to_bounds(rect):
    px, py, w, d = rect
    return (px, -(py + d), px + w, -py)


def plan_wall_render(wall):
    # plan wall names (N = top of plan) are the same in render coords (N = +y).
    return wall


def plan_range_to_along(wall, a, b):
    """Convert a plan range along a wall to the render 'along' coordinate."""
    if wall in ('N', 'S'):
        return a, b
    return -b, -a


def to_world(anchor, bounds, u, v):
    x0, y0, x1, y1 = bounds
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    if anchor == 'S':
        return cx + u, y0 + v
    if anchor == 'N':
        return cx - u, y1 - v
    if anchor == 'W':
        return x0 + v, cy - u
    return x1 - v, cy + u


def depth_for(anchor, bounds):
    x0, y0, x1, y1 = bounds
    return (y1 - y0) if anchor in ('N', 'S') else (x1 - x0)


def width_for(anchor, bounds):
    x0, y0, x1, y1 = bounds
    return (x1 - x0) if anchor in ('N', 'S') else (y1 - y0)


def lbox(anchor, bounds, u0, u1, v0, v1, z0, z1, color, **kw):
    a = to_world(anchor, bounds, u0, v0)
    b = to_world(anchor, bounds, u1, v1)
    return dict(min=[min(a[0], b[0]), min(a[1], b[1]), z0], max=[max(a[0], b[0]), max(a[1], b[1]), z1], color=color, **kw)


OPP = {'N': 'S', 'S': 'N', 'E': 'W', 'W': 'E'}
SIDE = {'N': 'E', 'S': 'W', 'E': 'S', 'W': 'N'}


def lfeature(anchor, wall, bounds, u0, u1, z0, z1, **kw):
    """Feature on a wall given local u (along anchor frame) — only for the anchor or opposite wall."""
    a = to_world(anchor, bounds, u0, 0)
    b = to_world(anchor, bounds, u1, 0)
    if wall in ('N', 'S'):
        lo, hi = sorted([a[0], b[0]])
    else:
        lo, hi = sorted([a[1], b[1]])
    return dict(wall=wall, u0=lo, u1=hi, z0=z0, z1=z1, **kw)


def furnish(room, bounds, pal, H):
    t = room['type']
    A = room['anchor']
    D = depth_for(A, bounds)
    W = width_for(A, bounds)
    f, feats = [], []
    B = lambda *a, **k: f.append(lbox(A, bounds, *a, **k))
    if t in ('living', 'drawing'):
        sw = min(1.15, W / 2 - 0.4)
        B(-sw, sw, 0.05, 0.95, 0, 0.42, pal['sofa'])
        B(-sw, sw, 0.05, 0.3, 0, 0.86, pal['sofa'])
        B(-sw - 0.18, -sw, 0.05, 0.95, 0, 0.62, pal['sofa'])
        B(sw, sw + 0.18, 0.05, 0.95, 0, 0.62, pal['sofa'])
        B(-sw + 0.1, -sw + 0.55, 0.3, 0.42, 0.42, 0.72, pal['accent'])
        B(sw - 0.55, sw - 0.1, 0.3, 0.42, 0.42, 0.72, pal['accent'])
        B(-1.7, 1.7, 0.7, min(3.0, D - 1.2), 0, 0.012, pal['rug'], kind='rug')
        B(-0.6, 0.6, 1.45, 2.05, 0.3, 0.4, pal['wood'])
        B(-0.5, 0.5, 1.5, 2.0, 0, 0.3, '#3a3734')
        if t == 'living' and room.get('tv', True):
            B(-1.0, 1.0, D - 0.47, D - 0.03, 0, 0.45, pal['wood'])
            B(-0.8, 0.8, D - 0.1, D - 0.06, 0.95, 1.8, '#1c1f21', kind='screen')
        elif t == 'living':
            for s_ in (-1, 1):
                B(s_ * 1.3 - 0.33, s_ * 1.3 + 0.33, 2.7, 3.35, 0, 0.4, pal['accent'])
                B(s_ * 1.3 - 0.33, s_ * 1.3 + 0.33, 3.17, 3.35, 0, 0.74, pal['accent'])
        else:
            B(-sw, sw, D - 0.95, D - 0.05, 0, 0.42, pal['sofa'])
            B(-sw, sw, D - 0.3, D - 0.05, 0, 0.86, pal['sofa'])
            feats.append(lfeature(A, A, bounds, -0.9, 0.9, 1.25, 2.15, kind='art', color='#e9e2d3', color2=pal['accent'], freq=4))
        if W > 4.2:
            B(W / 2 - 0.55, W / 2 - 0.15, 0.15, 0.55, 0, 0.45, '#cdbfa9')
            B(W / 2 - 0.5, W / 2 - 0.2, 0.2, 0.5, 0.45, 1.35, '#5f7a4e')
    elif t == 'kitchen':
        L = min(W - 0.4, 3.6)
        B(-L / 2, L / 2, 0, 0.62, 0, 0.9, pal['cabinet'], top=pal['counter'])
        B(-L / 2, L / 2, 0, 0.36, 1.5, 2.25, pal['cabinet'])
        if D > 3.8:
            B(-1.0, 1.0, 1.9, 2.8, 0, 0.92, pal['wood'], top=pal['counter'])
            for s in (-0.6, 0.0, 0.6):
                B(s - 0.17, s + 0.17, 3.0, 3.34, 0, 0.68, '#3b3a37', top=pal['accent'])
            for s in (-0.55, 0.55):
                B(s - 0.12, s + 0.12, 2.23, 2.47, 1.85, 1.95, '#fff2d6', emit=True)
    elif t == 'bedroom':
        bw = 0.85 if W < 3.4 else 0.95
        B(-bw, bw, 0.05, 2.15, 0, 0.32, pal['wood'])
        B(-bw + 0.04, bw - 0.04, 0.08, 2.1, 0.32, 0.55, pal['bed'])
        B(-bw - 0.08, bw + 0.08, 0.0, 0.1, 0, 1.2, pal['wood'] if A != 'W' else pal['accent'])
        B(-bw + 0.12, -0.08, 0.15, 0.55, 0.55, 0.7, '#f8f6f1')
        B(0.08, bw - 0.12, 0.15, 0.55, 0.55, 0.7, '#f8f6f1')
        B(-bw - 0.02, bw + 0.02, 1.45, 1.85, 0.55, 0.58, pal['throw'])
        if W > 3.3:
            for s in (-1, 1):
                B(s * (bw + 0.15) - 0.25, s * (bw + 0.15) + 0.25, 0.05, 0.5, 0, 0.5, pal['wood'])
                B(s * (bw + 0.15) - 0.08, s * (bw + 0.15) + 0.08, 0.2, 0.36, 0.5, 0.8, '#fff1d6', emit=True)
        B(-1.5, 1.5, 1.0, min(3.1, D - 0.4), 0, 0.012, pal['rug'], kind='rug')
        if D > 3.9 and W > 3.4:
            ww = min(1.2, W / 2 - 0.3)
            B(-ww, ww, D - 0.62, D - 0.02, 0, 2.3, pal['cabinet'] if pal['cabinet'] != pal['counter'] else '#d8d2c6')
    elif t == 'bath':
        B(-0.7, 0.7, 0, 0.55, 0, 0.85, pal['wood'], top='#f6f5f2')
        feats.append(lfeature(A, A, bounds, -0.6, 0.6, 1.1, 1.95, kind='mirror'))
        B(-0.85, 0.85, D - 0.8, D - 0.05, 0, 0.58, '#f4f4f2')
        if W > 2.2:
            B(W / 2 - 0.55, W / 2 - 0.15, 1.2, 1.85, 0, 0.42, '#f6f6f4')
    return f, feats


def build_room(layout, room, pal, H, seed):
    bounds = plan_to_bounds(room['rect'])
    pal_room = dict(pal)
    fw = pal.get('feature_wall')
    if fw and room['type'] in ('living', 'drawing'):
        pal_room['feature_wall'] = (room['anchor'], fw[1], fw[2])
    elif fw and room['type'] == 'bedroom' and room['id'] == 'master':
        pal_room['feature_wall'] = (room['anchor'], fw[1], 'flat')
    else:
        pal_room['feature_wall'] = None
    feats = []
    doors = []
    rid = room['id']
    px, py, w, d = room['rect']
    for (a, b, kind, s0, s1) in layout['links']:
        if rid not in (a, b):
            continue
        other = b if rid == a else a
        orect = next(r for r in layout['rooms'] if r['id'] == other)['rect']
        ox, oy, ow, od = orect
        # find shared wall
        if abs(px + w - ox) < 1e-6:
            wall = 'E'
        elif abs(ox + ow - px) < 1e-6:
            wall = 'W'
        elif abs(py + d - oy) < 1e-6:
            wall = 'S'
        else:
            wall = 'N'
        u0, u1 = plan_range_to_along(wall, s0, s1)
        z1 = 2.4 if kind == 'arch' else 2.1
        beyond = pal['wall']
        feats.append(dict(wall=wall, u0=u0, u1=u1, z0=0.0, z1=z1, kind=kind, beyond=beyond, hinge='L'))
        # hotspot direction: centre of opening, in render coords
        if wall in ('N', 'S'):
            cxw, cyw = (u0 + u1) / 2, (bounds[3] if wall == 'N' else bounds[1])
        else:
            cxw, cyw = (bounds[2] if wall == 'E' else bounds[0]), (u0 + u1) / 2
        doors.append(dict(target=other, x=cxw, y=cyw))
    for (r, wall, s0, s1) in layout['windows']:
        if r != rid or s1 - s0 <= 0:
            continue
        u0, u1 = plan_range_to_along(wall, s0, s1)
        tall = room['type'] in ('living', 'drawing')
        feats.append(dict(wall=wall, u0=u0, u1=u1, z0=0.35 if tall else (1.4 if room['type'] == 'bath' else 0.9),
                          z1=2.55 if tall else 2.25, kind='window', panes=max(2, int((s1 - s0) / 1.2)),
                          curtain=room['type'] != 'bath'))
    furn, extra = furnish(room, bounds, pal_room, H)
    feats = extra + feats  # openings/windows override art
    return dict(bounds=bounds, height=H, palette=pal_room, features=feats, furniture=furn, seed=seed), doors


def cam_for(bounds):
    x0, y0, x1, y1 = bounds
    return [(x0 + x1) / 2, (y0 + y1) / 2, 1.55]


def photo_cam(room, bounds):
    """Camera in the corner opposite the anchor, aimed at the anchor wall."""
    A = room['anchor']
    D = depth_for(A, bounds)
    W = width_for(A, bounds)
    side = 1 if room['type'] != 'bath' else 0
    u = (W / 2 - 0.45) * (1 if side else 0)
    v = D - 0.85
    cx, cy = to_world(A, bounds, u, v)
    tx, ty = to_world(A, bounds, -W * 0.08, D * 0.25)
    yaw = math.atan2(tx - cx, ty - cy)
    return [cx, cy, 1.35], yaw


def render_pano(scene, cam, path, w=2048):
    h = w // 2
    ss = 1 if QUICK else 2
    img = supersample(lambda W_, H_: render_room(scene, equirect_dirs(W_, H_), cam), w, h, ss)
    img.save(path, quality=84, optimize=True, progressive=True)


def render_photo(scene, cam, yaw, path, w=1600, h=1067, fov=78, pitch=-0.1):
    ss = 1 if QUICK else 2
    img = supersample(lambda W_, H_: render_room(scene, persp_dirs(W_, H_, yaw, pitch, fov), cam), w, h, ss)
    img.save(path, quality=84, optimize=True, progressive=True)


# ------------------------------------------------------------------ exteriors

def ext_scene(kind, seed=1):
    rng = np.random.default_rng(seed)
    sky = [('#5f93c4', '#dbe8f0'), ('#4c7fb2', '#f2d7b3'), ('#78a6cc', '#e8eef1')][seed % 3]
    boxes, trees, paths = [], [], []
    cam = [0, -24, 1.6]
    yaw, pitch, fov = 0.0, 0.12, 68
    if kind == 'tower':
        boxes.append(dict(min=[-9, 0, 0], max=[9, 16, 4.5], color='#d7d2c8', facade=dict(floor=4.5, bay=3, glass='#2f4653', band='#cfc9be', base=0.4)))
        boxes.append(dict(min=[-6.5, 2, 4.5], max=[6.5, 13, 58], color='#e8e4dc', top='#cfcac0',
                          facade=dict(floor=3.3, bay=2.6, glass='#36505c', band='#efece5', balcony=True)))
        paths.append((-3, -30, 3, 0, '#9e9a92'))
        cam = [-14, -40, 1.6]
        yaw, pitch, fov = 0.32, 0.38, 62
        for x in (-12, -7, 7, 12):
            trees.append(dict(c=[x, -3, 3.2], r=2.0))
    elif kind == 'midrise':
        boxes.append(dict(min=[-11, 0, 0], max=[11, 14, 22], color='#ebe6dc', top='#d4cfc4',
                          facade=dict(floor=3.3, bay=2.8, glass='#3c5966', band='#f3f0ea', balcony=True)))
        paths.append((-2.5, -30, 2.5, 0, '#a6a198'))
        cam = [-6, -26, 1.6]
        yaw, pitch, fov = 0.2, 0.25, 66
        for x in (-9, -4, 4, 9):
            trees.append(dict(c=[x, -2.5, 2.8], r=1.8))
    elif kind == 'house':
        wall = ['#f1ede5', '#e8e2d6', '#dcd9d2'][seed % 3]
        boxes.append(dict(min=[-8, 0, 0], max=[8, 12, 3.6], color=wall, top='#d8d3ca', facade=dict(floor=3.6, bay=3.2, glass='#2e4450', band=wall, base=0.2, sill=0.4)))
        boxes.append(dict(min=[-6, 1.5, 3.6], max=[5, 11, 7.0], color=wall, top='#cfcac0', facade=dict(floor=3.4, bay=2.8, glass='#2e4450', band=wall, sill=0.8)))
        boxes.append(dict(min=[-8.3, -0.6, 3.6], max=[8.3, 12.6, 3.85], color='#6b6158'))
        boxes.append(dict(min=[-6.3, 1.2, 7.0], max=[5.3, 11.3, 7.25], color='#6b6158'))
        boxes.append(dict(min=[2, -0.4, 0], max=[3.6, 0.0, 2.6], color='#5e4636'))  # door
        boxes.append(dict(min=[-13, -9, 0], max=[-12.7, 14, 1.6], color='#cfc9bf'))
        boxes.append(dict(min=[12.7, -9, 0], max=[13, 14, 1.6], color='#cfc9bf'))
        paths.append((1, -14, 5, 0, '#b8b2a7'))
        paths.append((-4, -14, -0.5, 0, '#9c968c'))
        cam = [-9, -22, 1.6]
        yaw, pitch, fov = 0.38, 0.13, 64
        trees.append(dict(c=[-10.5, -4, 3.5], r=2.3))
        trees.append(dict(c=[10.5, 3, 4.0], r=2.6))
    elif kind == 'plot':
        boxes.append(dict(min=[-15, 0, 0], max=[15, 0.25, 0.6], color='#d3ccc0'))
        for x in range(-15, 16, 5):
            boxes.append(dict(min=[x - 0.15, -0.15, 0], max=[x + 0.15, 0.15, 1.0], color='#b9b0a2'))
        boxes.append(dict(min=[-40, 60, 0], max=[-20, 75, 9], color='#e3ded5', facade=dict(floor=3.3, bay=3, glass='#5b7380', band='#ebe8e2')))
        boxes.append(dict(min=[25, 70, 0], max=[45, 85, 12], color='#dcd6cc', facade=dict(floor=3.3, bay=3, glass='#5b7380', band='#ebe8e2')))
        paths.append((-40, -16, 40, -8, '#8d8a84'))
        cam = [0, -20, 1.7]
        yaw, pitch, fov = 0.05, 0.02, 72
        for x in (-30, -18, 18, 32, 50):
            trees.append(dict(c=[x, 40 + (x % 7) * 3, 4], r=3))
        return dict(boxes=boxes, trees=trees, paths=paths, sky=sky, ground='sand', sun=[0.6, 0.4, 0.5]), cam, yaw, pitch, fov
    elif kind == 'commercial':
        boxes.append(dict(min=[-12, 0, 0], max=[12, 18, 40], color='#bfc7cb', top='#9ca5aa',
                          facade=dict(floor=4.0, bay=1.6, glass='#2c4a5c', band='#c8cfd2', sill=0.1)))
        boxes.append(dict(min=[-14, -2, 0], max=[14, 0, 0.5], color='#cfcbc4'))
        paths.append((-30, -16, 30, -6, '#8a8782'))
        cam = [-18, -34, 1.6]
        yaw, pitch, fov = 0.42, 0.42, 62
        for x in (-10, 0, 10):
            trees.append(dict(c=[x, -4, 3.0], r=1.6))
    return dict(boxes=boxes, trees=trees, paths=paths, sky=sky, ground='lawn' if kind != 'commercial' else 'sand'), cam, yaw, pitch, fov


def render_ext(kind, seed, path, w=1600, h=1067):
    scene, cam, yaw, pitch, fov = ext_scene(kind, seed)
    ss = 1 if QUICK else 2
    img = supersample(lambda W_, H_: render_exterior(scene, persp_dirs(W_, H_, yaw, pitch, fov), cam), w, h, ss)
    img.save(path, quality=84, optimize=True, progressive=True)


# ------------------------------------------------------------------ jobs

TOURS = [
    ('t-skyline', 'apartment', 'walnut', 3.2),
    ('t-garden', 'house', 'family', 3.0),
    ('t-marina', 'apartment', 'marble', 2.9),
    ('t-oakwood', 'house', 'oak', 3.0),
]
PHOTO_SETS = [
    ('p-stone', 'apartment', 'stone', 2.9),
    ('p-coastal', 'apartment', 'coastal', 2.9),
    ('p-charcoal', 'apartment', 'charcoal', 3.0),
    ('p-blush', 'apartment', 'blush', 2.9),
    ('p-oak', 'apartment', 'oak', 2.9),
    ('p-family', 'apartment', 'family', 2.9),
]
EXTERIORS = [('tower', 1), ('tower', 2), ('midrise', 0), ('midrise', 1), ('house', 0), ('house', 1), ('house', 2),
             ('plot', 0), ('plot', 1), ('commercial', 0), ('commercial', 2)]


def yaw_pitch(cam, x, y, z):
    dx, dy, dz = x - cam[0], y - cam[1], z - cam[2]
    return math.atan2(dx, dy), math.atan2(dz, math.hypot(dx, dy))


def main():
    only = [a for a in sys.argv[2:] if not a.startswith('--')]
    tours_out = {}
    t0 = time.time()
    for (tid, lay, pal_name, H) in TOURS + PHOTO_SETS:
        if only and tid not in only and 'ext' not in only:
            continue
        if only and 'ext' in only and tid not in only:
            continue
        layout = LAYOUTS[lay]
        pal = PALETTES[pal_name]
        is_tour = tid.startswith('t-')
        d = os.path.join(OUT, tid)
        os.makedirs(d, exist_ok=True)
        scenes = []
        ronly = os.environ.get('ROOMS', '').split(',') if os.environ.get('ROOMS') else None
        for i, room in enumerate(layout['rooms']):
            scene, doors = build_room(layout, room, pal, H, seed=i * 7 + len(tid))
            skip = ronly is not None and room['id'] not in ronly
            bounds = scene['bounds']
            cam = cam_for(bounds)
            hs = []
            for dd in doors:
                yaw, pitch = yaw_pitch(cam, dd['x'], dd['y'], 1.0)
                tgt = next(r for r in layout['rooms'] if r['id'] == dd['target'])
                hs.append(dict(target=dd['target'], label=tgt['name'], yaw=round(yaw, 4), pitch=round(pitch, 4)))
            pcam, pyaw = photo_cam(room, bounds)
            if is_tour and not skip:
                render_pano(scene, cam, os.path.join(d, f'{room["id"]}.jpg'))
                render_pano(scene, cam, os.path.join(d, f'{room["id"]}-thumb.jpg'), w=512)
            if not skip and (is_tour or room['type'] in ('living', 'kitchen', 'bedroom', 'bath')):
                if not is_tour and room['id'] == 'bedroom2':
                    continue
                render_photo(scene, pcam, pyaw, os.path.join(d, f'photo-{room["id"]}.jpg'))
            px, py, w, dpt = room['rect']
            ax, ay = to_world(room['anchor'], bounds, 0, 0)
            vyaw, _ = yaw_pitch(cam, ax, ay, 1.2)
            scenes.append(dict(id=room['id'], name=room['name'], short=SHORT.get(room['id'], room['name']), view=round(vyaw, 4), type=room['type'],
                               plan=dict(x=px, y=py, w=w, h=dpt), size=f'{w:g} × {dpt:g} m',
                               area=round(w * dpt, 1), hotspots=hs))
            print(f'{tid}/{room["id"]} done {time.time() - t0:.0f}s', flush=True)
        if is_tour:
            tours_out[tid] = dict(id=tid, layout=lay, start=layout['start'], scenes=scenes)
    if tours_out:
        path = os.path.join(OUT, 'tours.json')
        prev = json.load(open(path)) if os.path.exists(path) else {}
        prev.update(tours_out)
        json.dump(prev, open(path, 'w'), indent=1)
    if not only or 'ext' in only:
        ed = os.path.join(OUT, 'exteriors')
        os.makedirs(ed, exist_ok=True)
        for kind, seed in EXTERIORS:
            render_ext(kind, seed, os.path.join(ed, f'{kind}-{seed}.jpg'))
            print(f'ext {kind}-{seed} {time.time() - t0:.0f}s', flush=True)


if __name__ == '__main__':
    main()
