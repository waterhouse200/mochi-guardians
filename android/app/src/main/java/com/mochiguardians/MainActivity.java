package com.mochiguardians;

import android.os.Bundle;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // No EdgeToEdge.enable(): it calls window colour APIs deprecated in Android 15 (Play flags them). Android 15+
        // draws edge-to-edge on its own; Capacitor's SystemBars fits the page to the bars on every version, and the CSS
        // pads with env(safe-area-inset-*).
        // Keep the screen on while the game is open: a run can go many waves without a tap, and co-op drops if the phone sleeps.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }
}
