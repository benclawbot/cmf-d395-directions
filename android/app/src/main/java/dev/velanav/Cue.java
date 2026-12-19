package dev.velanav;
public final class Cue {
 public final int turn, metres;
 public Cue(int turn,int metres){this.turn=turn;this.metres=metres;}
 // The 28-byte app-level lab payload, not a claim about the retail watch's Bluetooth.
 public byte[] frame(int sequence){byte[] b=new byte[28];b[0]='n';b[1]='1';b[2]='S';b[3]=(byte)sequence;b[4]=(byte)(turn==13?3:1);b[5]=(byte)turn;b[6]=(byte)metres;b[7]=(byte)(metres>>>8);return b;}
 public String toString(){return turn+":"+metres;}
}