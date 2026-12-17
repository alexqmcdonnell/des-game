"""Rebuild the seven current embedded 3D models.

Run node packaging/edition.cjs ../box-variations then
python3 packaging/build-models.py --variants ../box-variations.
Without --variants the existing manifest and JPEGs are repacked.
"""
import argparse
import json
from math import hypot
from pathlib import Path
from struct import pack

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

OUT = Path(__file__).resolve().parents[1] / 'design/boxes'
# First edition supplies the production wrap, the print book and the gallery default.
EDITIONS = 'headliner premiere shortstack finishline spotlight overtime grandstand'.split()
# 150 dpi template coordinates. Fold-to-fold sizes differ by a few pixels
# for fold allowances. Map both spines and both caps to the cap depth.
DIMS = (387, 536, 155)
MM = [round(px*25.4/150, 3) for px in DIMS]
# Print rectangle, outward normal, image right, image down. Y up, Z forward.
FACES = {
    'front': ((691,270,1078,806), (0,0,1), (1,0,0), (0,-1,0)),
    'back': ((147,273,534,808), (0,0,-1), (-1,0,0), (0,-1,0)),
    'left': ((534,273,691,806), (-1,0,0), (0,0,1), (0,-1,0)),
    'right': ((1078,273,1232,806), (1,0,0), (0,0,-1), (0,-1,0)),
    'top': ((694,115,1076,270), (0,1,0), (1,0,0), (0,0,1)),
    'bottom': ((151,808,530,963), (0,-1,0), (1,0,0), (0,0,-1)),
}


def save_panel(image, folder, face):
    _, _, right, down = FACES[face]
    size = tuple(2*DIMS[next(i for i,x in enumerate(axis) if x)] for axis in (right,down))
    # Bottom folds away from the back. Match the view looking straight up
    # with the front edge above the bottom face in the viewer.
    if face == 'bottom':
        image = image.transpose(Image.Transpose.ROTATE_180)
    image = image.convert('RGB').resize(size, Image.Resampling.LANCZOS)
    image.save(folder / (face+'.jpg'), quality=89, optimize=True, subsampling=0)
    if face == 'front':
        image.thumbnail((190,264),Image.Resampling.LANCZOS)
        image.save(folder / 'thumb.jpg', quality=83, optimize=True)


def surface(normal, right, down):
    # All six patches share the exact same outer corners. Roll the last
    # 0.4 mm over the edges for a slim highlight under a moving light.
    half = [x/2000 for x in MM]
    radius = .0004
    def grid(axis):
        inset = radius/(2*half[next(i for i,x in enumerate(axis) if x)])
        return (0, inset, 1-inset, 1)
    vertices, normals, uv, triangles = [], [], [], []
    for v in grid(down):
        for u in grid(right):
            pt = [half[i]*(normal[i]+right[i]*(2*u-1)+down[i]*(2*v-1)) for i in range(3)]
            core = [max(-h+radius,min(h-radius,x)) for h,x in zip(half,pt)]
            delta = [x-y for x,y in zip(pt,core)]
            length = hypot(*delta)
            direction = [x/length for x in delta]
            normals.append(direction)
            vertices.append([x+radius*d for x,d in zip(core,direction)])
            uv.append([u,v])
    for y in range(3):
        for x in range(3):
            k = 4*y+x
            triangles.extend((k,k+4,k+1,k+1,k+4,k+5))
    return vertices, normals, uv, triangles


def glb(folder, name):
    binary = bytearray()
    views, accessors, primitives, images, textures, materials = [], [], [], [], [], []
    def view(data, **fields):
        views.append(dict(buffer=0, byteOffset=len(binary), byteLength=len(data), **fields))
        binary.extend(data)
        binary.extend(bytes(-len(binary) % 4))
        return len(views)-1

    def attribute(data, position=False):
        fields = {}
        if position:
            fields.update(min=list(map(min,zip(*data))), max=list(map(max,zip(*data))))
        size = len(data[0])
        raw = b''.join(pack('<'+'f'*size, *p) for p in data)
        accessors.append(dict(bufferView=view(raw,target=34962), componentType=5126,
                              count=len(data), type='VEC'+str(size), **fields))
        return len(accessors)-1

    for i,(face,(_,normal,right,down)) in enumerate(FACES.items()):
        points, normals, uv, indices = surface(normal,right,down)
        attrs = dict(POSITION=attribute(points,True), NORMAL=attribute(normals),
                     TEXCOORD_0=attribute(uv))
        if i == 0:
            raw = pack('<'+'H'*len(indices), *indices)
            accessors.append(dict(bufferView=view(raw,target=34963), componentType=5123,
                                  count=len(indices), type='SCALAR'))
            index = len(accessors)-1
        primitives.append(dict(attributes=attrs,indices=index,material=i))
        images.append(dict(name=face,bufferView=view((folder/(face+'.jpg')).read_bytes()),
                           mimeType='image/jpeg'))
        textures.append(dict(source=i,sampler=0))
        materials.append(dict(name=face,pbrMetallicRoughness=dict(
            baseColorTexture=dict(index=i), metallicFactor=0, roughnessFactor=.67)))
    doc = dict(asset=dict(version='2.0',generator='Des of All Trades • PrintVie 72'),
               scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0,name=name)],
               meshes=[dict(primitives=primitives)],materials=materials,textures=textures,
               samplers=[dict(wrapS=33071,wrapT=33071)], images=images,
               buffers=[dict(byteLength=len(binary))], bufferViews=views,accessors=accessors)
    header = json.dumps(doc,separators=(',',':')).encode()
    header += b' '*(-len(header)%4)
    file = folder/(folder.name+'.glb')
    with file.open('wb') as stream:
        stream.write(pack('<4sIII4s', b'glTF',2,28+len(header)+len(binary),len(header),b'JSON'))
        stream.write(header)
        stream.write(pack('<I4s',len(binary),b'BIN\0'))
        stream.write(binary)
    return file


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--variants',type=Path)
    args = parser.parse_args()
    index = OUT/'manifest.json'
    existing = {item['id']:item for item in json.loads(index.read_text())} if index.exists() else {}
    manifest = []
    for slug in EDITIONS:
        folder = OUT / slug
        folder.mkdir(parents=True,exist_ok=True)
        if args.variants:
            for face in FACES:
                with Image.open(args.variants/slug/(face+'.png')) as source:
                    save_panel(source,folder,face)
        paths = {face:f'{slug}/{face}.jpg' for face in [*FACES,'thumb']}
        file = glb(folder,slug.title())
        cast = (json.loads((args.variants/slug/'cast.json').read_text())
                if args.variants else existing[slug]['cast'])
        if len(cast) != 6 or len(set(cast) & {0,1,4,6,7,8,13}) != 6:
            raise ValueError('Invalid ensemble for '+slug)
        manifest.append(dict(id=slug,name=slug.title(),width=MM[0],height=MM[1],depth=MM[2],cast=cast,
                             glb=file.relative_to(OUT).as_posix(),**paths))
        print(slug,file.stat().st_size,'bytes')
    index.write_text(json.dumps(manifest,indent=2)+'\n')
