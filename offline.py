"""Bundle the new game as one offline HTML file. Uses only Python 3 standard library."""
from pathlib import Path
import base64, json, re, sys
root=Path(__file__).resolve().parent
dist=root/'dist'
assets=dist/'assets'
def b64(data):
    return base64.b64encode(data).decode('ascii')
def data(path):
    mime={'.woff':'font/woff','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'}[path.suffix]
    return 'data:'+mime+';base64,'+b64(path.read_bytes())
def read(path):
    return path.read_text(encoding='utf-8')
patt=re.compile(r"""(["'])\./([\w/-]+\.mjs)(?:\?[^"']*)?\1""")
modules={}
def collect(name):
    if name in modules: return
    modules[name]=None
    def resolve(m):
        dep=m.group(2)
        collect(dep)
        return '"@dep:'+dep+'"'
    code=patt.sub(resolve,read(assets/name))
    modules[name]=b64(code.encode('utf-8'))
collect('play.mjs')
pics=[data(dist/'views'/('loc%d.jpg'%i)) for i in range(1,15)]
courtpics=[data(dist/'views'/('yard%d.jpg'%i)) for i in range(12)]
css=read(assets/'after.css').replace('url(poster.webp)','var(--cover-img)')
css=re.sub(r'url\(([^)]+)\)',lambda m:'url("'+data(assets/m[1])+'")',css)
css=':root{--cover-img:url("'+data(assets/'poster.webp')+'")}\n'+css
html=read(dist/'index.html').replace('assets/mark.png',data(assets/'mark.png')).replace('<link rel="stylesheet" href="assets/after.css">','<style>'+css+'</style>')
licenses='\n\n'.join(read(path) for path in [assets/'vendor/three-LICENSE.txt',*sorted(assets.glob('*license.txt'))])
js=r"""
const modules=MODULES,urls={};
function loadModule(name){
  if(urls[name])return urls[name];
  let code=new TextDecoder().decode(Uint8Array.from(atob(modules[name]),ch=>ch.charCodeAt(0)));
  code=code.replace(/"@dep:([^"]+)"/g,(_,n)=>JSON.stringify(loadModule(n)));
  return urls[name]=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
}
import(loadModule('play.mjs')).catch(error=>{
  console.error(error);
  document.getElementById('root').textContent='Открой файл в актуальном браузере с разрешённым JavaScript.'
});
""".replace('MODULES',json.dumps(modules))
script='<!--\n'+licenses.replace('--','—')+'\n--><script>window.pics='+json.dumps(pics)+';window.courtpics='+json.dumps(courtpics)+';\n'+js+'</script>'
html=html.replace('<script type="module" src="assets/play.mjs"></script>',script)
dest=Path(sys.argv[1]) if len(sys.argv)>1 else root/'Покровка.html'
dest.parent.mkdir(exist_ok=True,parents=True)
dest.write_text(html,encoding='utf-8')
print(dest, dest.stat().st_size, 'bytes,',len(modules),'modules')
