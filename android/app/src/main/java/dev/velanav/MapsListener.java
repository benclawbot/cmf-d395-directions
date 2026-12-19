package dev.velanav;
import android.app.Notification;import android.content.*;import android.os.Bundle;import android.service.notification.*;import android.view.*;import android.widget.*;import java.util.*;
/** Uses only public Android APIs. No notification is posted or forwarded. */
public final class MapsListener extends NotificationListenerService {
 static MapsListener instance;
 @Override public void onListenerConnected(){super.onListenerConnected();instance=this;if(Pump.enabled)scan();}
 void scan(){try{StatusBarNotification best=null;StatusBarNotification[] rows=getActiveNotifications();if(rows!=null)for(StatusBarNotification s:rows)if(nav(s)&&(best==null||s.getPostTime()>best.getPostTime()))best=s;if(best!=null)onNotificationPosted(best);}catch(SecurityException ignored){Pump.disarm();}}
 private boolean nav(StatusBarNotification s){if(s==null||!Parser.MAPS.equals(s.getPackageName())||!s.isOngoing())return false;Notification n=s.getNotification();return n!=null&&Parser.navigation(s.getPackageName(),true,n.category,s.getId(),n.getChannelId());}
 @Override public void onListenerDisconnected(){instance=null;Pump.disarm();super.onListenerDisconnected();}
 @Override public void onNotificationRemoved(StatusBarNotification s){if(Pump.enabled&&s!=null&&Parser.MAPS.equals(s.getPackageName()))Pump.remove(s.getKey());}
 @Override public void onNotificationPosted(StatusBarNotification s){if(!Pump.enabled||s==null||!Parser.MAPS.equals(s.getPackageName()))return;if(!nav(s)){Pump.remove(s.getKey());return;}
   Notification n=s.getNotification();ArrayList<String> text=new ArrayList<>();try{Bundle x=n.extras;if(x!=null){for(String k:new String[]{Notification.EXTRA_TITLE,Notification.EXTRA_TEXT,Notification.EXTRA_BIG_TEXT}){CharSequence v=x.getCharSequence(k);add(text,v);}
   CharSequence[] ls=x.getCharSequenceArray(Notification.EXTRA_TEXT_LINES);if(ls!=null)for(int i=0;i<Math.min(16,ls.length);i++)add(text,ls[i]);}
   Cue v=Parser.parse(text.toArray(new String[0]));if(v==null){Context ctx=createPackageContext(Parser.MAPS,0);for(RemoteViews rv:new RemoteViews[]{n.bigContentView,n.contentView}){if(rv==null||!Parser.MAPS.equals(rv.getPackage()))continue;try{View tree=rv.apply(ctx,new FrameLayout(ctx));walk(tree,text,new int[]{0},0);}catch(RuntimeException ignored){}}v=Parser.parse(text.toArray(new String[0]));}Pump.update(s.getKey(),v);
   }catch(Exception ignored){Pump.update(s.getKey(),null);}
 }
 private static void add(ArrayList<String> l,CharSequence v){if(v!=null&&v.length()>0&&v.length()<=1200&&l.size()<48)l.add(v.toString());}
 private static void walk(View v,ArrayList<String> out,int[] count,int depth){if(v==null||depth>12||count[0]++>=96||v.getVisibility()!=View.VISIBLE)return;if(v instanceof TextView)add(out,((TextView)v).getText());
  if(v instanceof ViewGroup){ViewGroup g=(ViewGroup)v;for(int i=0;i<g.getChildCount()&&count[0]<96;i++)walk(g.getChildAt(i),out,count,depth+1);}}
}