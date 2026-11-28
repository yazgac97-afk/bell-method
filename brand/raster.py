import asyncio, re
from playwright.async_api import async_playwright
from PIL import Image
B='/home/claude/bell-method/brand/'
glyph=open(B+'symbol-glyph.svg').read()
inner=re.search(r'<svg[^>]*>(.*)</svg>',glyph,re.S).group(1)
mono_inner=inner.replace('#5686F5','#FFFFFF').replace('#F4F5F7','#FFFFFF').replace('#14171D','#000000')
def adaptive(content,scale):  # 108dp canvas, glyph centered at given scale of canvas
    off=(64-64*scale)/2
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g transform="translate({off} {off}) scale({scale})">{content}</g></svg>'
JOBS=[('symbol-dark.svg',s,f'favicon-{s}.png') for s in (16,32,48)]+[('symbol-dark.svg',s,f'icon-{s}.png') for s in (64,128,180,192,256,512,1024)]
EXTRA={'android-fg-432.png':(adaptive(inner,0.62),432),'android-mono-432.png':(adaptive(mono_inner,0.62),432),
       'pwa-maskable-512.png':('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#14171D"/>'+adaptive(inner,0.72)[len('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'):] ,512)}
async def r():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def shot(svg_markup,size,out):
        pg=await b.new_page(viewport={'width':size,'height':size})
        await pg.set_content(f'<html><body style="margin:0;background:transparent">{svg_markup.replace("<svg ",f"<svg width=\"{size}\" height=\"{size}\" ",1)}</body></html>')
        await pg.screenshot(path=B+'png/'+out,omit_background=True,clip={'x':0,'y':0,'width':size,'height':size}); await pg.close()
    for f,s,o in JOBS: await shot(open(B+f).read(),s,o)
    for o,(m,s) in EXTRA.items(): await shot(m,s,o)
    # splash 1242x2688 dark
    pg=await b.new_page(viewport={'width':1080,'height':1920})
    v=open(B+'logo-vertical-dark.svg').read().replace('<svg ','<svg height="420" ',1)
    await pg.set_content(f'<html><body style="margin:0;background:#0A0B0D;display:flex;align-items:center;justify-content:center;height:100vh">{v}</body></html>')
    await pg.screenshot(path=B+'png/splash-1080x1920.png'); await b.close()
  Image.new('RGBA',(432,432),(20,23,29,255)).save(B+'png/android-bg-432.png')
  ims=[Image.open(B+f'png/icon-256.png')]
  ims[0].save(B+'png/app.ico',sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
asyncio.run(r())
