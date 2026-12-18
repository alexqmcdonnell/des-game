"""Read-only QA of the shipped artwork. Run python3 qa/print-preflight.py.

Requires Node and packaging/requirements.txt with Chromium installed. All browser
requests are served from this checkout. No printer drivers or server required.
"""
import json
import math
import shutil
import struct
import subprocess
from collections import Counter
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit

import fitz
from PIL import Image, ImageChops, ImageOps, ImageStat
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PRINT = ROOT / 'design/lineup'
BOXES = ROOT / 'design/boxes'
# Visually checked rosters in cover order. First ID is the featured character.
CAST = dict(premiere=[8,1,0,4,13,7], shortstack=[13,8,6,0,1,4],
            headliner=[1,7,0,8,13,6], finishline=[6,7,8,1,0,4],
            spotlight=[7,4,0,1,13,6], overtime=[4,8,6,13,0,7],
            grandstand=[6,1,4,13,7,8])
# Sheet rectangles in points, including the asymmetric fold allowances.
FOLDS = dict(front=(706.08,338.88,891.84,596.16), back=(444.96,340.32,630.72,597.12),
             left=(630.72,340.32,706.08,596.16), right=(891.84,340.32,965.76,596.16),
             top=(707.52,264.48,890.88,338.88), bottom=(446.88,597.12,628.8,671.52))


# Measured separately on the supplied 32.5 mm die, in PDF points.
FOLDS90 = dict(front=(705.84,340.043,891.6,596.843), back=(428.16,341.243,613.44,598.043),
               left=(613.44,341.243,705.84,596.843), right=(891.6,341.243,982.56,596.843),
               top=(706.56,248.603,890.64,340.043), bottom=(428.88,598.043,612.864,689.483))


def check(ok, label):
    if not ok:
        raise ValueError(label)


def same(a, b, eps=.001):
    return len(a) == len(b) and all(abs(x-y) < eps for x, y in zip(a, b))


def page_size(page, width, height):
    check(not page.rotation and same(page.rect, (0,0,width,height)),
          f'{page.parent.name} page {page.number+1}: check size and rotation')


def deck(doc):
    js = "import {cards} from './lineup-cards.mjs'; console.log(JSON.stringify(cards))"
    cards = json.loads(subprocess.check_output(['node','--input-type=module','-e',js], cwd=ROOT))
    names = [c['name'] for c in cards for _ in range(c['count'])]
    check(len(names) == 90 and len(set(names)) == 20, 'Role counts')
    png, pdf = {}, {}
    for i, name in enumerate(n for card in names for n in (card, 'Card Back')):
        label = f'{doc.name} page {i+1}: {name}'
        if name not in png:
            with Image.open(PRINT/'faces'/(name+'.png')) as im:
                check(im.size == (750,1050) and same(im.info['dpi'], (300,300), .01), label)
                check(im.mode == 'RGB', label+' must be opaque')
                if name != 'Card Back':
                    # At 300 ppi the inset starts 28 px in on a straight edge.
                    # At a corner, its arc crosses the diagonal around 32 px.
                    for x, dx in ((0, 1), (im.width-1, -1)):
                        for y, dy in ((0, 1), (im.height-1, -1)):
                            for offset in (0, 29):
                                check(im.getpixel((x+dx*offset, y+dy*offset)) == (8, 25, 44),
                                      label+' square navy margin and curved inner frame')
                            check(any(min(im.getpixel((x+dx*k, y+dy*k))) > 150 for k in range(31, 35)),
                                  label+' missing rounded keyline')
                png[name] = sha256(im.tobytes()).digest()
        page = doc[i]
        page_size(page, 180, 252)
        (xref, mask, w, h, *_), = page.get_images()
        check((w,h) == (750,1050) and not mask, label)
        rect, transform = page.get_image_bbox(page.get_images(full=True)[0], transform=True)
        check(same(rect, page.rect) and same(transform,(180,0,0,252,0,0)), label+' placement')
        if (xref,mask) not in pdf:
            rgb = Image.frombytes('RGB',(w,h),fitz.Pixmap(doc,xref).samples)
            pdf[xref,mask] = sha256(rgb.tobytes()).digest()
        check(pdf[xref,mask] == png[name], label+' image differs from release PNG')
    check(len(set(png.values())) == 21, 'Duplicate faces')


