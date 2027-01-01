package dev.vida.preview;

import android.graphics.*;
import android.view.*;
import android.widget.SeekBar;

// The editor and the saved PNG share a source-pixel transform.
final class AvatarCrop extends View {
    private final Bitmap original;
    private Bitmap image;
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final ScaleGestureDetector pinch;
    private final SeekBar slider;
    private final float density;
    private float cx,cy,zoom=1f,lastX,lastY;
    private int turns;
    private boolean moving;

    AvatarCrop(IdentityActivity owner, Bitmap source, SeekBar control) {
        super(owner);
        density=getResources().getDisplayMetrics().density;
        original=image=source;
        slider=control;
        setContentDescription(VidaActivity.text(owner.lang,"prf.app_avatar_frame"));
        slider.setContentDescription(VidaActivity.text(owner.lang,"prf.app_photo_zoom"));
        slider.setMax(700);
        slider.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            public void onStartTrackingTouch(SeekBar bar) {}
            public void onStopTrackingTouch(SeekBar bar) {}
            public void onProgressChanged(SeekBar bar,int progress,boolean user) {
                if (user) scale(1f+progress/100f,getWidth()/2f,getHeight()/2f);
            }
        });
        pinch=new ScaleGestureDetector(owner,new ScaleGestureDetector.SimpleOnScaleGestureListener() {
            @Override public boolean onScale(ScaleGestureDetector g) {
                scale(zoom*g.getScaleFactor(),g.getFocusX(),g.getFocusY());
                return true;
            }
        });
        reset();
    }
    @Override protected void onMeasure(int width,int height) {
        int w=MeasureSpec.getSize(width);
        setMeasuredDimension(w,Math.min(w,Math.round(400*density)));
    }
    private float diameter() { return Math.max(1,Math.min(getWidth(),getHeight())-32*density); }
    private float side() { return VidaActivity.avatarSide(image.getWidth(),image.getHeight(),zoom); }
    private void constrain() {
        cx=(float)VidaActivity.avatarAxis(image.getWidth(),side(),cx);
        cy=(float)VidaActivity.avatarAxis(image.getHeight(),side(),cy);
        invalidate();
    }
    void reset() {
        turns=0; image=original;
        cx=image.getWidth()/2f; cy=image.getHeight()/2f;
        zoom=1; slider.setProgress(0); constrain();
    }
    void rotate() {
        float x=image.getHeight()-cy;
        cy=cx; cx=x;
        turns=(turns+1)%4;
        Matrix m=new Matrix(); m.setRotate(turns*90);
        image=turns==0 ? original : Bitmap.createBitmap(original,0,0,original.getWidth(),original.getHeight(),m,true);
        constrain();
    }
    private void scale(float value,float x,float y) {
        float old=side();
        zoom=Math.max(1,Math.min(8,value));
        float delta=(old-side())/diameter();
        cx+=(x-getWidth()/2f)*delta; cy+=(y-getHeight()/2f)*delta;
        slider.setProgress(Math.round((zoom-1)*100)); constrain();
    }
    @Override public boolean onTouchEvent(MotionEvent e) {
        pinch.onTouchEvent(e);
        int action=e.getActionMasked();
        if (action==MotionEvent.ACTION_DOWN) getParent().requestDisallowInterceptTouchEvent(true);
        if (action==MotionEvent.ACTION_MOVE && moving && e.getPointerCount()==1) {
            cx-=(e.getX()-lastX)*side()/diameter();
            cy-=(e.getY()-lastY)*side()/diameter();
            constrain();
        }
        moving=e.getPointerCount()==1 && action!=MotionEvent.ACTION_CANCEL && action!=MotionEvent.ACTION_UP;
        lastX=e.getX(); lastY=e.getY();
        if (action==MotionEvent.ACTION_UP || action==MotionEvent.ACTION_CANCEL)
            getParent().requestDisallowInterceptTouchEvent(false);
        return true;
    }
    private Matrix transform(float x,float y,float d) {
        Matrix m=new Matrix();
        m.setScale(d/side(),d/side());
        m.postTranslate(x-cx*d/side(),y-cy*d/side());
        return m;
    }
    @Override protected void onDraw(Canvas canvas) {
        float x=getWidth()/2f,y=getHeight()/2f,r=diameter()/2;
        canvas.drawColor(0xff101616);
        canvas.drawBitmap(image,transform(x,y,2*r),paint);
        int save=canvas.save();
        Path circle=new Path(); circle.addCircle(x,y,r,Path.Direction.CW);
        canvas.clipOutPath(circle); canvas.drawColor(0xaa000000); canvas.restoreToCount(save);
        paint.setStyle(Paint.Style.STROKE); paint.setColor(Color.WHITE); paint.setStrokeWidth(2*density);
        canvas.drawCircle(x,y,r,paint);
    }
    Bitmap result() {
        int size=512;
        Bitmap out=Bitmap.createBitmap(size,size,Bitmap.Config.ARGB_8888);
        BitmapShader shader=new BitmapShader(image,Shader.TileMode.CLAMP,Shader.TileMode.CLAMP);
        shader.setLocalMatrix(transform(size/2f,size/2f,size));
        Paint brush=new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        brush.setShader(shader);
        new Canvas(out).drawCircle(size/2f,size/2f,size/2f,brush);
        return out;
    }
}
