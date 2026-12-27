package org.garageqa.chrome;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import android.util.Log;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.uiautomator.*;
import java.io.*;
import java.util.*;
import org.junit.*;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class ChromeScannerTest {
 private static final String TAG="GarageChromeQA";
 private static final String CHROME="com.android.chrome";
 private static final String BASE_URL="https://tenderfire.github.io/garage/lab/scan-sfm/garage-scan/index.html";
 private static final String DEFAULT_URL=BASE_URL+"?qa=1&fixture=pot";
 private static final String QA_BUTTON="QA: public fixture (41 photos)";
 private final Context target=InstrumentationRegistry.getInstrumentation().getTargetContext();
 private final UiDevice d=UiDevice.getInstance(InstrumentationRegistry.getInstrumentation());
 private final Bundle args=InstrumentationRegistry.getArguments();
 private File output;
 private String trial="default";
 private static void log(String s){Log.i(TAG,s);System.out.println(TAG+" "+s);}
 private UiObject2 text(String s){return d.findObject(By.textContains(s));}
 private UiObject2 findAny(String... names){for(String n:names){UiObject2 o=d.findObject(By.text(n));if(o==null)o=d.findObject(By.desc(n));if(o!=null)return o;}return null;}
 private boolean tap(String... names){UiObject2 o=findAny(names);if(o==null)return false;o.click();SystemClock.sleep(500);return true;}
 private UiObject2 awaitText(String s,long ms){long end=SystemClock.elapsedRealtime()+ms;while(SystemClock.elapsedRealtime()<end){UiObject2 o=text(s);if(o!=null)return o;SystemClock.sleep(250);}return null;}
 private File screen(String n){File f=new File(output,trial+"-"+n+".png");try{d.takeScreenshot(f);}catch(Exception e){log("screenshot failed "+n+" "+e);}return f;}
 private void dump(String n){try{d.dumpWindowHierarchy(new File(output,trial+"-"+n+".xml"));}catch(Exception e){log("hierarchy failed "+e);}}
 private void resultImageToLog(File file){
  // Only after a successful public-fixture result: no account, camera-preview, or personal image capture here.
  Bitmap original=null,small=null;try{
   original=BitmapFactory.decodeFile(file.getAbsolutePath());if(original==null)return;
   int w=Math.min(original.getWidth(),520),h=Math.round((float)original.getHeight()*w/original.getWidth());
   small=Bitmap.createScaledBitmap(original,w,h,true);
   ByteArrayOutputStream bytes=new ByteArrayOutputStream();small.compress(Bitmap.CompressFormat.JPEG,72,bytes);
   String b64=Base64.encodeToString(bytes.toByteArray(),Base64.NO_WRAP);int chunk=1400,n=(b64.length()+chunk-1)/chunk;
   log("RESULT_IMAGE "+trial+" JPEG chunks="+n+" bytes="+bytes.size()+" width="+w+" height="+h);
   for(int i=0;i<n;i++)Log.i(TAG,"RESULT_IMAGE_CHUNK "+trial+" "+(i+1)+"/"+n+" "+b64.substring(i*chunk,Math.min(b64.length(),(i+1)*chunk)));
   log("RESULT_IMAGE_END "+trial);
  }catch(Exception e){log("result screenshot logging failed "+e);}finally{if(small!=null&&small!=original)small.recycle();if(original!=null)original.recycle();}
 }
 @Before public void setup() throws Exception {
  Configurator.getInstance().setWaitForIdleTimeout(500);Configurator.getInstance().setWaitForSelectorTimeout(500);
  d.wakeUp();d.setOrientationNatural();output=new File(target.getExternalFilesDir(null),"garage-qa");output.mkdirs();
  log("MODEL="+Build.MANUFACTURER+" "+Build.MODEL+" API="+Build.VERSION.SDK_INT+" Chrome="+target.getPackageManager().getPackageInfo(CHROME,0).versionName);
  log("QA_BENCHMARK uses public same-origin fixture; no native picker, no fixture APK assets, no private photos");
 }
 private void openChrome(String url)throws Exception{
  Assert.assertTrue("Only explicit public benchmark URL allowed",url.equals(DEFAULT_URL)||url.equals(DEFAULT_URL+"&cpu=1"));
  Intent intent=new Intent(Intent.ACTION_VIEW,Uri.parse(url)).setPackage(CHROME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);
  target.startActivity(intent);
  long until=SystemClock.elapsedRealtime()+90000;
  while(SystemClock.elapsedRealtime()<until){
   if(text(QA_BUTTON)!=null)return;
   if(tap("Use without an account","Continue without an account","No thanks","Not now","Skip","Accept & continue","Continue","Got it")) continue;
   if(text("Готовые фотографии")!=null){
    // Button can sit below viewport: scroll page outside content where possible.
    int w=d.getDisplayWidth(),h=d.getDisplayHeight();d.swipe((int)(w*.96),(int)(h*.83),(int)(w*.96),(int)(h*.5),30);
   }
   SystemClock.sleep(1000);
  }
  screen("01-qa-button-unavailable");dump("01-qa-button-unavailable");
  log("QA_BUTTON_UNAVAILABLE foreground="+d.getCurrentPackageName()+" ordinary scanner="+(text("Готовые фотографии")!=null));
  throw new AssertionError("Live scanner does not expose explicit QA fixture button; no benchmark started");
 }
 private void probeCamera(String url){
  UiObject2 begin=awaitText("Начать",3000);if(begin==null){log("CAMERA_PROBE_NO_BEGIN_BUTTON");return;}
  begin.click();long limit=SystemClock.elapsedRealtime()+30000;boolean enabled=false;
  while(SystemClock.elapsedRealtime()<limit){
   UiObject2 shot=text("Начать круг");if(shot!=null&&shot.isEnabled()){enabled=true;break;}
   if(text("Камера недоступна")!=null){log("CAMERA_PROBE_UNAVAILABLE");break;}
   if(tap("While using the app","Only this time","Allow while visiting the site","Allow","Allow this time","Allow on every visit"))continue;
   SystemClock.sleep(500);
  }
  log("CAMERA_PROBE_CAPTURE_READY="+enabled+" (fixed rack; no real orbit/lens inference)");
  if(text("Назад")!=null)text("Назад").click();
 }
 private UiObject2 resultDiagnostics(){return d.findObject(By.textStartsWith("WebSfM:"));}
 private void scrollResult(){
  int w=d.getDisplayWidth(),h=d.getDisplayHeight();d.swipe((int)(w*.96),(int)(h*.82),(int)(w*.96),(int)(h*.48),35);SystemClock.sleep(400);
 }
 private double runTrial(String url,String label,long globalEnd,boolean camera) throws Exception {
  trial=label;openChrome(url);log("LIVE_URL "+label+"="+url);screen("01-scanner");
  if(camera&&"true".equals(args.getString("probeCamera"))){probeCamera(url);if(awaitText(QA_BUTTON,3000)==null)openChrome(url);}
  UiObject2 qa=awaitText(QA_BUTTON,10000);Assert.assertNotNull(qa);long started=SystemClock.elapsedRealtime();qa.click();
  log(label+" QA_FIXTURE_CLICKED (includes public fixture retrieval/resize in wall time)");
  String[] stages={"Готовлю фотографии","Ищу детали игрушки","Соединяю ракурсы","Восстанавливаю объём","Отделяю игрушку от фона","Уточняю форму","Собираю поверхность","Наношу цвет и детали","Сохраняю 3D-игрушку"};
  Set<String> seen=new LinkedHashSet<>();
  long deadline=Math.min(globalEnd-25000,started+480000);boolean ready=false;
  while(SystemClock.elapsedRealtime()<deadline){
    long elapsed=(SystemClock.elapsedRealtime()-started)/1000;
    for(String stage:stages)if(text(stage)!=null&&seen.add(stage)){log(label+" STAGE "+elapsed+"s "+stage);screen("stage-"+seen.size());}
    if(text("Игрушка готова")!=null){ready=true;break;}
    if(text("QA fixture unavailable")!=null){log("QA_FIXTURE_ERROR "+text("QA fixture unavailable").getText());break;}
    if(text("Нужно ещё чуть-чуть")!=null){screen("retry");dump("retry");throw new AssertionError(label+" reconstruction requested retry at "+elapsed+"s");}
    if("true".equals(args.getString("smoke"))&&!seen.isEmpty()){log("SMOKE_PUBLIC_FIXTURE_PASS "+elapsed+"s");tap("Отмена");return elapsed;}
    SystemClock.sleep(1500);
  }
  double sec=(SystemClock.elapsedRealtime()-started)/1000.0;log(label+" TOTAL_AFTER_QA_FIXTURE_CLICK_SECONDS="+sec);
  if(!ready){screen("06-no-result");dump("06-no-result");throw new AssertionError(label+" no ready model within budget; foreground="+d.getCurrentPackageName());}
  // Wait for preview/texture rendered and enabled save; only then screenshot actual model.
  UiObject2 save=awaitText("В мои игрушки",3000);
  if(save==null){scrollResult();save=awaitText("В мои игрушки",10000);}
  Assert.assertNotNull("Save button not visible",save);long saveEnd=SystemClock.elapsedRealtime()+20000;
  while(!save.isEnabled()&&SystemClock.elapsedRealtime()<saveEnd){SystemClock.sleep(250);save=awaitText("В мои игрушки",1000);if(save==null)break;}
  Assert.assertNotNull(save);Assert.assertTrue("Preview did not become ready",save.isEnabled());
  UiObject2 diag=resultDiagnostics();if(diag==null){scrollResult();diag=resultDiagnostics();}
  if(diag!=null)log(label+" SCAN_DIAGNOSTICS "+diag.getText());else log(label+" SCAN_DIAGNOSTICS unavailable; URL mode only");
  // Scroll to result header for screenshot, outside the orbit canvas.
  int w=d.getDisplayWidth(),h=d.getDisplayHeight();d.swipe((int)(w*.96),(int)(h*.45),(int)(w*.96),(int)(h*.84),30);SystemClock.sleep(500);
  File modelScreen=screen("06-result");dump("06-result");resultImageToLog(modelScreen);
  save=awaitText("В мои игрушки",2000);if(save==null){scrollResult();save=awaitText("В мои игрушки",10000);}
  Assert.assertNotNull(save);save.click();
  Assert.assertNotNull("Local save not acknowledged",awaitText("Игрушка сохранена",20000));screen("07-saved");
  log(label+" PASS_REAL_CHROME_PUBLIC_FIXTURE_RECONSTRUCTION_AND_LOCAL_SAVE");
  return sec;
 }
 private void resetBeforeNextTrial(){
  UiObject2 again=text("Новая игрушка");if(again==null){scrollResult();again=text("Новая игрушка");}
  if(again!=null){again.click();SystemClock.sleep(1000);}
 }
 @Test public void opensPhysicalChromeAndReconstructs() throws Exception {
  long budgetEnd=SystemClock.elapsedRealtime()+750000;String url=args.getString("url",DEFAULT_URL);
  double first=runTrial(url,url.contains("cpu=1")?"cpu":"default",budgetEnd,true);
  if(!"true".equals(args.getString("smoke"))&&!url.contains("cpu=1")&&!"false".equals(args.getString("compare"))){
   if(budgetEnd-SystemClock.elapsedRealtime()<240000){log("CPU_COMPARISON_SKIPPED_INSUFFICIENT_REMAINING_BUDGET");return;}
   resetBeforeNextTrial();double second=runTrial(DEFAULT_URL+"&cpu=1","cpu",budgetEnd,false);
   log("COMPARISON_DEFAULT_SECONDS="+first+" CPU_SECONDS="+second);
  }
 }
 @After public void cleanup(){try{d.unfreezeRotation();}catch(Exception ignored){}}
}
