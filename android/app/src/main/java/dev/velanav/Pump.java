package dev.velanav;
import android.os.Handler;import android.os.Looper;import java.io.IOException;import java.util.concurrent.*;
/** Permission and pairing never auto-start capture. Latest observation wins, no replay / no synthetic heartbeat. */
final class Pump{
 static final ExecutorService work=Executors.newSingleThreadExecutor();
 static final Handler main=new Handler(Looper.getMainLooper());static volatile String status="Capture off";static volatile boolean enabled;static volatile int generation;
 static BridgeClient link;static volatile int event;static String active;
 static void arm(String key){disarm();link=new BridgeClient(key,8787);enabled=true;status="Waiting for Google Maps";if(MapsListener.instance!=null)MapsListener.instance.scan();}
 static void disarm(){enabled=false;generation++;event++;active=null;BridgeClient old=link;link=null;status="Capture off";if(old!=null)work.execute(()->{try{old.stop();}catch(IOException ignored){}});}
 static void update(String id,Cue cue){if(!enabled)return;active=id;final BridgeClient dest=link;final int g=generation,e=++event;status=cue==null?"Maps step unreadable; no arrow":"Sending turn "+cue.turn+" · "+cue.metres+" m";
  work.execute(()->{if(g!=generation||e!=event)return;String msg=null;try{if(cue==null)dest.stop();else{dest.cue(cue);msg="Sent turn "+cue.turn+" · "+cue.metres+" m";}}catch(IOException failure){msg="Local bridge unavailable; check code and USB tunnel";}String out=msg;if(out!=null)main.post(()->{if(g==generation&&e==event)status=out;});});}
 static void remove(String id){if(enabled&&id!=null&&id.equals(active)){update(null,null);status="Navigation ended";}}
}