def manual():
    with fitz.open(PRINT/'family-guide.pdf') as doc:
        check(len(doc) == 2, 'Expected two guide pages')
        for i, side in enumerate(('front','back')):
            page = doc[i]
            page_size(page, 612, 792)
            clip = fitz.Rect(45,156,567,636)  # 3 × 2 folded, centered for duplex
            pix = page.get_pixmap(matrix=fitz.Matrix(3,3),clip=clip)
            im = Image.open(PRINT/f'guide-{side}.png').convert('RGB')
            check(im.size == (pix.width,pix.height) and im.tobytes() == pix.samples,
                  f'Guide {side} crop does not match {page.parent.name}')


def wrap(box, page, current=False):
    slug = box['id']
    page_size(page, 1368, 936)
    check([(layer['name'],layer['on']) for layer in page.parent.get_ocgs().values()]
          == [('addYourDesign',True)], slug+' wrap must contain only the artwork layer')
    items = page.get_image_info(xrefs=True)
    check(len(items) == 6, slug+' wrap image count')
    if current:
        check(not page.get_text() and not list(page.annots()), 'Unwanted instructions')
    for side, rect in (FOLDS90 if current else FOLDS).items():
        label = slug+' '+side
        info, = [t for t in items if same(t['bbox'],rect)]
        check(same(info['transform'], (rect[2]-rect[0],0,0,rect[3]-rect[1],*rect[:2])),
              label+' wrap mirrored or rotated')
        pix = fitz.Pixmap(page.parent, info['xref'])
        im = Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
        if side == 'bottom' and slug == 'headliner':
            check(im.getcolors(1) == [(im.width*im.height, (26,18,64))], label+' must be solid navy')
        if side == 'front' and slug == 'headliner':
            # Sample the unobstructed artwork, excluding the vignette and logo.
            poster = Image.open(ROOT/'artwork/posters'/(slug+'.png')).convert('RGB')
            width, y = (620,158) if current else (674,67)
            x = (774-width)//2
            ref = ImageOps.fit(poster,(width,round(width*1.4)), centering=(.5,0))
            patch = im.crop((x,y,x+width,y+ref.height))
            region = (40,65,width-40,630)
            delta = ImageChops.difference(ref.crop(region).resize((96,96)),
                                          patch.crop(region).resize((96,96)))
            check(max(ImageStat.Stat(delta).mean) < 8, label+' wrong hero artwork')
        if current:
            check(min(im.width/(rect[2]-rect[0]), im.height/(rect[3]-rect[1]))*72 >= 299.99,
                  label+' below 300 ppi')
            if side != 'back':
                continue
        check(im.size == Image.open(BOXES/box[side]).size, label+' dimensions')
        # Only the front and lid are shared across the 72- and 90-card editions.
        # The counts and cast vary on the back and spines. The base can be blank.
        if not current and side not in ('front', 'top'):
            continue
        # Compare the decoded JPEG, tolerant of minor encoder version differences.
        buf = BytesIO()
        im.save(buf,'JPEG',quality=89,subsampling=0)
        actual = Image.open(BOXES/box[side])
        check(im.size == actual.size and
              max(ImageStat.Stat(ImageChops.difference(Image.open(buf),actual)).mean) < 1,
              label+' viewer differs from wrap')


