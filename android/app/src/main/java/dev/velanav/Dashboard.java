package dev.velanav;
import android.app.*;import android.content.*;import android.os.*;import android.provider.Settings;import android.text.InputType;import android.widget.*;
public final class Dashboard extends Activity{
 final Handler h=new Handler(Looper.getMainLooper());TextView state;EditText key;
 private final Runnable tick=new Runnable(){public void run(){state.setText(Pump.status);h.postDelayed(this,550);}};
 private TextView t(LinearLayout l,String s,int size){TextView v=new TextView(this);v.setText(s);v.setTextSize(size);l.addView(v);return v;}
 private void btn(LinearLayout l,String name,Runnable fn){Button b=new Button(this);b.setText(name);b.setOnClickListener(v->fn.run());l.addView(b);}
 @Override public void onCreate(Bundle b){super.onCreate(b);getWindow().setFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE,android.view.WindowManager.LayoutParams.FLAG_SECURE);
 ScrollView scroll=new ScrollView(this);LinearLayout l=new LinearLayout(this);l.setPadding(32,72,32,40);l.setOrientation(1);scroll.addView(l);setContentView(scroll);
 t(l,"Vela  /  Maps input",26);t(l,"Android notification access is broad. This app filters ongoing Google Maps navigation and sends only the turn and distance to your locally paired Vela display. No watch alerts, locations, addresses or account. No capture until you tap Start.",16);
 btn(l,"1. Android notification access",()->startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)));
 key=new EditText(this);key.setHint("16-character local bridge code");key.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);key.setSingleLine();key.setSaveEnabled(false);key.setImportantForAutofill(android.view.View.IMPORTANT_FOR_AUTOFILL_NO);l.addView(key);
 btn(l,"2. Start / pair",()->{NotificationManager nm=(NotificationManager)getSystemService(NOTIFICATION_SERVICE);if(Build.VERSION.SDK_INT>=27&&!nm.isNotificationListenerAccessGranted(new ComponentName(this,MapsListener.class))){Pump.status="Grant notification access first";return;}try{String k=key.getText().toString().trim();if(!k.matches("[0-9a-fA-F]{16}"))throw new IllegalArgumentException();Pump.arm(k);key.setText("");if(MapsListener.instance==null)android.service.notification.NotificationListenerService.requestRebind(new ComponentName(this,MapsListener.class));}catch(IllegalArgumentException e){Pump.status="Enter the 16-character bridge code";}});
 btn(l,"Stop sharing",Pump::disarm);state=t(l,"",18);
 t(l,"If Maps navigation is active but nothing is readable, check Maps notifications. On supported Android releases, turn off Maps Live Updates and retry. Unknown steps produce no arrow.",14);}
 @Override public void onResume(){super.onResume();tick.run();} @Override public void onPause(){h.removeCallbacks(tick);super.onPause();}
}