package dev.velanav;
import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.*;
public final class Parser {
 public static final String MAPS="com.google.android.apps.maps";
 public static boolean navigation(String pkg,boolean ongoing,String category,int id,String channel){
   if(!MAPS.equals(pkg)||!ongoing) return false;
   return "navigation".equals(category)||("navigation".equals(channel)&&id==1);
 }
 private static final String VAL="([0-9]+(?:[.,][0-9]+)?)\\s*(km|mi|ft|yd|m)\\b";
 private static final Pattern UNITS=Pattern.compile(VAL);
 private static final Pattern WHEN=Pattern.compile("^(?:in|dans|apres)\\s+"+VAL+"\\s*[,;:]?\\s*");
 private static final Pattern THEN=Pattern.compile("\\b(then|ensuite|puis)\\b");
 private static String clean(String s){return Normalizer.normalize(s,Normalizer.Form.NFD).replaceAll("\\p{M}","").toLowerCase(Locale.ROOT).replace('\u202f',' ').replace('\u00a0',' ').replaceAll("\\s+"," ").trim();}
 private static int val(Matcher m){String n=m.group(1);if(n.matches("\\d+[.,]\\d{3}"))return -1; // ambiguous locale/thousands: reject rather than approximate
   try{double v=Double.parseDouble(n.replace(',','.'));String u=m.group(2);
   long metres=Math.round(v*("km".equals(u)?1000:"mi".equals(u)?1609.344:"yd".equals(u)?.9144:"ft".equals(u)?.3048:1));return metres<0||metres>65535?-1:(int)metres;}catch(NumberFormatException e){return -1;}
 }
 private static int dir(String s){s=s.replaceAll("[.!]+$","").trim();
   if(s.matches("^(you have arrived|you.ve arrived|vous etes arrivee?|vous etes arrivee? a destination|destination atteinte|you have arrived at your destination)$"))return 13;
   if(s.matches("^(make a u.turn|u.turn|faites demi.tour|faire demi.tour|demi.tour)\\b.*"))return 10;
   if(s.matches("^(enter (the |a )?roundabout|at the roundabout|au rond.point|prenez le rond.point)\\b.*"))return 11;
   if(s.matches("^(keep|stay|restez|tenez|serrez) (to the |a |sur la |sur votre )?(left|gauche)\\b.*"))return 8;
   if(s.matches("^(keep|stay|restez|tenez|serrez) (to the |a |sur la |sur votre )?(right|droite)\\b.*"))return 9;
   if(s.matches("^(continue straight|head straight|go straight|straight ahead|continuez tout droit|tout droit|allez tout droit)\\b.*"))return 1;
   Matcher d=Pattern.compile("^(?:turn |bear |tournez |tourner |prenez )?(?:(slightly|slight|sharply|sharp|legerement|franchement) )?(?:to the |a )?(left|right|gauche|droite)\\b.*").matcher(s);
   if(!d.matches())return -1;String remainder=s.substring(d.start(2)+d.group(2).length()).trim();
   if(!remainder.isEmpty()&&!remainder.matches("^(onto|sur|vers|on|at|to|pour|into|toward|towards|en direction de)\\b.*"))return -1;
   boolean left=d.group(2).matches("left|gauche");String a=d.group(1);
   return (left?3:6)+(a==null?0:a.matches("slight.*|legerement")?-1:1);}
 public static Cue parse(String... lines){int dist=-1,turn=-1;
   if(lines==null)return null;
   for(String raw:lines){if(raw==null||raw.length()>1200)continue;
    for(String ln:raw.split("[\\n\\r]")){String s=clean(ln);if(s.isEmpty()||s.matches(".*(?:\\b(?:min|hrs?|hours?|heures?|minutes?|eta)\\b|\\d:\\d\\d).*"))continue;
     s=THEN.split(s,2)[0].replaceAll("[,; ]+$","");
     for(String fragment:s.split("\\s*[·•]\\s*|\\s+[-–—]\\s+")){String t=fragment.trim();
      Matcher pure=UNITS.matcher(t),prefix=WHEN.matcher(t);
      if(pure.matches()||prefix.find()){boolean p=pure.matches();int v=val(p?pure:prefix);if(v<0||dist>=0&&dist!=v)return null;dist=v;
       if(p)continue;t=t.substring(prefix.end()).trim();}
      int k=dir(t);if(k>=0){if(turn>=0&&turn!=k)return null;turn=k;}
     }
    }
   }return turn==13?new Cue(13,0):turn<0||dist<0?null:new Cue(turn,dist);
 }
}