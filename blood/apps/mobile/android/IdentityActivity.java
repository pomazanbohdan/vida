package dev.vida.preview;

import android.app.Activity;
import android.content.Intent;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.*;
import android.widget.*;
import java.util.ArrayDeque;

// Each navigation entry owns an opaque content tree. Only the current tree is attached.
public final class IdentityActivity extends Activity {
    private final ArrayDeque<Page> history = new ArrayDeque<>();
    private IdentityForms forms;
    int paper, ink, accent, card, muted, danger, lang;
    boolean dark;
    boolean foreground;
    InlineQr scanner;
    @Override protected void onResume() {
        super.onResume(); foreground=true;
        if (scanner!=null && scanner.isAttachedToWindow()) scanner.start();
    }
    @Override protected void onPause() {
        foreground=false;
        if (scanner!=null) scanner.stop();
        super.onPause();
    }
    @Override public void onRequestPermissionsResult(int code,String[] perms,int[] results) {
        super.onRequestPermissionsResult(code,perms,results);
        if (code==91 && scanner!=null) scanner.start();
    }

    @Override protected void onCreate(Bundle saved) {
        dark = (getResources().getConfiguration().uiMode & 48) == 32;
        setTheme(dark ? android.R.style.Theme_Material_NoActionBar : android.R.style.Theme_Material_Light_NoActionBar);
        super.onCreate(saved);
        if (!VidaActivity.nativeReady) {
            startActivity(new Intent(this,VidaActivity.class));
            finish();
            return;
        }
        paper = VidaActivity.color(dark,"background");
        ink = VidaActivity.color(dark,"foreground");
        accent = VidaActivity.color(dark,"primary");
        card = VidaActivity.color(dark,"card");
        muted = VidaActivity.color(dark,"mutedForeground");
        danger = VidaActivity.color(dark,"destructive");
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        getWindow().setStatusBarColor(paper);
        getWindow().setNavigationBarColor(paper);
        if (!dark) getWindow().getDecorView().setSystemUiVisibility(0x2010);
        Intent i = getIntent();
        lang = i.getIntExtra("lang",1);
        getWindow().getDecorView().setLayoutDirection(lang == 5 ? android.view.View.LAYOUT_DIRECTION_RTL : android.view.View.LAYOUT_DIRECTION_LTR);
        forms = new IdentityForms(this);
        int op = i.getIntExtra("op",0);
        String name = i.getStringExtra("name");
        if (saved != null && saved.getBoolean("picker")) {
            if (op==4) forms.open(op,lang,name);
            forms.resumePicker(lang,(IdentityForms.Export)getLastNonConfigurationInstance());
        } else {
            forms.open(op,lang,name);
        }
    }
    @Override public Object onRetainNonConfigurationInstance() {
        return forms == null ? null : forms.retain();
    }
    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (forms != null) out.putBoolean("picker",forms.picking);
    }
    @Override protected void onStop() {
        super.onStop();
        if (isFinishing()) while (!history.isEmpty()) history.pop().clear();
    }
    @Override protected void onActivityResult(int request,int result,Intent data) {
        super.onActivityResult(request,result,data);
        if (forms != null) {
            forms.picking = false;
            Intent answer = result == RESULT_OK ? data : null;
            if (request==IdentityForms.RELAY_FILE) forms.relayPicked(answer);
            else forms.receive(request,answer);
        }
        if (result != RESULT_OK && history.isEmpty()) finish();
    }
    @Override public void onBackPressed() {
        if (!history.isEmpty()) history.pop().clear();
        if (history.isEmpty()) finish(); else mount(history.peek());
    }
    @Override protected void onDestroy() {
        while (!history.isEmpty()) history.pop().clear();
        super.onDestroy();
    }
    private void mount(Page page) {
        setContentView(page.root);
        setTitle(page.title);
        page.root.sendAccessibilityEvent(android.view.accessibility.AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED);
    }
    void replaceRoot() { while (!history.isEmpty()) history.pop().clear(); }
    boolean empty() { return history.isEmpty(); }
    int dp(int n) { return Math.round(n*getResources().getDisplayMetrics().density); }
    interface Action { void run(Page page, int index); }
    final class Page {
        final String title;
        final LinearLayout root = column(), content = column();
        final Button primary = button("",true);
        Runnable cleanup;
        private LinearLayout head;
        LinearLayout column() {
            LinearLayout box = new LinearLayout(IdentityActivity.this);
            box.setOrientation(LinearLayout.VERTICAL);
            return box;
        }
        Button button(String label,boolean main) {
            Button b = new Button(IdentityActivity.this);
            b.setText(label); b.setAllCaps(false); b.setTextSize(17);
            b.setTextColor(main ? paper : accent);
            b.setMinHeight(dp(52));
            if (main) {
                GradientDrawable bg = new GradientDrawable();
                bg.setColor(accent); bg.setCornerRadius(dp(28));
                b.setBackground(new android.graphics.drawable.RippleDrawable(
                    android.content.res.ColorStateList.valueOf(0x33000000),bg,null));
            } else b.setBackgroundResource(android.R.drawable.list_selector_background);
            return b;
        }
        Page(String text) {
            title = text;
            root.setBackgroundColor(paper);
            root.setOnApplyWindowInsetsListener((v,insets)->{
                v.setPadding(insets.getSystemWindowInsetLeft()+dp(16),insets.getSystemWindowInsetTop(),
                        insets.getSystemWindowInsetRight()+dp(16),insets.getSystemWindowInsetBottom());
                return insets;
            });
            head = new LinearLayout(IdentityActivity.this);
            head.setGravity(Gravity.CENTER_VERTICAL);
            Button back = button("←",false);
            back.setTextSize(26); back.setPadding(0,0,0,0);
            back.setContentDescription(VidaActivity.text(lang,"button.back"));
            back.setOnClickListener(v->onBackPressed());
            head.addView(back,dp(52),dp(52));
            TextView label = new TextView(IdentityActivity.this);
            label.setText(title); label.setTextSize(26); label.setTextColor(ink);
            label.setTypeface(android.graphics.Typeface.DEFAULT_BOLD); label.setAccessibilityHeading(true);
            root.addView(head,-1,-2);
            ScrollView body = new ScrollView(IdentityActivity.this);
            body.setFillViewport(true);
            content.setGravity(Gravity.CENTER);
            content.setPadding(dp(8),dp(16),dp(8),dp(24));
            body.addView(content,new FrameLayout.LayoutParams(-1,-2,Gravity.CENTER_HORIZONTAL));
            body.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob)->{
                int width=Math.min(dp(496),r-l);
                ViewGroup.LayoutParams size=content.getLayoutParams();
                if (width>0 && size.width!=width) {
                    size.width=width;
                    content.post(()->content.setLayoutParams(size));
                }
            });
            label.setGravity(Gravity.CENTER);
            label.setPadding(0,dp(12),0,dp(8));
            content.addView(label,-1,-2);
            root.addView(body,new LinearLayout.LayoutParams(-1,0,1));
        }
        Page body(View view) { content.addView(view,-1,-2); return this; }
        private View mark(boolean shield) {
            return new View(IdentityActivity.this) {
                @Override protected void onDraw(android.graphics.Canvas c) {
                    c.scale(getWidth()/64f,getHeight()/64f);
                    android.graphics.Paint p=new android.graphics.Paint(1);
                    p.setColor(accent); p.setAlpha(28); c.drawCircle(32,32,32,p);
                    p.setAlpha(255); p.setStrokeWidth(2.4f); p.setStyle(android.graphics.Paint.Style.STROKE);
                    p.setStrokeJoin(android.graphics.Paint.Join.ROUND);
                    android.graphics.Path line=new android.graphics.Path();
                    if (shield) {
                        line.moveTo(32,16); line.lineTo(45,21); line.cubicTo(45,36,45,40,32,48);
                        line.cubicTo(19,40,19,36,19,21); line.close();
                        line.moveTo(26,32); line.lineTo(30,36); line.lineTo(38,27);
                    } else {
                        line.moveTo(21,17); line.lineTo(35,17); line.lineTo(43,25); line.lineTo(43,47); line.lineTo(21,47); line.close();
                        line.moveTo(35,17); line.lineTo(35,25); line.lineTo(43,25);
                        line.moveTo(26,32); line.lineTo(38,32); line.moveTo(26,38); line.lineTo(38,38);
                    }
                    c.drawPath(line,p);
                }
            };
        }
        Page emblem(boolean shield) {
            View icon=mark(shield);
            int size=dp(shield?64:80);
            content.addView(icon,0,new LinearLayout.LayoutParams(size,size));
            return this;
        }
        // The emblem shield and one sentence on a tinted pill.
        Page warning(String text) {
            LinearLayout pill = new LinearLayout(IdentityActivity.this);
            pill.setGravity(Gravity.CENTER_VERTICAL);
            pill.setPadding(dp(12),dp(6),dp(12),dp(6));
            GradientDrawable back = new GradientDrawable();
            back.setColor(accent & 0x00ffffff | 0x0f000000); back.setCornerRadius(dp(18));
            pill.setBackground(back);
            pill.addView(mark(true),dp(24),dp(24));
            TextView label = new TextView(IdentityActivity.this);
            label.setText(text); label.setTextSize(14); label.setTextColor(ink);
            label.setPadding(dp(8),0,0,0);
            pill.addView(label,new LinearLayout.LayoutParams(0,-2,1));
            LinearLayout.LayoutParams params=new LinearLayout.LayoutParams(-1,-2);
            params.topMargin=dp(16);
            content.addView(pill,params); return this;
        }
        // Keeps the actions at the bottom and centres the form in the room above them.
        Page bottomActions(boolean back) {
            if (!back) head.setVisibility(View.GONE);
            content.setGravity(Gravity.CENTER_HORIZONTAL);
            content.addView(new View(IdentityActivity.this),0,new LinearLayout.LayoutParams(0,0,1));
            content.addView(new View(IdentityActivity.this),content.indexOfChild(primary),new LinearLayout.LayoutParams(0,0,1));
            return this;
        }
        // The chosen file with a way to drop it.
        Page chosen(String name,String detail,String close,Action action) {
            LinearLayout row = new LinearLayout(IdentityActivity.this);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(dp(12),dp(10),dp(4),dp(10));
            GradientDrawable back = new GradientDrawable();
            back.setColor(card); back.setCornerRadius(dp(18));
            row.setBackground(back);
            row.addView(mark(false),dp(40),dp(40));
            LinearLayout texts = column();
            texts.setPadding(dp(12),0,0,0);
            texts.addView(line(name,16,ink));
            texts.addView(line(detail,14,muted));
            row.addView(texts,new LinearLayout.LayoutParams(0,-2,1));
            Button drop = button("\u2715",false);
            drop.setContentDescription(close);
            drop.setOnClickListener(v->action.run(this,0));
            row.addView(drop,dp(48),dp(48));
            return body(row);
        }
        private TextView line(String text,int size,int colour) {
            TextView label = new TextView(IdentityActivity.this);
            label.setText(text); label.setTextSize(size); label.setTextColor(colour);
            return label;
        }
        // Title at the start, the form under it and the actions at the bottom.
        Page topForm() {
            head.setVisibility(View.GONE);
            ((TextView)content.getChildAt(0)).setGravity(Gravity.START);
            content.setGravity(Gravity.CENTER_HORIZONTAL);
            content.addView(new View(IdentityActivity.this),content.indexOfChild(primary),new LinearLayout.LayoutParams(0,0,1));
            return this;
        }
        // Where this screen was opened from, beside the back arrow; the title starts the form.
        Page context(String text) {
            TextView origin = line(text,14,muted);
            origin.setPadding(dp(4),0,0,0);
            head.addView(origin);
            ((TextView)content.getChildAt(0)).setGravity(Gravity.START);
            content.setGravity(Gravity.CENTER_HORIZONTAL);
            return this;
        }
        Page entry(String text,Action action) {
            Button b=button(text+"   \u203A",false);
            b.setTextColor(ink); b.setGravity(Gravity.CENTER_VERTICAL|Gravity.START);
            b.setPadding(dp(16),0,dp(16),0);
            GradientDrawable back=new GradientDrawable();
            back.setColor(card); back.setCornerRadius(dp(18));
            b.setBackground(back);
            b.setOnClickListener(v->action.run(this,0));
            LinearLayout.LayoutParams params=new LinearLayout.LayoutParams(-1,dp(58));
            params.topMargin=dp(12);
            content.addView(b,params); return this;
        }
        Page caution(String text) {
            TextView label=line("\u26A0\uFE0E  "+text,14,ink);
            label.setPadding(dp(12),dp(8),dp(12),dp(8));
            GradientDrawable back=new GradientDrawable();
            back.setColor(VidaActivity.color(dark,"warningSoft")); back.setCornerRadius(dp(14));
            label.setBackground(back);
            LinearLayout.LayoutParams params=new LinearLayout.LayoutParams(-1,-2);
            params.topMargin=dp(12);
            content.addView(label,params); return this;
        }
        Page note(String text) {
            TextView label = new TextView(IdentityActivity.this);
            label.setText(text); label.setTextSize(16); label.setTextColor(ink);
            label.setGravity(Gravity.CENTER);
            label.setPadding(dp(8),dp(16),dp(8),dp(16));
            return body(label);
        }
        Page choices(String[] items,Action action) {
            for (int i=0;i<items.length;i++) {
                int index=i;
                Button b=button(items[i],false);
                b.setOnClickListener(v->action.run(this,index));
                LinearLayout.LayoutParams layout=new LinearLayout.LayoutParams(-1,-2);
                layout.topMargin=dp(8);
                content.addView(b,layout);
            }
            return this;
        }
        Page secondary(String text,Action action) {
            Button b=button(text,false); b.setOnClickListener(v->action.run(this,0));
            return body(b);
        }
        Page submit(String text,Action action) {
            primary.setText(text);
            if (action!=null) primary.setOnClickListener(v->action.run(this,0));
            LinearLayout.LayoutParams params=new LinearLayout.LayoutParams(-1,-2);
            params.topMargin=dp(20);
            content.addView(primary,params); return this;
        }
        void navigate() {
            if (isFinishing() || isDestroyed()) return;
            history.push(this); mount(this);
        }
        boolean active() { return !isFinishing() && history.peek()==this; }
        void clear() { if (cleanup!=null) cleanup.run(); }
    }
}
