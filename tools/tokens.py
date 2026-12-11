"""Sherlock Gym 11 design tokens: single source of truth.

Generates src/ds11-tokens.css and validates WCAG contrast for every theme and
accent preset. Run: python3 tools/tokens.py   (exit code 1 if any check fails)
"""
import sys, os, json

THEMES = {
    'obsidian': dict(label='Obsidian Dark', scheme='dark',
        canvas='#0A0B0D', nav='#111318', surface='#181B21', elevated='#22262E', hover='#262B34', selected='#2B3240',
        border='#303640', border_strong='#5F6878', fg='#F4F5F7', fg2='#A6ADB9', muted='#97A0AF',
        accent='#5686F5', accent_hover='#7199FA',
        success='#45C99A', warning='#D9AC60', error='#EE848D', info='#76A9FA'),
    'navy': dict(label='Midnight Navy', scheme='dark',
        canvas='#0A1020', nav='#0E1629', surface='#141E35', elevated='#1B2844', hover='#1F2D4C', selected='#253760',
        border='#2A3A5C', border_strong='#5A6E96', fg='#F2F5FA', fg2='#AEBAD0', muted='#97A5BE',
        accent='#6E9DFF', accent_hover='#8DB2FF',
        success='#4CCB9E', warning='#DDB067', error='#F28C95', info='#82B1FF'),
    'graphite': dict(label='Graphite', scheme='dark',
        canvas='#1A1A1A', nav='#141414', surface='#222222', elevated='#2C2C2C', hover='#303030', selected='#383838',
        border='#3A3A3A', border_strong='#6E6E6E', fg='#ECECEC', fg2='#B4B4B4', muted='#A3A3A3',
        accent='#7EA6F7', accent_hover='#98B8FA',
        success='#4FC79C', warning='#D8AE66', error='#F08A93', info='#86AFF8'),
    'oled': dict(label='OLED Black', scheme='dark',
        canvas='#000000', nav='#000000', surface='#0B0B0C', elevated='#151517', hover='#1A1A1D', selected='#222428',
        border='#26272B', border_strong='#5C5E66', fg='#F5F5F6', fg2='#A8AAB0', muted='#8C8E95',
        accent='#5C8DFF', accent_hover='#7BA2FF',
        success='#45C99A', warning='#D9AC60', error='#E8737D', info='#7AABFF'),
    'ivory': dict(label='Ivory Light', scheme='light',
        canvas='#FAF8F3', nav='#F3F0E8', surface='#FFFFFF', elevated='#FFFFFF', hover='#F1EDE4', selected='#EEE9DE',
        border='#E2DCCF', border_strong='#8E887B', fg='#1C1A16', fg2='#46433C', muted='#635F56',
        accent='#2D5BC8', accent_hover='#244CB0',
        success='#126A4E', warning='#855700', error='#B42318', info='#1F5FBF'),
    'hc-light': dict(label='High Contrast Light', scheme='light',
        canvas='#FFFFFF', nav='#F2F3F5', surface='#FFFFFF', elevated='#F6F7F9', hover='#E9EBEF', selected='#E4EAF7',
        border='#6B7280', border_strong='#111827', fg='#000000', fg2='#1F2937', muted='#374151',
        accent='#0A4BD1', accent_hover='#083BA6',
        success='#0B6B4C', warning='#7A4E00', error='#A1170D', info='#0A4BD1'),
    # 11.3 'Spreader' (Autospreader workstation). Dark values are the exact sRGB colours of Eray's
    # "Autospreader Trading Workstation" spec: workspace #101215, panel #16191D, panel header #1C2025,
    # toolbar #1B1E23, hover #242A31, selected row #182C37, control border #353C46, text #E8EDF2/#BEC7D2/#99A4B2,
    # focus cyan #73CDEB, success #76D7A0, warning #F1C56A, error #FF939B, bid blue #73B8F0.
    # border_strong (used for control outlines) is #697380 from the same palette: #4A5563 would not reach the
    # 3:1 non-text contrast the spec also requires. The light variant is derived (the spec has no light palette):
    # same hues, darker so text and controls pass WCAG AA on white.
    'spreader': dict(label='Autospreader', scheme='dark',
        canvas='#101215', nav='#1B1E23', surface='#16191D', elevated='#1C2025', hover='#242A31', selected='#182C37',
        border='#353C46', border_strong='#697380', fg='#E8EDF2', fg2='#BEC7D2', muted='#99A4B2',
        accent='#73CDEB', accent_hover='#73CDEB', accent_text='#73CDEB',
        success='#76D7A0', warning='#F1C56A', error='#FF939B', info='#73B8F0'),
    'spreader-light': dict(label='Autospreader Light', scheme='light',
        canvas='#EEF1F4', nav='#F7F8FA', surface='#FFFFFF', elevated='#F7F8FA', hover='#E8EDF2', selected='#DCEFF7',
        border='#CED5DD', border_strong='#7A8694', fg='#101215', fg2='#3D4652', muted='#556171',
        accent='#1A6F8F', accent_hover='#155C77', accent_text='#155C77',
        success='#1C6E40', warning='#7A5000', error='#B3261E', info='#1F5C93'),
    'hc-dark': dict(label='High Contrast Dark', scheme='dark',
        canvas='#000000', nav='#0A0A0A', surface='#0A0A0A', elevated='#171717', hover='#1F1F1F', selected='#1E2A44',
        border='#8A8A8A', border_strong='#FFFFFF', fg='#FFFFFF', fg2='#EDEDED', muted='#D2D2D2',
        accent='#8DB8FF', accent_hover='#B0CEFF',
        success='#6FE3B8', warning='#F2C979', error='#FF9AA2', info='#9CC3FF'),
}
# accent presets: (dark-theme value, light-theme value). 'theme' = keep the theme's own accent.
# (fill on dark, text on dark, fill on light, text on light)
ACCENTS = {
    'blue': ('#5686F5', '#7DA2F9', '#2D5BC8', '#2D5BC8'), 'teal': ('#2FA898', '#5CCBBC', '#0D6C62', '#0D6C62'),
    'violet': ('#8573F2', '#A99CF8', '#5A45CF', '#5A45CF'), 'amber': ('#D49A45', '#E2B46F', '#8A5600', '#8A5600'),
    'rose': ('#E26A7D', '#EE98A6', '#B1344A', '#B1344A'), 'slate': ('#8E99A9', '#B3BCC9', '#465567', '#465567'),
}

