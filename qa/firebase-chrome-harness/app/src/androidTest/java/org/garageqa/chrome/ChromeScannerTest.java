package org.garageqa.chrome;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.ParcelFileDescriptor;
import android.database.Cursor;
import android.media.ExifInterface;
import android.graphics.Rect;
import android.os.SystemClock;
import android.provider.MediaStore;
import android.util.Log;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.uiautomator.*;
import java.io.*;
import java.util.*;
import java.text.DateFormat;
import java.text.SimpleDateFormat;
import java.util.regex.*;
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
 private final List<Long> markerTimes=new ArrayList<>();
 private final Map<String,Integer> markerLabels=new LinkedHashMap<>();
 private static final long MARKER_BASE=951825600000L; // 2000-02-29 12:00:00 UTC
 private static void log(String s){Log.i(TAG,s);System.out.println(TAG+" "+s);}
 private UiObject2 text(String s){return d.findObject(By.textContains(s));}
 private UiObject2 findAny(String... names){for(String n:names){UiObject2 o=d.findObject(By.text(n));if(o==null)o=d.findObject(By.desc(n));if(o!=null)return o;}return null;}
 private boolean tap(String... names){UiObject2 o=findAny(names);if(o==null)return false;o.click();SystemClock.sleep(500);return true;}
 private UiObject2 awaitText(String s,long ms){long end=SystemClock.elapsedRealtime()+ms;while(SystemClock.elapsedRealtime()<end){UiObject2 o=text(s);if(o!=null)return o;SystemClock.sleep(250);}return null;}
 private void screen(String n){try{d.takeScreenshot(new File(output,trial+"-"+n+".png"));}catch(Exception e){log("screenshot failed "+n+" "+e);}}
 private static byte[] readAll(InputStream input) throws IOException {
  try(InputStream in=input;ByteArrayOutputStream out=new ByteArrayOutputStream()){
   byte[] b=new byte[32768];int n;while((n=in.read(b))>0)out.write(b,0,n);return out.toByteArray();
  }
 }
 // Remove only Exif APP1 segments; all other compressed JPEG data/tables stay identical.
 private static byte[] withoutExif(byte[] b)throws IOException{
  if(b.length<4||(b[0]&255)!=255||(b[1]&255)!=216)throw new IOException("not JPEG");
  ByteArrayOutputStream out=new ByteArrayOutputStream(b.length);out.write(b,0,2);int i=2;
  while(i<b.length){
   int start=i;if((b[i++]&255)!=255)throw new IOException("bad marker");
   while(i<b.length&&(b[i]&255)==255)i++;
   if(i>=b.length)throw new IOException("truncated marker");
   int marker=b[i++]&255;
   if(marker==218||marker==217){out.write(b,start,b.length-start);return out.toByteArray();}
   if(i+2>b.length)throw new IOException("bad JPEG segment");
   int size=((b[i]&255)<<8)|(b[i+1]&255),end=i+size;
   if(size<2||end>b.length)throw new IOException("truncated JPEG segment");
   boolean exif=marker==225&&size>=8&&b[i+2]=='E'&&b[i+3]=='x'&&b[i+4]=='i'&&b[i+5]=='f'&&b[i+6]==0&&b[i+7]==0;
   if(!exif)out.write(b,start,end-start);i=end;
  }
  throw new IOException("missing JPEG scan");
 }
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
   long marker=MARKER_BASE-count*60000L; // newest first, same order as sorted names
   byte[] original=readAll(tests.getAssets().open("fixture/"+name));
   ContentValues v=new ContentValues();
   v.put(MediaStore.Images.Media.DISPLAY_NAME,name);v.put(MediaStore.Images.Media.MIME_TYPE,"image/jpeg");
   v.put(MediaStore.Images.Media.RELATIVE_PATH,Environment.DIRECTORY_PICTURES+"/"+FOLDER+"/");
   v.put(MediaStore.Images.Media.DATE_TAKEN,marker);v.put(MediaStore.Images.Media.IS_PENDING,1);
   Uri uri=target.getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI,v);
   if(uri==null)throw new AssertionError("Cannot create test image");
   imported.add(uri);
   try(OutputStream out=target.getContentResolver().openOutputStream(uri)){if(out==null)throw new IOException("No output");out.write(original);}
   SimpleDateFormat exifDate=new SimpleDateFormat("yyyy:MM:dd HH:mm:ss",Locale.US);exifDate.setTimeZone(TimeZone.getTimeZone("UTC"));
   try(ParcelFileDescriptor fd=target.getContentResolver().openFileDescriptor(uri,"rw")){
    if(fd==null)throw new IOException("No EXIF descriptor");
    ExifInterface exif=new ExifInterface(fd.getFileDescriptor());
    exif.setAttribute(ExifInterface.TAG_DATETIME_ORIGINAL,exifDate.format(new Date(marker)));
    exif.setAttribute(ExifInterface.TAG_OFFSET_TIME_ORIGINAL,"+00:00");
    exif.setAttribute(ExifInterface.TAG_DATETIME_DIGITIZED,exifDate.format(new Date(marker)));
    exif.saveAttributes();
   }
   byte[] stamped=readAll(target.getContentResolver().openInputStream(uri));
   Assert.assertArrayEquals("Fixture JPEG compressed image changed "+name,withoutExif(original),withoutExif(stamped));
   v.clear();v.put(MediaStore.Images.Media.IS_PENDING,0);target.getContentResolver().update(uri,v,null,null);
   try(Cursor c=target.getContentResolver().query(uri,new String[]{MediaStore.Images.Media.DISPLAY_NAME,MediaStore.Images.Media.DATE_TAKEN,MediaStore.Images.Media.RELATIVE_PATH},null,null,null)){
    Assert.assertNotNull(c);Assert.assertTrue(c.moveToFirst());
    Assert.assertEquals(name,c.getString(0));Assert.assertEquals(marker,c.getLong(1));
    Assert.assertTrue(c.getString(2).contains(FOLDER));
    markerTimes.add(c.getLong(1));addMarkerLabels(count,new Date(c.getLong(1)));
   }
   count++;
  }
  log("FIXTURE_WRITTEN="+count+" MEDIA_QUERY_VERIFIED="+markerTimes.size()+" MediaStore.Images; JPEG_IMAGE_BYTES_UNCHANGED=true; markerDate="+new Date(MARKER_BASE));Assert.assertEquals("fixture image count",41,count);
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
   if(text("Камера недоступна")!=null){log("CAMERA_PROBE_UNAVAILABLE="+text("Камера недоступна").getText());break;}
   if(tap("While using the app","Only this time","Allow while visiting the site","Allow","Allow this time","Allow on every visit"))continue;
   SystemClock.sleep(500);
  }
  log("CAMERA_PROBE_CAPTURE_READY="+enabled+" (fixed rack; no real orbit/lens inference)");
  screen("01-camera-probe");dump("01-camera-probe");
  if(text("Назад")!=null)text("Назад").click();
  if(awaitText("Готовые фотографии",10000)==null)openChrome(url);
 }
 private String norm(String text){
  return text==null?"":text.toLowerCase(Locale.US).replaceAll("[^a-z0-9]","");
 }
 private void addMarkerLabels(int index,Date time){
  for(int ds:new int[]{DateFormat.MEDIUM,DateFormat.LONG,DateFormat.SHORT})
   for(int ts:new int[]{DateFormat.SHORT,DateFormat.MEDIUM})
    markerLabels.put(norm(DateFormat.getDateTimeInstance(ds,ts,Locale.US).format(time)),index);
  for(String pattern:new String[]{"MMM d, yyyy HH:mm","MMM d, yyyy HH:mm:ss","MMM d, yyyy h:mm a","MMM d, yyyy h:mm:ss a"})
    markerLabels.put(norm(new SimpleDateFormat(pattern,Locale.US).format(time)),index);
 }
 private int markerIndex(String desc){
  if(desc==null||!desc.toLowerCase(Locale.US).contains("taken on"))return -1;
  String actual=norm(desc);
  for(Map.Entry<String,Integer> expected:markerLabels.entrySet())if(actual.contains(expected.getKey()))return expected.getValue();
  return -1;
 }
 private List<UiObject2> photoItems(){return d.findObjects(By.descContains("taken on"));}
 private UiObject2 markerItem(int index){
  for(UiObject2 o:photoItems())try{if(markerIndex(o.getContentDescription())==index&&!o.getVisibleBounds().isEmpty())return o;}catch(StaleObjectException ignored){}
  return null;
 }
 private static final Pattern COUNT=Pattern.compile("(?i)(?:add|select|done|open|view selected)\\s*\\(\\s*(\\d+)\\s*\\)|\\b(\\d+)\\s+(?:items?\\s+)?selected\\b");
 private int countValue(String text){
  if(text==null)return -1;Matcher m=COUNT.matcher(text);if(!m.find())return -1;
  return Integer.parseInt(m.group(1)!=null?m.group(1):m.group(2));
 }
 private int selectedCount(){
  int count=-1;
  for(UiObject2 o:d.findObjects(By.text(Pattern.compile("(?i).*(?:Add|Select|Done|Open|selected).*"))))
   try{count=Math.max(count,countValue(o.getText()));}catch(StaleObjectException ignored){}
  for(UiObject2 o:d.findObjects(By.desc(Pattern.compile("(?i).*(?:Add|Select|Done|Open|selected).*"))))
   try{count=Math.max(count,countValue(o.getContentDescription()));}catch(StaleObjectException ignored){}
  return count;
 }
 private boolean awaitSelection(int n,long timeout){
  long end=SystemClock.elapsedRealtime()+timeout;
  do{if(selectedCount()==n)return true;SystemClock.sleep(120);}while(SystemClock.elapsedRealtime()<end);
  return false;
 }
 private void pickerLog(String reason){
  List<Integer> visible=new ArrayList<>();int all=0;
  for(UiObject2 o:photoItems())try{all++;int n=markerIndex(o.getContentDescription());if(n>=0)visible.add(n);}catch(StaleObjectException ignored){}
  List<String> labels=new ArrayList<>();
  for(String k:new String[]{"Photos","Albums","Album","Browse","More options","Downloads","GarageFixture","Select all","Camera","Add","View selected","Done","Open"})
   if(findAny(k)!=null)labels.add(k);
  log("PICKER "+reason+" package="+d.getCurrentPackageName()+" visibleMediaCells="+all+" fixtureIndices="+visible+" labels="+labels+" selected="+selectedCount());
  if(!visible.isEmpty()){UiObject2 first=markerItem(visible.get(0));if(first!=null)log("PICKER_OWN_FIXTURE_DESCRIPTION="+first.getContentDescription());}
 }
 private void pickerScroll(){
  // Move less than a screen so the next row is not skipped.
  List<UiObject2> scrollable=d.findObjects(By.scrollable(true));
  for(UiObject2 o:scrollable)try{Rect b=o.getVisibleBounds();if(b.height()>d.getDisplayHeight()/4){o.scroll(Direction.DOWN,.56f);SystemClock.sleep(300);return;}}catch(Exception ignored){}
  int w=d.getDisplayWidth(),h=d.getDisplayHeight();
  d.swipe(w/2,(int)(h*.77),w/2,(int)(h*.44),30);SystemClock.sleep(300);
 }
 private boolean photoPicker()throws Exception{
  // Use only images whose *verified* MediaStore/EXIF timestamp identifies the fixture.
  // Some versions expose a custom Pictures album; others expose only system categories.
  boolean ownAlbum=false;
  if(tap("Albums","Album")){
   UiObject2 album=awaitText(FOLDER,2500);
   if(album!=null){album.click();SystemClock.sleep(700);ownAlbum=true;}
   else tap("Photos");
  }
  pickerLog("initial");
  int initial=selectedCount();if(initial>0)throw new AssertionError("picker preselected non-fixture data");
  if(ownAlbum&&markerItem(0)==null&&!photoItems().isEmpty()){
   // Only the exact app-owned fixture album may use an ordered album fallback.
   // Its 41 files were individually verified by MediaStore and marked newest-first.
   Set<String> selectedLabels=new LinkedHashSet<>();
   int empty=0;
   while(selectedLabels.size()<41&&empty<6){
    List<UiObject2> cells=new ArrayList<>(photoItems());cells.sort(Comparator.comparingInt((UiObject2 o)->o.getVisibleBounds().top).thenComparingInt(o->o.getVisibleBounds().left));
    String next=null;UiObject2 cell=null;
    for(UiObject2 c:cells){String label=c.getContentDescription();String key=label==null?"":label.replace(", Selected","").replace(", selected","");if(!key.isEmpty()&&!selectedLabels.contains(key)){next=key;cell=c;break;}}
    if(cell==null){empty++;pickerScroll();continue;}
    cell.click();if(!awaitSelection(selectedLabels.size()+1,3500)){pickerLog("owned album count mismatch");throw new AssertionError("Owned album selection not confirmed");}
    selectedLabels.add(next);empty=0;log("PICKER_OWN_ALBUM_CONFIRMED_COUNT="+selectedLabels.size());
   }
   Assert.assertEquals("owned album fallback exact count",41,selectedLabels.size());
  }else for(int i=0;i<markerTimes.size();i++){
   UiObject2 cell=markerItem(i);int swipes=0;
   while(cell==null&&swipes++<12){pickerScroll();cell=markerItem(i);}
   if(cell==null){pickerLog("missing fixture "+i);return false;}
   cell.click();
   if(!awaitSelection(i+1,3500)){pickerLog("selection count mismatch after "+i);throw new AssertionError("Photo Picker did not confirm exact selection "+(i+1));}
   if(i%6==5||i==markerTimes.size()-1)log("PICKER_CONFIRMED_COUNT="+(i+1));
  }
  pickerLog("complete");screen("05-all-selected");dump("05-all-selected");
  Assert.assertEquals("exact fixture-only count",41,selectedCount());
  UiObject2 add=d.findObject(By.text(Pattern.compile("(?i)^(?:Add|Select|Done|Open)\\s*\\(\\s*41\\s*\\)$")));
  if(add==null)add=d.findObject(By.desc(Pattern.compile("(?i)^(?:Add|Select|Done|Open)\\s*\\(\\s*41\\s*\\)$")));
  Assert.assertNotNull("Photo Picker Add(41) button absent",add);add.click();return true;
 }
 private void documentsPicker()throws Exception{
  roots();tap("Internal storage","Phone","Galaxy S24 Ultra",Build.MODEL);
  if(awaitText("Pictures",2500)==null){if(tap("More options"))tap("Show internal storage");roots();tap("Internal storage","Phone","Galaxy S24 Ultra",Build.MODEL);}
  Assert.assertTrue("Pictures root absent",tap("Pictures"));UiObject2 folder=awaitText(FOLDER,10000);
  Assert.assertNotNull("Pictures/GarageFixture absent",folder);folder.click();SystemClock.sleep(500);
  UiObject2 first=awaitText("00.jpg",5000);Assert.assertNotNull(first);first.longClick();
  if(!tap("Select all")){Assert.assertTrue(tap("More options"));Assert.assertTrue(tap("Select all"));}
  Assert.assertTrue("DocumentsUI did not confirm exact count",awaitSelection(41,3000));
  pickerLog("DocumentsUI 41 selected");screen("05-all-selected");
  Assert.assertTrue("Open/select action absent",tap("Open","OPEN","Select","SELECT","Done","DONE","Add","ADD"));
 }
 private void chooseFiles() throws Exception{
  UiObject2 load=awaitText("Готовые фотографии",10000);Assert.assertNotNull(load);load.click();
  SystemClock.sleep(1500);screen("02-file-picker");dump("02-file-picker");
  try{
   String pkg=d.getCurrentPackageName();
   if(pkg!=null&&pkg.contains("providers.media")){
    if(photoPicker())return;
    if(selectedCount()>0)throw new AssertionError("Photo Picker partial fixture selection; refused to submit");
    // A GET_CONTENT picker may expose a supported Browse command in overflow.
    if(!tap("Browse","Browse files")){if(tap("More options"))tap("Browse","Browse files");}
    if(d.getCurrentPackageName().contains("documentsui")){documentsPicker();return;}
    throw new AssertionError("No accessible complete fixture selection in Photo Picker");
   }
   if(!pkg.contains("documentsui")){tap("Files","Browse","Browse files");}
   if(d.getCurrentPackageName().contains("documentsui")){documentsPicker();return;}
   throw new AssertionError("Unsupported picker package: "+d.getCurrentPackageName());
  }catch(Exception|AssertionError e){pickerLog("failed "+e.getMessage());screen("03-picker-failure");dump("03-picker-failure");throw e;}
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
