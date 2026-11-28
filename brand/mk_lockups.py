# Outlined wordmark + lockups (no font dependency). Inter is OFL-licensed.
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import re
def text_path(fontfile, text, size, x0, y0, tracking=0):
    f=TTFont(fontfile); gs=f.getGlyphSet(); cmap=f.getBestCmap(); upm=f['head'].unitsPerEm; sc=size/upm
    x=x0; paths=[]
    for ch in text:
        g=cmap.get(ord(ch));
        if g is None: continue
        pen=SVGPathPen(gs); tp=TransformPen(pen,(sc,0,0,-sc,x,y0)); gs[g].draw(tp); paths.append(pen.getCommands())
        x+=gs[g].width*sc+tracking
    return ' '.join(paths), x-x0
SB='/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'; RG='/usr/share/fonts/opentype/inter/Inter-Medium.otf'
sym=open('symbol.svg').read()
inner=re.search(r'<svg[^>]*>(.*)</svg>',sym,re.S).group(1)
def lockup(kind, fg, sub, tile, ring, eye, ink, name):
    body=inner.replace('var(--sg-tile, #14171D)',tile).replace('var(--sg-ring, #5686F5)',ring).replace('var(--sg-eye, #F4F5F7)',eye).replace('var(--sg-ink, #14171D)',ink)
    if kind=='h':
        wm,w=text_path(SB,'Sherlock Gym',30,80,36,-0.4); tg,w2=text_path(RG,'Observe. Reason. Verify.',13,81,57,0.3)
        W=int(max(w,w2)+92); svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} 64" role="img" aria-label="Sherlock Gym — Observe. Reason. Verify."><g>{body}</g><path d="{wm}" fill="{fg}"/><path d="{tg}" fill="{sub}"/></svg>'
    elif kind=='v':
        wm,w=text_path(SB,'Sherlock Gym',26,0,0,-0.3); tg,w2=text_path(RG,'Observe. Reason. Verify.',11.5,0,0,0.3)
        W=int(max(w,w2)+24); xw=(W-w)/2; xt=(W-w2)/2
        wm,_=text_path(SB,'Sherlock Gym',26,xw,112,-0.3); tg,_=text_path(RG,'Observe. Reason. Verify.',11.5,xt,134,0.3)
        svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} 144" role="img" aria-label="Sherlock Gym — Observe. Reason. Verify."><g transform="translate({(W-64)/2} 8)">{body}</g><path d="{wm}" fill="{fg}"/><path d="{tg}" fill="{sub}"/></svg>'
    else:
        wm,w=text_path(SB,'Sherlock Gym',30,2,30,-0.4); W=int(w+6)
        svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} 38" role="img" aria-label="Sherlock Gym"><path d="{wm}" fill="{fg}"/></svg>'
    open(name,'w').write(svg)
D=('#F4F5F7','#A6ADB9','#14171D','#5686F5','#F4F5F7','#14171D'); L=('#14171D','#4A5361','#FFFFFF','#2F5FD0','#14171D','#FFFFFF'); M=('#000000','#000000','#000000','#FFFFFF','#FFFFFF','#000000')
lockup('h',*D,'logo-horizontal-dark.svg'); lockup('h',*L,'logo-horizontal-light.svg'); lockup('h',*M,'logo-horizontal-mono.svg')
lockup('v',*D,'logo-vertical-dark.svg'); lockup('v',*L,'logo-vertical-light.svg')
lockup('w','#F4F5F7','', '','','','','wordmark-dark.svg'); lockup('w','#14171D','','','','','','wordmark-light.svg')
print('ok')