def _finish():
    for n, t in THEMES.items():
        t.setdefault('accent_text', t['accent'] if t['scheme'] == 'light' else t['accent_hover'])

def lum(h):
    h = h.lstrip('#'); r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + .055) / 1.055) ** 2.4
    return .2126 * f(r) + .7152 * f(g) + .0722 * f(b)
def cr(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True); return (la + .05) / (lb + .05)
def ink_for(bg):
    return '#0A0B0D' if cr('#0A0B0D', bg) >= cr('#FFFFFF', bg) else '#FFFFFF'

def checks(name, t):
    out = []
    for bgk in ('canvas', 'nav', 'surface', 'elevated', 'hover', 'selected'):
        for fgk, need in (('fg', 7 if name.startswith('hc') else 4.5), ('fg2', 4.5), ('muted', 4.5)):
            out.append((f'{fgk} on {bgk}', cr(t[fgk], t[bgk]), need))
    for k in ('accent_text', 'success', 'warning', 'error', 'info'):
        for bgk in ('canvas', 'surface', 'elevated', 'selected'):
            out.append((f'{k} on {bgk}', cr(t[k], t[bgk]), 4.5))
    out.append(('accent-ink on accent', cr(ink_for(t['accent']), t['accent']), 4.5))
    out.append(('border-strong vs surface (UI 3:1)', cr(t['border_strong'], t['surface']), 3))
    return out

def accent_checks(name, t):
    out = []
    for ak, (fd, td, fl, tl) in ACCENTS.items():
        fill, text = (fl, tl) if t['scheme'] == 'light' else (fd, td)
        for bgk in ('canvas', 'surface', 'elevated', 'selected'):
            out.append((f'accent:{ak} text on {bgk}', cr(text, t[bgk]), 4.5))
        out.append((f'accent:{ak} ink on fill', cr(ink_for(fill), fill), 4.5))
        out.append((f'accent:{ak} fill vs surface (UI 3:1)', cr(fill, t['surface']), 3))
    return out

def css():
    L = ['/* GENERATED by tools/tokens.py — edit the Python source, not this file. */']
    for name, t in THEMES.items():
        sel = f"html:root[data-ds][data-sg-theme='{name}']"
        L.append(f"{sel} {{ color-scheme: {t['scheme']};")
        m = {'background-canvas': 'canvas', 'background-navigation': 'nav', 'background-surface': 'surface',
             'background-elevated': 'elevated', 'background-hover': 'hover', 'background-selected': 'selected',
             'foreground-primary': 'fg', 'foreground-secondary': 'fg2', 'foreground-muted': 'muted',
             'border-default': 'border', 'border-strong': 'border_strong', 'accent-primary': 'accent', 'accent-hover': 'accent_hover', 'accent-text': 'accent_text',
             'status-success': 'success', 'status-warning': 'warning', 'status-error': 'error', 'status-information': 'info'}
        for var, k in m.items(): L.append(f'  --{var}: {t[k]};')
        L.append(f"  --accent-ink: {ink_for(t['accent'])};")
        L.append(f"  --sg-scheme-light: {1 if t['scheme'] == 'light' else 0};")
        L.append('}')
    for ak, (fd, td, fl, tl) in ACCENTS.items():
        L.append(f"html:root[data-ds][data-sg-accent='{ak}'] {{ --accent-primary: {fd}; --accent-hover: {td}; --accent-text: {td}; --accent-ink: {ink_for(fd)}; }}")
        L.append(f"html:root[data-ds][data-sg-accent='{ak}'][data-theme='light'] {{ --accent-primary: {fl}; --accent-hover: {fl}; --accent-text: {tl}; --accent-ink: {ink_for(fl)}; }}")
    return '\n'.join(L) + '\n'

if __name__ == '__main__':
    _finish()
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    bad = 0; report = {}
    for name, t in THEMES.items():
        rows = checks(name, t) + accent_checks(name, t)
        report[name] = [(k, round(v, 2), n) for k, v, n in rows]
        for k, v, n in rows:
            if v < n: bad += 1; print(f'FAIL {name}: {k} = {v:.2f} (needs {n})')
    open(os.path.join(root, 'src', 'ds11-tokens.css'), 'w').write(css())
    json.dump(report, open(os.path.join(root, 'tools', 'contrast-report.json'), 'w'), indent=1)
    worst = {n: min(r, key=lambda x: x[1] / x[2]) for n, r in report.items()}
    for n, w in worst.items(): print(f'{n:9s} tightest: {w[0]} {w[1]} (≥{w[2]})')
    print('contrast failures:', bad)
    sys.exit(1 if bad else 0)
