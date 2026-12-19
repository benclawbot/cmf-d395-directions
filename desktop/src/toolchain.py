#!/usr/bin/env python3
"""Build Directions, an ordinary experimental D395 canvas app. Offline: Python 3 + LLVM 17/19."""
import ctypes as C, ctypes.util, pathlib, json, struct, tempfile, zlib
here=pathlib.Path(__file__).resolve().parent
def llvm_object(assembly,out):
    path=next((p for n in ('LLVM-17','LLVM-19','LLVM') if (p:=ctypes.util.find_library(n))),None)
    if not path: raise SystemExit('Install the LLVM 17 or 19 shared library; no compiler download is performed.')
    lib=C.CDLL(path);P=C.c_void_p;S=C.c_char_p;I=C.c_int;Z=C.c_size_t
    def fn(n,res,*args): f=getattr(lib,n);f.argtypes=args;f.restype=res;return f
    for n in ('TargetInfo','Target','TargetMC','AsmPrinter','AsmParser'): fn('LLVMInitializeARM'+n,None)()
    ctx=fn('LLVMContextCreate',P)(); triple=b'thumbv7em-none-eabi'
    def esc(s):return ''.join(f'\\{b:02X}' if b in (34,10,92) else chr(b) for b in s.encode())
    ir=('target triple = "'+triple.decode()+'"\nmodule asm "'+esc(assembly)+'"\n').encode()
    buf=fn('LLVMCreateMemoryBufferWithMemoryRangeCopy',P,S,Z,S)(ir,len(ir),b'nav');mod=P();msg=S();tar=P()
    def check(ret):
        if ret:raise ValueError(msg.value)
    check(fn('LLVMParseIRInContext',I,P,P,C.POINTER(P),C.POINTER(S))(ctx,buf,C.byref(mod),C.byref(msg)))
    check(fn('LLVMGetTargetFromTriple',I,S,C.POINTER(P),C.POINTER(S))(triple,C.byref(tar),C.byref(msg)))
    tm=fn('LLVMCreateTargetMachine',P,P,S,S,S,I,I,I)(tar,triple,b'cortex-m4',b'+thumb2',2,0,0)
    check(fn('LLVMTargetMachineEmitToFile',I,P,P,S,I,C.POINTER(S))(tm,mod,str(out).encode(),1,C.byref(msg)))
def extract(obj):
    assert obj[:6]==b'\x7fELF\x01\x01'
    assert struct.unpack_from('<H',obj,18)[0]==40  # ARM
    off=struct.unpack_from('<I',obj,32)[0]; size,num,names=struct.unpack_from('<3H',obj,46)
    sections=[struct.unpack_from('<10I',obj,off+j*size) for j in range(num)]
    def data(f):return obj[f[4]:f[4]+f[5]]
    names=data(sections[names])
    for sec in sections:
        if sec[1] in (4,9) and sec[5]:raise ValueError('unexpected external relocation')
    return next(data(s) for s in sections if names[s[0]:].split(b'\0')[0]==b'.text')