def viewer(page, box):
    slug = box['id']
    page.locator(f'.sample[data-id="{slug}"]').click()
    page.wait_for_selector(f'#box .front img[src*="/{slug}/"]')
    # Browser CSS uses positive Y down. Convert its basis and origin to glTF axes.
    faces = page.locator('#box .face').evaluate_all("""els=>els.map(el=>{
      const m=new DOMMatrixReadOnly(getComputedStyle(el).transform)
      const img=el.querySelector('img')
      return [el.classList[1], new URL(img.src).pathname,
        [m.m11,-m.m12,m.m13], [m.m21,-m.m22,m.m23],
        [m.m31,-m.m32,m.m33], [m.m41,-m.m42,m.m43],
        parseFloat(el.style.width),parseFloat(el.style.height)]
    })""")
    check(len(faces) == 6, slug+' browser faces')
    return {face[0]:face[1:] for face in faces}


def dot(a,b):
    return sum(x*y for x,y in zip(a,b))


def model(box, faces):
    slug = box['id']
    data = (BOXES/box['glb']).read_bytes()
    magic, version, size, n, tag = struct.unpack_from('<4sIII4s', data)
    check((magic,version,size,tag) == (b'glTF',2,len(data),b'JSON'), slug+' header')
    gltf = json.loads(data[20:20+n])
    binary = data[28+n:]
    check(struct.unpack_from('<I4s',data,20+n) == (len(binary),b'BIN\0'),slug+' binary')
    node, = gltf['nodes']
    check(node['mesh'] == 0 and not {'matrix','translation','scale','rotation'} & node.keys(),
          slug+' unexpected model transform')

    def raw(index):
        view = gltf['bufferViews'][index]
        start = view.get('byteOffset',0)
        return binary[start:start+view['byteLength']]

    def read(index):
        acc = gltf['accessors'][index]
        fmt = {'VEC3':'<3f','VEC2':'<2f','SCALAR':'<H'}[acc['type']]
        values = list(struct.iter_unpack(fmt,raw(acc['bufferView'])))
        check(len(values)==acc['count'],slug+' malformed accessor')
        return values

    dims = [box[k]/1000 for k in ('width','height','depth')]
    check(same(dims,(.065532,.090763,.026247),1e-6),slug+' size in metres')
    def length(axis):
        return sum(abs(a)*d for a,d in zip(axis,dims))

    edges, finished = Counter(), []
    for prim in gltf['meshes'][0]['primitives']:
        mat = gltf['materials'][prim['material']]
        side = mat['name']
        label = slug+' '+side
        path, right, down, normal, center, w, h = faces[side]
        tex = mat['pbrMetallicRoughness']['baseColorTexture']['index']
        img = gltf['images'][gltf['textures'][tex]['source']]
        check(path=='/design/boxes/'+box[side] and raw(img['bufferView'])==(BOXES/box[side]).read_bytes(),
              label+' embedded texture differs from browser')
        check(dot(normal,center)>0 and abs(w/h-length(right)/length(down))<.01,
              label+' inverted panel or incorrect aspect ratio')
        pos, normals, uv = (read(prim['attributes'][k]) for k in ('POSITION','NORMAL','TEXCOORD_0'))
        for p, norm, (u,v) in zip(pos,normals,uv,strict=True):
            # Rounded edges allow up to 0.4 mm deviation from a square corner.
            expected = [(u-.5)*length(right),(v-.5)*length(down),length(normal)/2]
            check(same([dot(p,d) for d in (right,down,normal)],expected,.000401),
                  label+' position/UV mismatch')
            check(dot(norm,normal)>.55 and abs(dot(norm,norm)-1)<1e-5,label+' invalid normal')
        indices = [i for i, in read(prim['indices'])]
        area = 0
        for k in range(0,len(indices),3):
            a,b,c = indices[k:k+3]
            for i,j in ((a,b),(b,c),(c,a)):
                edges[tuple(sorted((pos[i],pos[j])))] += 1
            # Clockwise in image coordinates gives outward winding in glTF.
            for xy in (uv, [(dot(p,right),dot(p,down)) for p in pos]):
                (x,y),(s,t),(u,v) = (xy[i] for i in (a,b,c))
                cross = (s-x)*(v-y)-(t-y)*(u-x)
                check(cross<0,label+' reversed triangle')
                if xy is uv:
                    area -= cross/2
        check(math.isclose(area,1,abs_tol=1e-6),label+' UV coverage')
        finished.append(side)
    check(sorted(finished)==sorted(FOLDS) and set(edges.values())=={2},slug+' unsealed mesh')


