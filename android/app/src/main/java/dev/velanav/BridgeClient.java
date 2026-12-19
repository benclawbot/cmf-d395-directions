package dev.velanav;
import java.net.*;import java.io.*;import java.nio.charset.StandardCharsets;import java.util.regex.*;
/** A single sender; wire only to the explicit loopback Vela harness, never a watch. */
public final class BridgeClient {
 final String key;final int port;String session;int n;
 public BridgeClient(String key,int port){if(key==null||!key.matches("[0-9a-fA-F]{16}")||port<1||port>65535)throw new IllegalArgumentException("Invalid local pairing code or port");this.key=key.toLowerCase(java.util.Locale.ROOT);this.port=port;}
 private String post(String route,String json)throws IOException {
  byte[] data=json.getBytes(StandardCharsets.UTF_8);HttpURLConnection c=(HttpURLConnection)new URL("http://127.0.0.1:"+port+"/api/"+route).openConnection(Proxy.NO_PROXY);
  try{c.setConnectTimeout(1500);c.setReadTimeout(1500);c.setInstanceFollowRedirects(false);c.setRequestMethod("POST");c.setRequestProperty("Authorization","Bearer "+key);c.setRequestProperty("Content-Type","application/json");c.setUseCaches(false);c.setFixedLengthStreamingMode(data.length);c.setDoOutput(true);try(OutputStream s=c.getOutputStream()){s.write(data);}
    int code=c.getResponseCode();if(code!=200)throw new IOException("Bridge "+code);
    try(InputStream s=c.getInputStream()){ByteArrayOutputStream b=new ByteArrayOutputStream();byte[] buf=new byte[128];int r;while((r=s.read(buf))!=-1){if(b.size()+r>512)throw new IOException("Unexpected bridge response");b.write(buf,0,r);}return new String(b.toByteArray(),StandardCharsets.UTF_8);}
  }finally{c.disconnect();}
 }
 public void cue(Cue v)throws IOException {if(session==null){String r=post("session","{}");Matcher m=Pattern.compile("\"session\"\\s*:\\s*\"([a-f0-9]{16})\"").matcher(r);if(!m.find())throw new IOException("Missing bridge session");session=m.group(1);n=0;}
   post("cue","{\"session\":\""+session+"\",\"n\":"+(++n)+",\"turn\":"+v.turn+",\"metres\":"+v.metres+",\"source\":\"maps android\"}");}
 public void stop()throws IOException {if(session==null)return;try{post("stop","{\"session\":\""+session+"\",\"n\":"+(++n)+"}");}finally{session=null;}}
}