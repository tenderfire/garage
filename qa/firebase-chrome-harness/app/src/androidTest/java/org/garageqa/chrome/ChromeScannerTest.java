package org.garageqa.chrome;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.SystemClock;
import android.provider.MediaStore;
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
 private static final String DEFAULT_URL=BASE_URL+"?qa=1";
 private static final String FOLDER="GarageFixture";
 private final Context target=InstrumentationRegistry.getInstrumentation().getTargetContext();
 private final Context tests=InstrumentationRegistry.getInstrumentation().getContext();
 private final UiDevice d=UiDevice.getInstance(InstrumentationRegistry.getInstrumentation());
 private final Bundle args=InstrumentationRegistry.getArguments();
 private File output;
 private String trial="default";
 private final List<Uri> imported=new ArrayList<>();
 private static void log(String s){Log.i(TAG,s);System.out.println(TAG+" "+s);}
 private UiObject2 text(String s){return d.findObject(By.textContains(s));}
 private UiObject2 findAny(String... names){for(String n:names){UiObject2 o=d.findObject(By.text(n));if(o==null)o=d.findObject(By.desc(n));if(o!=null)return o;}return null;}
 private boolean tap(String... names){UiObject2 o=findAny(names);if(o==null)return false;o.click();SystemClock.sleep(500);return true;}
 private UiObject2 awaitText(String s,long ms){long end=SystemClock.elapsedRealtime()+ms;while(SystemClock.elapsedRealtime()<end){UiObject2 o=text(s);if(o!=null)return o;SystemClock.sleep(250);}return null;}
 private void screen(String n){try{d.takeScreenshot(new File(output,trial+"-"+n+".png"));}catch(Exception e){log("screenshot failed "+n+" "+e);}}
 private void dump(String n){try{d.dumpWindowHierarchy(new File(output,trial+"-"+n+".xml"));}catch(Exception e){log("hierarchy failed "+e);}}
 @Before public void setup() throws Exception {
  Configurator.getInstance().setWaitForIdleTimeout(500);
  Configurator.getInstance().setWaitForSelectorTimeout(500);
  d.wakeUp();d.setOrientationNatural();output=new File(target.getExternalFilesDir(null),"garage-qa");output.mkdirs();
  log("MODEL="+Build.MANUFACTURER+" "+Build.MODEL+" API="+Build.VERSION.SDK_INT+" Chrome="+target.getPackageManager().getPackageInfo(CHROME,0).versionName);
  String[] files=tests.getAssets().list("fixture");
  if(files==null)throw new AssertionError("Fixture missing");
  Arrays.sort(files);int count=0;
  for(String name:files){
   if(!name.endsWith(".jpg"))continue;
   ContentValues v=new ContentValues();
   v.put(MediaStore.Downloads.DISPLAY_NAME,name);v.put(MediaStore.Downloads.MIME_TYPE,"image/jpeg");
   v.put(MediaStore.Downloads.RELATIVE_PATH,Environment.DIRECTORY_DOWNLOADS+"/"+FOLDER);v.put(MediaStore.Downloads.IS_PENDING,1);
   Uri uri=target.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI,v);
   if(uri==null)throw new AssertionError("Cannot create test image");
   imported.add(uri);
   try(InputStream in=tests.getAssets().open("fixture/"+name);OutputStream out=target.getContentResolver().openOutputStream(uri)){if(out==null)throw new IOException("No output");byte[] b=new byte[32768];int n;while((n=in.read(b))>0)out.write(b,0,n);}
   v.clear();v.put(MediaStore.Downloads.IS_PENDING,0);target.getContentResolver().update(uri,v,null,null);count++;
  }
  log("FIXTURE_WRITTEN="+count);Assert.assertEquals("fixture image count",41,count);
 }
 private void openChrome(String url)throws Exception{
  Intent intent=new Intent(Intent.ACTION_VIEW,Uri.parse(url)).setPackage(CHROME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);
  target.startActivity(intent);
  long until=SystemClock.elapsedRealtime()+90000;
  while(SystemClock.elapsedRealtime()<until){
   if(text("Готовые фотографии")!=null)return;
   if(tap("Use without an account","Continue without an account","No thanks","Not now","Skip","Accept & continue","Continue","Got it")) continue;
   SystemClock.sleep(1000);
  }
  screen("01-chrome-not-ready");dump("01-chrome-not-ready");throw new AssertionError("Chrome scanner not visible; foreground="+d.getCurrentPackageName());
 }
 private void roots(){
   if(tap("Show roots","Open navigation drawer","Show navigation drawer","Browse files in other apps"))return;
   UiObject2 drawer=d.findObject(By.descContains("Show roots"));
   if(drawer!=null){drawer.click();SystemClock.sleep(500);}
 }
 private void probeCamera(String url) throws Exception {
  UiObject2 begin=awaitText("Начать",10000);
  if(begin==null){log("CAMERA_PROBE_NO_BEGIN_BUTTON");return;}
  begin.click();long limit=SystemClock.elapsedRealtime()+30000;boolean enabled=false;
  while(SystemClock.elapsedRealtime()<limit){
   UiObject2 shot=text("Начать круг");if(shot!=null&&shot.isEnabled()){enabled=true;break;}
   if(text("Камера недоступна")!=null)break;
   if(tap("While using the app","Only this time","Allow while visiting the site","Allow","Allow this time"))continue;
   SystemClock.sleep(500);
  }
  log("CAMERA_PROBE_CAPTURE_READY="+enabled+" (fixed rack; no real orbit/lens inference)");
  screen("01-camera-probe");dump("01-camera-probe");
  if(text("Назад")!=null)text("Назад").click();
  if(awaitText("Готовые фотографии",10000)==null)openChrome(url);
 }
 private void chooseFiles() throws Exception{
  UiObject2 load=awaitText("Готовые фотографии",10000);Assert.assertNotNull(load);load.click();
  SystemClock.sleep(1500);screen("02-file-picker");
  // Photo picker may provide a Browse entry; Chrome's own chooser may offer Files first.
  for(int n=0;n<4;n++){
    if(text(FOLDER)!=null||d.getCurrentPackageName().contains("documentsui"))break;
    if(tap("Files","Browse","Browse files"))continue;
    if(tap("More options")){if(tap("Browse","Browse files"))continue;d.pressBack();}
    SystemClock.sleep(700);
  }
  if(text(FOLDER)==null){roots();tap("Downloads","Download");}
  if(awaitText(FOLDER,2500)==null){if(tap("More options")){tap("Show internal storage");}roots();tap("Internal storage","Phone","Galaxy S24 Ultra",Build.MODEL);tap("Download","Downloads");}
  UiObject2 dir=awaitText(FOLDER,15000);
  if(dir==null){screen("03-download-folder-missing");dump("03-download-folder-missing");throw new AssertionError("Downloads/"+FOLDER+" not found; foreground="+d.getCurrentPackageName());}
  dir.click();SystemClock.sleep(1000);screen("04-fixture-folder");
  UiObject2 first=awaitText("00.jpg",10000);
  if(first==null){dump("04-file-missing");throw new AssertionError("00.jpg not found");}
  first.longClick();SystemClock.sleep(500);
  if(!tap("Select all")){
    if(tap("More options"))Assert.assertTrue("Select all menu missing",tap("Select all"));
    else throw new AssertionError("Select all action absent");
  }
  screen("05-all-selected");dump("05-all-selected");
  Assert.assertTrue("Open/select action absent",tap("Open","OPEN","Select","SELECT","Done","DONE","Add","ADD"));
 }
 private double runTrial(String url,String label,long globalEnd,boolean camera) throws Exception {
  trial=label;
  Assert.assertTrue(url.startsWith(BASE_URL+"?")||url.equals(BASE_URL));
  openChrome(url);
  log("LIVE_URL "+label+"="+url);screen("01-scanner");if(camera)probeCamera(url);
  chooseFiles();long started=SystemClock.elapsedRealtime();
  String[] stages={"Готовлю фотографии","Ищу детали игрушки","Соединяю ракурсы","Восстанавливаю объём","Отделяю игрушку от фона","Уточняю форму","Собираю поверхность","Наношу цвет и детали","Сохраняю 3D-игрушку"};
  Set<String> seen=new LinkedHashSet<>();
  long deadline=Math.min(globalEnd-25000,started+480000);boolean ready=false;
  while(SystemClock.elapsedRealtime()<deadline){
    long elapsed=(SystemClock.elapsedRealtime()-started)/1000;
    for(String stage:stages)if(text(stage)!=null&&seen.add(stage)){log(label+" STAGE "+elapsed+"s "+stage);screen("stage-"+seen.size());}
    if(text("Игрушка готова")!=null){ready=true;break;}
    if(text("Нужно ещё чуть-чуть")!=null){screen("retry");dump("retry");throw new AssertionError(label+" reconstruction requested retry at "+elapsed+"s");}
    if("true".equals(args.getString("smoke"))&&!seen.isEmpty()){log("SMOKE_FILE_IMPORT_PASS "+elapsed+"s");tap("Отмена");return elapsed;}
    SystemClock.sleep(1500);
  }
  double sec=(SystemClock.elapsedRealtime()-started)/1000.0;
  log(label+" TOTAL_AFTER_FILE_PICKER_SECONDS="+sec);
  screen("06-result");dump("06-result");
  UiObject2 qa=d.findObject(By.textStartsWith("WebSfM:"));if(qa!=null)log(label+" SCAN_DIAGNOSTICS "+qa.getText());else log(label+" SCAN_DIAGNOSTICS unavailable; URL mode only");
  Assert.assertTrue(label+" no ready model within budget; foreground="+d.getCurrentPackageName(),ready);
  UiObject2 save=awaitText("В мои игрушки",20000);
  Assert.assertNotNull("Save button not visible",save);long saveEnd=SystemClock.elapsedRealtime()+20000;while(!save.isEnabled()&&SystemClock.elapsedRealtime()<saveEnd){SystemClock.sleep(250);save=awaitText("В мои игрушки",1000);if(save==null)break;}Assert.assertNotNull(save);Assert.assertTrue(save.isEnabled());save.click();
  Assert.assertNotNull("Local save not acknowledged",awaitText("Игрушка сохранена",20000));screen("07-saved");
  log(label+" PASS_REAL_CHROME_RECONSTRUCTION_AND_LOCAL_SAVE");
  return sec;
 }
 private void resetBeforeNextTrial(){
  UiObject2 again=text("Новая игрушка");if(again!=null){again.click();SystemClock.sleep(1000);}
 }
 @Test public void opensPhysicalChromeAndReconstructs() throws Exception {
  long budgetEnd=SystemClock.elapsedRealtime()+750000;
  String url=args.getString("url",DEFAULT_URL);
  double first=runTrial(url,url.contains("cpu=1")?"cpu":"default",budgetEnd,true);
  if(!"true".equals(args.getString("smoke"))&&!url.contains("cpu=1")&&!"false".equals(args.getString("compare"))){
   if(budgetEnd-SystemClock.elapsedRealtime()<240000){log("CPU_COMPARISON_SKIPPED_INSUFFICIENT_REMAINING_BUDGET");return;}
   String cpu=BASE_URL+"?qa=1&cpu=1";resetBeforeNextTrial();
   double second=runTrial(cpu,"cpu",budgetEnd,false);
   log("COMPARISON_DEFAULT_SECONDS="+first+" CPU_SECONDS="+second);
  }
 }
 @After public void cleanup() {
  // Remove only synthetic fixture MediaStore records owned by this test application.
  for(Uri uri:imported)try{target.getContentResolver().delete(uri,null,null);}catch(Exception e){log("fixture cleanup "+e);}
  try{d.unfreezeRotation();}catch(Exception ignored){}
 }
}
