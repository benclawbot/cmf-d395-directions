"""Development-only virtual BLE integration test. Never scans, opens a radio, or writes firmware."""
import asyncio
import json
import subprocess
from pathlib import Path
from bumble import att, gatt
from bumble.controller import Controller
from bumble.core import UUID
from bumble.device import Device, Peer
from bumble.hci import Address
from bumble.link import LocalLink

SERVICE = UUID("692db7c3-35d2-4753-9fef-b69753d7a100")
CUE = UUID("692db7c3-35d2-4753-9fef-b69753d7a101")
ROOT = Path(__file__).parent

def packet(n, turn, metres):
    data = bytearray(28)
    data[:6] = b'n1S'+bytes((n & 255, 3 if turn == 13 else 1, turn))
    data[6:8] = metres.to_bytes(2, 'little')
    return bytes(data)

class TurnSink:
    """Host implementation of the proposed receiver. No binding to stock D395 BLE."""
    def __init__(self):
        self.screen = subprocess.Popen(['node',str(ROOT/'renderer-pipe.mjs')],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
        self.drawn = []
        self.active = None
        self.accepted = []
        self.last = None

    def screen_call(self, command):
        self.screen.stdin.write(command+'\n');self.screen.stdin.flush()
        return json.loads(self.screen.stdout.readline())

    def reset(self, *args):
        if self.screen_call('clear')['status'] != 'cleared': raise RuntimeError('Clear failed')
        self.active = self.last = None

    def write(self, connection, payload):
        if len(payload) != 28:
            raise att.ATT_Error(att.ErrorCode.INVALID_ATTRIBUTE_LENGTH)
        if payload[:3] != b'n1S' or payload[5] > 13:
            raise att.ATT_Error(att.ErrorCode.VALUE_NOT_ALLOWED)
        seq = payload[3]
        if self.last is not None:
            delta = (seq - self.last) & 255
            if delta == 0 and bytes(payload) == self.active:
                return    # a retry of the same accepted write is harmless
            if not (0 < delta < 128):
                raise att.ATT_Error(att.ErrorCode.VALUE_NOT_ALLOWED)
        self.drawn.append(self.screen_call(payload.hex()))
        self.active = bytes(payload)
        self.last = seq
        self.accepted.append(self.active.hex())

    def service(self):
        c = gatt.Characteristic(CUE, gatt.Characteristic.Properties.WRITE,
            att.Attribute.Permissions.WRITEABLE, gatt.CharacteristicValue(write=self.write))
        return gatt.Service(SERVICE,[c])

def new_device(name, address, link):
    controller = Controller(name+'-controller',link=link,public_address=address)
    return Device.with_hci(name,Address(address),controller,controller)

async def discover(connection):
    peer = Peer(connection)
    services = await peer.discover_services([SERVICE])
    if len(services) != 1:
        raise RuntimeError("Experimental Directions GATT service is not present")
    chars = await peer.discover_characteristics([CUE],services[0])
    if len(chars)!=1 or not (chars[0].properties & gatt.Characteristic.Properties.WRITE):
        raise RuntimeError("No writable cue characteristic")
    return peer, chars[0]

def fits(mtu,payload):
    if len(payload) > mtu-3:
        raise ValueError("n1S requires negotiated ATT MTU >=31")

async def main():
    wire=LocalLink()
    phone=new_device("Virtual phone","F1:00:00:00:00:11",wire)
    board=new_device("Virtual test board","F1:00:00:00:00:22",wire)
    sink=TurnSink()
    board.add_service(sink.service())
    board.on('connection',lambda con: con.on('disconnection',sink.reset))
    await asyncio.gather(board.power_on(),phone.power_on())
    async def connect():
        await board.start_advertising()
        c=await phone.connect(board.random_address,timeout=5)
        p,x=await discover(c)
        return c,p,x
    c,p,x=await connect()
    first=packet(254,3,350)
    try: fits(c.att_mtu,first)
    except ValueError: pass
    else: raise AssertionError("Minimum ATT budget should be enforced")
    mtu=await p.request_mtu(64);fits(mtu,first)
    accepted=[]
    async def push(ch,data,log=True):
        await ch.write_value(data,with_response=True)
        if log: accepted.append(data.hex())
        assert sink.active==data
    async def reject(ch,data,status):
        prev=sink.active
        try: await ch.write_value(data,with_response=True)
        except att.ATT_Error as e: assert e.error_code==status
        else: raise AssertionError("Bad update was accepted")
        assert sink.active==prev
    await push(x,first);await push(x,first,False)
    await reject(x,packet(253,3,340),att.ErrorCode.VALUE_NOT_ALLOWED)
    await reject(x,packet(254,3,341),att.ErrorCode.VALUE_NOT_ALLOWED)
    await reject(x,b'bad',att.ErrorCode.INVALID_ATTRIBUTE_LENGTH)
    await reject(x,packet(255,61,1),att.ErrorCode.VALUE_NOT_ALLOWED)
    await push(x,packet(255,1,210))
    await push(x,packet(0,6,78));await push(x,packet(1,13,0))
    await c.disconnect(); await asyncio.sleep(0)
    assert sink.active is None
    c,p,x=await connect()
    new_mtu=await p.request_mtu(64);fits(new_mtu,first)
    await push(x,packet(8,3,52))  # independent sender restarted
    await c.disconnect();await asyncio.sleep(0)
    assert sink.active is None and sink.accepted==accepted
    await asyncio.gather(board.power_off(),phone.power_off())
    sink.screen.stdin.close();sink.screen.wait(timeout=3)
    expected=[('TURN LEFT',350),('STRAIGHT',210),('TURN RIGHT',78),('ARRIVED',None),('TURN LEFT',52)]
    assert len(sink.drawn)==len(expected)
    for screen,(label,distance) in zip(sink.drawn,expected,strict=True):
        assert label in screen['labels'] and distance==screen['metres'], (screen,label,distance)
    return {'medium':'two Bumble virtual HCI controllers over in-memory LocalLink, not RF',
        'rendered':sink.drawn,'mtu':mtu,'reconnected_mtu':new_mtu,'accepted':accepted,
        'checks':['service and characteristic discovery','minimum ATT MTU check',
        'write with response','identical retry idempotent','older update rejected',
        'sequence collision rejected','invalid size rejected','unknown maneuver rejected',
        '8-bit sequence wraps','disconnect clears current cue','reconnect starts fresh']}

if __name__=='__main__':
    print(json.dumps(asyncio.run(asyncio.wait_for(main(),20)),indent=2))
