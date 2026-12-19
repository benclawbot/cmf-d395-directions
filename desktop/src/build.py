#!/usr/bin/env python3
"""Cross-assemble our host-only D395 turn renderer; never emits device firmware."""
from pathlib import Path
import json,tempfile,sys,base64
from toolchain import llvm_object,extract
P=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(P/'tests'))
from disasm import decode
from PIL import Image,ImageDraw
TOP="VELA / D395"
BG,WHITE,GOLD,DIM=0x0863,0xffdf,0xfdc6,0xacd7
labels=['NO MANEUVER','STRAIGHT','SLIGHT LEFT','TURN LEFT','SHARP LEFT','SLIGHT RIGHT','TURN RIGHT','SHARP RIGHT','KEEP LEFT','KEEP RIGHT','U-TURN','ROUNDABOUT','OFF ROUTE','ARRIVED','NO ACTIVE ROUTE','INVALID STATE','UNKNOWN TURN']
def make_sign(k):
    # Original directional glyphs, quantized to 12 px spans for the WP1 rectangle-only API.
    im=Image.new('1',(19,18)); d=ImageDraw.Draw(im)
    if k in (1,2,3,4,5,6,7,8,9):
        if k==1:
            d.polygon([(9,0),(16,7),(11,7),(11,16),(7,16),(7,7),(2,7)],fill=1)
        elif k in (2,5,8,9):
            d.line([(14,16),(14,10),(5,2)],fill=1,width=4); d.polygon([(2,0),(11,1),(2,9)],fill=1)
        elif k in (4,7):
            d.line([(15,16),(15,4),(11,3),(5,10)],fill=1,width=4); d.polygon([(1,13),(2,5),(9,12)],fill=1)
        else:
            d.line([(15,16),(15,7),(5,7)],fill=1,width=4); d.polygon([(0,7),(7,0),(7,14)],fill=1)
        if k in (5,6,7,9): im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    elif k==10:
        d.arc((3,1,16,15),180,360,fill=1,width=3); d.line((15,8,15,16),fill=1,width=3);d.line((4,8,4,12),fill=1,width=3);d.polygon([(0,11),(8,11),(4,16)],fill=1)
    elif k==11:
        d.ellipse((2,2,16,15),outline=1,width=3);d.line((15,12,17,16),fill=1,width=3);d.polygon([(9,0),(14,2),(10,5)],fill=1)
    elif k==13:
        d.line([(2,9),(7,14),(17,2)],fill=1,width=4)
    else:
        d.ellipse((2,1,16,15),outline=1,width=2); d.line((9,4,9,9),fill=1,width=2);d.rectangle((9,12,10,13),fill=1)
    rs=[(0,0,410,502,BG),(35,37,10,10,GOLD)]
    for y in range(18):
        x=0
        while x<19:
            if not im.getpixel((x,y)): x+=1;continue
            a=x
            while x<19 and im.getpixel((x,y)): x+=1
            rs.append((91+12*a,76+12*y,12*(x-a),12,GOLD))
    t=labels[k]
    return rs,[(58,35,WHITE,TOP),((410-len(t)*16)//2,305,WHITE,t)]
digits=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111']
def recipe(name,rects,texts):
    out=['.balign 2',name+':','.short '+str(len(rects))]
    for r in rects:out.append('.short '+','.join(map(str,r)))
    out.append('.short '+str(len(texts)))
    for x,y,c,s in texts:out+=['.short '+','.join(map(str,(x,y,c,len(s)))),'.ascii '+json.dumps(s),'.balign 2']
    return out
def main():
    rows=['.balign 2','.Lsigns:']+[f'.short .Ls{i}-.Lsigns' for i in range(len(labels))]
    for i in range(len(labels)):rows+=recipe('.Ls'+str(i),*make_sign(i))
    rows+=['.balign 2','.Ldigits:']+[f'.short .Ld{i}-.Ldigits' for i in range(10)]
    for i,s in enumerate(digits):
        rows+=recipe('.Ld'+str(i),[(j%3*12,356+j//3*12,12,12,WHITE) for j,c in enumerate(s) if c=='1'],[])
    rows+=recipe('.Lmeter',[],[(0,392,WHITE,'m')])+recipe('.Lreplay',[],[(77,453,DIM,'HOST TEST / D395')])+recipe('.Lnofix',[],[(45,453,DIM,'HOST TEST / NO GPS FIX')])
    # Keep packet addresses immediately after executable for 12-bit ADR.W reach; also keep relative data indexes near instructions via pointer anchors.
    # ARM ADR.W for distant sign/digit tables is handled with inline relative constants below.
    asm=(P/'src/entry.S').read_text()
    for label in ('Lsigns','Ldigits','Lmeter','Lreplay','Lnofix'):
        asm=asm.replace('adr.w r6,.'+label,'adr.w r6,.Lanchors\n  ldr.w r0,[r6,#'+str(('Lsigns','Ldigits','Lmeter','Lreplay','Lnofix').index(label)*4)+']\n  add r6,r6,r0' if label!='Ldigits' else 'mov r3,r0\n  adr.w r6,.Lanchors\n  ldr r0,[r6,#4]\n  add r6,r6,r0\n  mov r0,r3')
    asm+='\n.balign 4\n.Lanchors:\n'+''.join('.word .'+l+'-.Lanchors\n' for l in ('Lsigns','Ldigits','Lmeter','Lreplay','Lnofix'))+'.Lpackets:\n'
    with tempfile.TemporaryDirectory() as tmp:
        o=Path(tmp)/'vela.o';llvm_object(asm+'\n'.join(rows)+'\n',o);blob=extract(o.read_bytes())
    bundle={'image':base64.b64encode(blob).decode(),'ops':decode(blob),'abi':'host-d395-mailbox-v1'}
    (P/'web/program.json').write_text(json.dumps(bundle,separators=(',',':')))
    print(f'Built {len(blob)} bytes of application code and draw data; no firmware or installable package')
if __name__=='__main__':main()
