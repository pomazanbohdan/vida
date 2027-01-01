package dev.vida.preview;

import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.text.*;
import android.text.method.PasswordTransformationMethod;
import android.view.*;
import android.view.inputmethod.*;
import android.widget.*;

// Shared by backup creation, confirmation and import.
final class PasswordField extends LinearLayout {
    final EditText input;
    private final TextView feedback;
    private final IdentityActivity host;
    private final LinearLayout outline;
    private final Eye eye;
    private final int muted, danger;
    private boolean invalid;
    private final Runnable conceal=()->visible(false);

    PasswordField(IdentityActivity a,String label,boolean creating,boolean next) {
        super(a);
        host=a;
                muted=a.muted;
        danger=a.danger;
        setOrientation(VERTICAL);
        setPadding(0,a.dp(16),0,0);
        TextView title=new TextView(a);
        title.setText(label); title.setTextColor(a.ink); title.setTextSize(15);
        title.setTypeface(Typeface.DEFAULT_BOLD); title.setPadding(0,0,0,a.dp(8));
        addView(title);
        outline=new LinearLayout(a); outline.setGravity(Gravity.CENTER_VERTICAL);
        outline.setMinimumHeight(a.dp(56));
        input=new EditText(a);
        input.setId(View.generateViewId()); title.setLabelFor(input.getId());
        input.setSingleLine(true); input.setSaveEnabled(false);
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        input.setAutofillHints(creating?"newPassword":View.AUTOFILL_HINT_PASSWORD);
        input.setImeOptions((next?EditorInfo.IME_ACTION_NEXT:EditorInfo.IME_ACTION_DONE)
            | EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING | EditorInfo.IME_FLAG_NO_EXTRACT_UI);
        input.setBackground(null); input.setTextColor(a.ink); input.setTextSize(17);
        input.setPadding(a.dp(14),a.dp(12),0,a.dp(12));
        input.setMinHeight(a.dp(56));
        outline.addView(input,new LayoutParams(0,-2,1));
        eye=new Eye(a);
        eye.setOnClickListener(v->visible(!eye.shown));
        outline.addView(eye,a.dp(52),a.dp(52));
        addView(outline,-1,-2);
        feedback=new TextView(a); feedback.setTextSize(14);
        feedback.setPadding(a.dp(2),a.dp(6),a.dp(2),0);
        feedback.setVisibility(GONE);
        feedback.setAccessibilityLiveRegion(ACCESSIBILITY_LIVE_REGION_POLITE);
        addView(feedback);
        input.setOnFocusChangeListener((v,f)->frame());
        input.addTextChangedListener(new TextWatcher(){
            public void beforeTextChanged(CharSequence s,int i,int n,int b){}
            public void onTextChanged(CharSequence s,int i,int n,int b){}
            public void afterTextChanged(Editable e){ if(shared==null && eye.shown && e.length()==0) visible(false); if(invalid) message("",false); }
        });
        visible(false); frame();
    }
    void busy(boolean waiting) {
        visible(false);
        input.setEnabled(!waiting);
        eye.setEnabled(!waiting);
    }
    void message(String text,boolean error) {
        invalid=error;
        feedback.setTextColor(error?danger:muted);
        feedback.setText(text); feedback.setVisibility(text.isEmpty()?GONE:VISIBLE);
        frame();
    }
    private void frame() {
        GradientDrawable shape=new GradientDrawable();
        shape.setCornerRadius(host.dp(14));
        shape.setColor(host.card);
        shape.setStroke(host.dp(invalid||input.hasFocus()?2:1),invalid?danger:input.hasFocus()?host.accent:muted);
        outline.setBackground(shape);
    }
    private android.widget.Button shared;
    // One text button shows both fields; its selected state says whether they are shown.
    void bind(android.widget.Button toggle) { shared=toggle; eye.setVisibility(GONE); }
    void hint(String text) { input.setHint(text); input.setHintTextColor(muted); }
    void visible(boolean show) {
        if (!show && shared!=null && shared.isSelected()) shared.performClick();
        removeCallbacks(conceal);
        eye.shown=show;
        int start=input.getSelectionStart(),end=input.getSelectionEnd();
        input.setTransformationMethod(show?null:PasswordTransformationMethod.getInstance());
        if(start>=0 && end>=0) input.setSelection(start,end);
        eye.setContentDescription(show?(VidaActivity.text(host.lang,"prf.app_hide_password")):(VidaActivity.text(host.lang,"bkp.show_password")));
        eye.invalidate();
        if(show) postDelayed(conceal,10000);
    }
    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if(!focused) visible(false);
    }
    @Override protected void onDetachedFromWindow() { visible(false); super.onDetachedFromWindow(); }
    private static final class Eye extends ImageButton {
        final Paint pen=new Paint(Paint.ANTI_ALIAS_FLAG);
        boolean shown;
        Eye(IdentityActivity a) {
            super(a); setBackgroundResource(android.R.drawable.list_selector_background);
            pen.setStyle(Paint.Style.STROKE); pen.setStrokeCap(Paint.Cap.ROUND);
            pen.setStrokeWidth(1.8f); pen.setColor(a.accent);
        }
        @Override protected void onDraw(Canvas c) {
            super.onDraw(c); int save=c.save();
            float unit=getResources().getDisplayMetrics().density;
            c.translate(getWidth()/2f,getHeight()/2f); c.scale(unit,unit);
            Path p=new Path(); p.moveTo(-11,0); p.quadTo(0,-14,11,0); p.quadTo(0,14,-11,0);
            c.drawPath(p,pen); c.drawCircle(0,0,3,pen);
            if(shown) c.drawLine(-9,-9,9,9,pen);
            c.restoreToCount(save);
        }
    }
}