def serve(route):
    url = urlsplit(route.request.url)
    file = (ROOT/url.path.lstrip('/')).resolve()
    if url.netloc != 'localhost' or not file.is_relative_to(ROOT) or not file.is_file():
        route.abort()
    else:
        route.fulfill(path=file)


def main():
    with fitz.open(PRINT/'deck-72.pdf') as production, fitz.open(PRINT/'print-all.pdf') as book:
        check(len(production)==144 and len(book)==164,'Deck or print book length')
        for i in range(144):
            page_size(production[i],180,252)
            page_size(book[i],180,252)
            check(production[i].get_image_info(hashes=True)[0]['digest'] ==
                  book[i].get_image_info(hashes=True)[0]['digest'], 'Archive mismatch on page '+str(i+1))
        print('Original 72-card deck matches the archived print book.')
        with fitz.open(PRINT/'deck-90.pdf') as current:
            check(len(current)==180,'90-card deck length')
            deck(current)
        print('Current deck matches all 90 faces + backs at 300 ppi.')
        manual()
        print('Both US Letter guide pages match their cropped proofs.')
        boxes = json.loads((BOXES/'manifest.json').read_text())
        check(sorted(x['id'] for x in boxes)==sorted(CAST),'Unexpected editions')
        check(boxes[0]['id']=='headliner','Headliner must lead the cover book')
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
            page = browser.new_page(reduced_motion='reduce')
            page.route('**/*',serve)
            page.goto('http://localhost/boxes.html')
            page.wait_for_selector('#box .front img')
            check(page.locator('#download').get_attribute('download')=='headliner.glb',
                  'Box viewer must open on Headliner')
            for box in boxes:
                slug = box['id']
                check(CAST[slug]==box['cast'],slug+' cover roster')
                model(box,viewer(page,box))
                path = 'printvie-72.pdf' if slug=='headliner' else 'wraps/'+slug+'.pdf'
                linked = 'printvie-90.pdf' if slug=='headliner' else path
                if slug=='headliner':
                    with fitz.open(PRINT/linked) as doc:
                        check(len(doc)==1, '90-card box length')
                        wrap(box, doc[0], current=True)
                    with fitz.open(PRINT/'printvie-90-proof.pdf') as proof:
                        page_size(proof[0],1368,936)
                        check('DO NOT PRINT' in proof[0].get_text(), 'Missing proof label')
                        images = proof[0].get_image_info()
                        check(any(i['width']==2850 and i['height']==1950 for i in images),
                              'Missing original template')
                        # The text extraction device omits translucent images.
                        painted = [b for op, b in proof[0].get_bboxlog() if op=='fill-image']
                        for panel, rect in FOLDS90.items():
                            check(any(same(b,rect) for b in painted), 'Proof placement '+panel)
                link = page.locator('#printWrap')
                check(link.is_visible() == (slug == 'headliner'), slug+' print link visibility')
                if slug == 'headliner':
                    check(urlsplit(link.get_attribute('href')).path == 'print/Des-Minuteman-Tuck-Box.pdf',
                          'Headliner must link to the Minuteman box')
                with fitz.open(PRINT/path) as doc:
                    check(len(doc)==1,slug+' wrap length')
                    wrap(box,doc[0])
                print(slug, 'OK: model, UVs, viewer, six fold panels, poster')
            browser.close()


if __name__ == '__main__':
    main()
