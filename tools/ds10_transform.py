"""One-shot 10.0 design-system pass over style.css (idempotent).
- gold/brass literals -> blue accent; teal/green literals -> new success
- tiny font sizes (<12.5px) -> 13px, except SVG <text> rules (viewBox units)
- tracked letter-spacing -> near zero; uppercase -> none
"""
import re, sys
p = sys.argv[1]
s = open(p).read()
s = re.sub(r'rgba\(201, *161, *90', 'rgba(74,158,255', s)
s = re.sub(r'rgba\(209, *168, *94', 'rgba(74,158,255', s)
s = re.sub(r'rgba\(255, *230, *180', 'rgba(160,200,255', s)
s = re.sub(r'rgba\(92, *194, *180', 'rgba(67,197,158', s)
s = re.sub(r'rgba\(111, *207, *143', 'rgba(67,197,158', s)
s = re.sub(r'rgba\(134, *195, *154', 'rgba(67,197,158', s)
s = re.sub(r'rgba\(226, *113, *113', 'rgba(242,118,118', s)
s = re.sub(r'rgba\(198, *87, *76', 'rgba(242,118,118', s)
for a, b in [('#c9a15a', '#4a9eff'), ('#d1a85e', '#4a9eff'), ('#ecd096', '#8cc2ff'), ('#f0cf8e', '#8cc2ff'), ('#e3d3b0', '#cfe3ff')]:
    s = re.sub(a, b, s, flags=re.I)
out = []
for line in s.split('\n'):
    if not re.search(r'\btext\s*[{,]', line) and 'svg' not in line.split('{')[0]:
        line = re.sub(r'font-size: *([0-9.]+)px', lambda m: f'font-size: {m.group(1)}px' if float(m.group(1)) >= 12.5 else 'font-size: 13px', line)
    line = re.sub(r'letter-spacing: *([0-9.]+)px', lambda m: f'letter-spacing: {m.group(1)}px' if float(m.group(1)) < .8 else 'letter-spacing: .1px', line)
    line = re.sub(r'letter-spacing: *([0-9.]+)em', lambda m: f'letter-spacing: {m.group(1)}em' if float(m.group(1)) < .05 else 'letter-spacing: .005em', line)
    line = line.replace('text-transform: uppercase', 'text-transform: none').replace('text-transform:uppercase', 'text-transform:none')
    out.append(line)
open(p, 'w').write('\n'.join(out))
