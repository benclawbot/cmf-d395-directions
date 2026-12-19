"""Disassemble our own ARM app for reproducible off-device tests using LLVM."""
import pathlib, ctypes as C, ctypes.util, re,json
def decode(blob):
    lib=C.CDLL(ctypes.util.find_library('LLVM-17') or ctypes.util.find_library('LLVM-19'))
    for suffix in ('TargetInfo','Target','TargetMC','Disassembler'):getattr(lib,'LLVMInitializeARM'+suffix)()
    f=lib.LLVMCreateDisasmCPUFeatures; f.argtypes=[C.c_char_p]*3+[C.c_void_p,C.c_int,C.c_void_p,C.c_void_p];f.restype=C.c_void_p
    c=f(b'thumbv7em-none-eabi',b'cortex-m4',b'+thumb2',None,0,None,None)
    op=lib.LLVMDisasmInstruction;op.argtypes=[C.c_void_p,C.c_void_p,C.c_uint64,C.c_uint64,C.c_char_p,C.c_size_t];op.restype=C.c_size_t
    buf=C.create_string_buffer(blob); rows=[];pos=0
    while pos<len(blob):
        out=C.create_string_buffer(150)
        n=op(c,C.byref(buf,pos),len(blob)-pos,pos,out,150)
        if not n:raise RuntimeError('unexpected instruction: '+str(pos))
        asm=out.value.decode().strip();rows.append((pos,n,asm));pos+=n
        if asm.startswith('pop') and 'pc' in asm:break
    return rows
if __name__=='__main__':
    print(*decode((pathlib.Path(__file__).resolve().parents[1]/'Directions.wp2app').read_bytes()[64:]),sep='\n')
