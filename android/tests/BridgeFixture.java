package dev.velanav;
import java.io.*;
public final class BridgeFixture{
 public static void main(String[] args)throws Exception{BufferedReader line=new BufferedReader(new InputStreamReader(System.in));BridgeClient c=new BridgeClient(args[0],Integer.parseInt(args[1]));
 for(String s;(s=line.readLine())!=null;){if(s.equals("stop"))c.stop();else if(s.equals("left"))c.cue(Parser.parse("Dans 120 m, tournez à gauche"));else if(s.equals("right"))c.cue(Parser.parse("140 m · Turn right onto Rue du Houblon/Hopstraat"));else throw new IllegalArgumentException();System.out.println("OK");System.out.flush();}}}