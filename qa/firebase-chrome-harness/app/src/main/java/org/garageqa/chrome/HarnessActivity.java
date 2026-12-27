package org.garageqa.chrome;
import android.app.Activity;
import android.os.Bundle;
import android.widget.TextView;
public class HarnessActivity extends Activity {
 public void onCreate(Bundle b) { super.onCreate(b); TextView v=new TextView(this);v.setText("Test target only. The scanner runs in Google Chrome.");setContentView(v); }
}
