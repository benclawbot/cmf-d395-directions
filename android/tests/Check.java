package dev.velanav;
import java.io.*;
public final class Check {
 static int checks;
 static void ok(boolean x,String msg){checks++;if(!x)throw new AssertionError(msg);}
 static void test(String want,String... input){Cue c=Parser.parse(input);ok(want.equals(c==null?"skip":c.toString()),"Expected "+want+" got "+c);}
 public static void main(String[] args)throws Exception{
  ok(Parser.navigation(Parser.MAPS,true,"navigation",1,"anything"),"maps navigation");
  ok(Parser.navigation(Parser.MAPS,true,null,1,"navigation"),"known channel and id");
  ok(!Parser.navigation("com.example",true,"navigation",1,"navigation"),"unrelated package");
  ok(!Parser.navigation(Parser.MAPS,false,"navigation",1,"navigation"),"non-ongoing");
  ok(!Parser.navigation(Parser.MAPS,true,"promo",1,"deals"),"marketing");
  ok(!Parser.navigation(Parser.MAPS,true,null,7,"navigation"),"wrong channel fallback id");
  test("6:140","140 m · Turn right onto Sample Street","Arrive 11:55 PM","Exit navigation");
  test("3:50","Dans 50 m, tournez à gauche sur Rue Exemple");
  test("1:400","400 m","Continue straight onto College Road","14 min · 2.1 km · 10:45");
  test("6:1250","1,25 km","Tournez à droite sur Boulevard des Alpes");
  test("2:100","100 m · Slight left onto Main");
  test("7:15","In 50 ft, turn sharply right onto Main");test("9:161","0.1 mi","Keep right");
  test("8:10","10 m · Restez à gauche");test("10:55","60 yd · Make a U-turn");
  test("11:20","20 m · At the roundabout take the second exit");test("13:0","Vous êtes arrivé à destination");
  test("6:30","30 m · Turn right onto Duke, then turn left");test("skip","5 min · 4 km · 11:50","Turn left");
  test("skip","200 m","Left Bank");test("skip","400 m","Street Avenue");test("skip","1,000 ft","Turn right");
  test("skip","98 km","Turn right");test("skip","Turn right");test("skip","50 m","Turn right","Turn left");
  test("skip","50 m","40 m","Turn left");test("skip",null,"");test("skip","Exit navigation");
  test("skip","200 m","Your destination is on the left");test("skip","800 m","中山路");
  byte[] f=new Cue(6,321).frame(270);ok(f.length==28&&f[0]=='n'&&f[1]=='1'&&f[2]=='S'&&f[3]==14&&f[4]==1&&f[5]==6&&(f[6]&255)==65&&f[7]==1,"n1S fixture");
  for(int i=8;i<28;i++)ok(f[i]==0,"no location or street data");
  System.out.println(checks+" parser, filtering and framing assertions passed.");
 }
}