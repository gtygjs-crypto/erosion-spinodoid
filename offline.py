from pathlib import Path
import re,json,base64
d=Path('dist')
a=d/'assets'
h=(d/'index.html').read_text()
j=next(a.glob('index*.js')).read_text()
w=next(a.glob('worker*.js')).read_text()
icons={i.stem:'data:image/svg+xml;base64,'+base64.b64encode(i.read_bytes()).decode() for i in d.glob('*.svg')}
j=re.sub(r'new URL\(""\+new URL\("worker-.*?",import.meta.url\).href,import.meta.url\)','workerSrc',j)
j=re.sub(r'\./\$\{([^}]+)\}\.svg',r'${rockIcons[\1]}',j)
j='const rockIcons='+json.dumps(icons)+',workerSrc=URL.createObjectURL(new Blob(['+json.dumps(w)+'],{type:"text/javascript"}));'+j
j=j.replace('new Worker(workerSrc,{type:"module"})','new Worker(workerSrc)')
assert 'import.meta' not in j
h=re.sub('<link rel="stylesheet".*?>',lambda m:'<style>'+next(a.glob('*.css')).read_text()+'</style>',h)
h=re.sub('<script type="module".*?</script>',lambda m:'<script type="module">'+j.replace('</script','<\\/script')+'</script>',h)
Path('EROSION-V4.5.0-OFFLINE.html').write_text(h)
