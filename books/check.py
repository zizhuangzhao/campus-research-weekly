"""Normalize and verify each issue, then publish the latest pair at stable URLs."""
from pathlib import Path
from shutil import copyfile
from pypdf import PdfReader, PdfWriter
from pypdf.generic import NameObject, DecodedStreamObject
import unicodedata, re, json

root = Path('_site')
special = str.maketrans('⻚⻓⻢⻅⻬⻆⻔⺟','页长马见齐角门母')

def canonical(c):
    return unicodedata.normalize('NFKC', c).translate(special) if 0x2e80 <= ord(c) <= 0x2fdf else c

def rewrite(line):
    fields = line[0].split()
    start, end = ([int(x[1:-1],16) for x in fields[:-1]]*2)[:2]
    code = int(fields[-1][1:-1],16)
    if code > 0x2fdf or code + end-start < 0x2e80:
        return line[0]
    orig = [chr(c) for c in range(code,code+end-start+1)]
    new = [canonical(c) for c in orig]
    if orig == new or any(len(c)!=1 for c in new):
        return line[0]
    codes = ['<%04X>' % ord(c) for c in new]
    return ' '.join(fields[:-1])+' '+(codes[0] if len(fields)==2 else '['+' '.join(codes)+']')

def normalize(path):
    doc = PdfWriter(clone_from=PdfReader(path))
    seen = set()
    changed = False
    for page in doc.pages:
        for font in page['/Resources']['/Font'].values():
            if font.idnum in seen:
                continue
            seen.add(font.idnum)
            ft = font.get_object()
            if '/ToUnicode' not in ft:
                continue
            old = ft['/ToUnicode'].get_data().decode('latin1')
            text = re.sub(r'^(?:<[0-9a-fA-F]+> ){1,2}<[0-9a-fA-F]{4}>$',rewrite,old,flags=re.M)
            if old != text:
                stream=DecodedStreamObject()
                stream.set_data(text.encode('latin1'))
                ft[NameObject('/ToUnicode')]=doc._add_object(stream)
                changed = True
    if changed:
        doc.write(path)

archive = json.loads((root/'archive.json').read_text())
tracks = ('cs', 'em')
for end, data in archive.items():
    for t in tracks:
        path = root/'pdf'/end/(t+'.pdf')
        normalize(path)
        doc = PdfReader(path)
        n = len(data[t]['items'])
        assert len(doc.pages)==4+2*n, path
        urls=set()
        for page in doc.pages:
            assert abs(page.mediabox.width-360)<1 and abs(page.mediabox.height-636)<1, path
            assert len(page.extract_text().strip())>40,path
            for ref in page.get('/Annots',[]):
                obj=ref.get_object()
                if obj.get('/Dest'):
                    assert obj['/Dest'] in doc.named_destinations, (path,obj['/Dest'])
                act=obj.get('/A')
                if act and act.get_object().get('/URI'):
                    urls.add(str(act.get_object()['/URI']))
        assert data['url'] in urls, path
        assert end in doc.metadata.title,path
        for x in data[t]['items']:
            assert x['source'] in urls and all(link in urls for _,link in x['links']), (path,x['id'])
        print('Verified',path,len(doc.pages),'pages',len(urls),'links')

# The build validates ISO dates. Pick the same newest issue as the web pages,
# even when the most recent commit is a correction to an older week.
latest = max(archive)
target = root / 'pdf' / 'latest'
target.mkdir(exist_ok=True)
for track in tracks:
    source = root / 'pdf' / latest / (track + '.pdf')
    shared = target / source.name
    copyfile(source, shared)
    assert shared.read_bytes() == source.read_bytes(), shared
    print('Latest', shared, 'matches', source)
