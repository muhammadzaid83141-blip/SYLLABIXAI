
package app.syllabixai.study;
import android.app.Activity; import android.os.Bundle; import android.webkit.*;
import android.view.KeyEvent; import android.graphics.Color; import android.content.Intent; import android.net.Uri;
import android.widget.Toast;
public class MainActivity extends Activity {
  private WebView web;
  protected void onCreate(Bundle b){ super.onCreate(b);
    web=new WebView(this); web.setBackgroundColor(Color.parseColor("#790B13"));
    WebSettings s=web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
    s.setLoadWithOverviewMode(true); s.setUseWideViewPort(true); s.setSupportZoom(false);
    s.setCacheMode(WebSettings.LOAD_DEFAULT);
    CookieManager.getInstance().setAcceptCookie(true);
    CookieManager.getInstance().setAcceptThirdPartyCookies(web,true);
    web.setWebViewClient(new WebViewClient(){
      public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
        String u=r.getUrl().toString();
        if(u.contains("syllabixai.vercel.app")||u.contains("accounts.google.com")||u.contains("google.com")) return false;
        try{ startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(u))); }catch(Exception e){}
        return true;
      }
      public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError e){
        if(r.isForMainFrame()) Toast.makeText(MainActivity.this,"No internet — check connection",Toast.LENGTH_LONG).show();
      }
    });
    web.setWebChromeClient(new WebChromeClient(){
      public void onPermissionRequest(final PermissionRequest req){ req.grant(req.getResources()); }
    });
    setContentView(web);
    if(b==null) web.loadUrl("https://syllabixai.vercel.app/"); else web.restoreState(b);
  }
  protected void onSaveInstanceState(Bundle o){ super.onSaveInstanceState(o); web.saveState(o); }
  public boolean onKeyDown(int c,KeyEvent e){ if(c==KeyEvent.KEYCODE_BACK&&web.canGoBack()){web.goBack();return true;} return super.onKeyDown(c,e); }
  protected void onPause(){ super.onPause(); CookieManager.getInstance().flush(); }
}
