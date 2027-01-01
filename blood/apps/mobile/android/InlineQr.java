package dev.vida.preview;

import android.Manifest;
import android.content.pm.PackageManager;
import android.graphics.*;
import android.hardware.Camera;
import android.view.*;
import android.widget.TextView;
import java.util.concurrent.*;
import java.util.function.Consumer;

@SuppressWarnings("deprecation")
final class InlineQr extends TextureView implements TextureView.SurfaceTextureListener {
    private final IdentityActivity owner;
    final android.widget.FrameLayout frame;
    private final TextView status;
    private final Consumer<String> receive;
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private Camera camera;
    private boolean busy,asked,wanted,readingFile;
    private Runnable scanning;
    void onScanning(Runnable started) { scanning=started; }
    void scan() { wanted=true; asked=false; readingFile=false; start(); }
    void reading(boolean value) {
        readingFile=value;
        if (value) stop(); else start();
    }
    private long next;
    private int frameWidth,frameHeight;
    InlineQr(IdentityActivity a,TextView hint,Consumer<String> onCode) {
        super(a); owner=a; status=hint; receive=onCode;
        setSurfaceTextureListener(this);
        frame=new android.widget.FrameLayout(a);
        frame.addView(this,-1,-2);
        frame.setBackgroundColor(a.accent & 0x00ffffff | 0x0f000000);
        frame.setClipToOutline(true);
        frame.setOutlineProvider(new ViewOutlineProvider(){
            public void getOutline(View view,Outline outline) {
                outline.setRoundRect(0,0,view.getWidth(),view.getHeight(),owner.dp(24));
            }
        });
        frame.setForeground(new android.graphics.drawable.Drawable(){
            final Paint pen=new Paint(Paint.ANTI_ALIAS_FLAG);
            public void draw(Canvas c){
                float x=getWidth()/2f, y=getHeight()/2f-owner.dp(12);
                float edge=Math.min(getWidth(),getHeight())*.36f;
                pen.setColor(owner.accent);pen.setStrokeWidth(owner.dp(3));pen.setStrokeCap(Paint.Cap.ROUND);
                for(int i : new int[]{-1,1}) for(int j : new int[]{-1,1}){
                    float u=x+i*edge,v=y+j*edge;
                    c.drawLine(u,v,u-i*owner.dp(26),v,pen);
                    c.drawLine(u,v,u,v-j*owner.dp(26),pen);
                }
            }
            public int getOpacity(){return PixelFormat.TRANSLUCENT;}
            public void setAlpha(int alpha){pen.setAlpha(alpha);}
            public void setColorFilter(ColorFilter filter){pen.setColorFilter(filter);}
        });
        setContentDescription(VidaActivity.text(owner.lang,"prf.app_qr_scanner"));
    }
    @Override protected void onMeasure(int w,int h) {
        int width=MeasureSpec.getSize(w);
        setMeasuredDimension(width,Math.min(width,owner.dp(310)));
    }
    void start() {
        if (getVisibility()==GONE && owner.checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED)
            setVisibility(VISIBLE);
        if (readingFile || !isAvailable() || !isAttachedToWindow() || !owner.foreground || camera!=null || worker.isShutdown()) return;
        if (owner.checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED) {
            if (!wanted) return;
            if (!asked) { asked=true; owner.requestPermissions(new String[]{Manifest.permission.CAMERA},91); }
            else unavailable();
            return;
        }
        try {
            Camera.Size size=configureCamera();
            if (size==null) return;
            camera.setPreviewCallback((bytes,source)->{
                scanFrame(bytes,source,size);
            });
            camera.startPreview();
            if (scanning!=null) scanning.run();
            status.setText(VidaActivity.text(owner.lang,"prf.app_scan_hint"));
        } catch (Exception e) { stop(); unavailable(); }
    }
    private void fit() {
        if (frameWidth==0 || getHeight()==0) return;
        float ratio=(float)frameWidth*getHeight()/(frameHeight*getWidth());
        Matrix m=new Matrix();
        m.setScale(Math.max(1,ratio),Math.max(1,1/ratio),getWidth()/2f,getHeight()/2f);
        setTransform(m);
    }
    private void unavailable() {
        status.setText(VidaActivity.text(owner.lang,"prf.app_camera_unavailable"));
        setVisibility(GONE);
    }
    void stop() {
        Camera c=camera; camera=null;
        if (c!=null) { try { c.setPreviewCallback(null); c.stopPreview(); } catch (RuntimeException ignored) {} finally { c.release(); } }
    }
    void close() { stop(); worker.shutdownNow(); }
    public void onSurfaceTextureAvailable(SurfaceTexture texture,int w,int h) { start(); }
    public void onSurfaceTextureSizeChanged(SurfaceTexture texture,int w,int h) { fit(); }
    public boolean onSurfaceTextureDestroyed(SurfaceTexture texture) { stop(); return true; }
    public void onSurfaceTextureUpdated(SurfaceTexture texture) {}

    private static String readFrame(byte[] y,int width,int height) {
        byte[] result=VidaActivity.qrRead(y,width,height);
        if (result!=null) return new String(result,java.nio.charset.StandardCharsets.UTF_8);
        return QrDecoder.decode(y,width,height);
    }
    private Camera.Size configureCamera() throws java.io.IOException {
        Camera.CameraInfo info=new Camera.CameraInfo();
        int id=0;
        for (;id<Camera.getNumberOfCameras();id++) {
            Camera.getCameraInfo(id,info);
            if (info.facing==Camera.CameraInfo.CAMERA_FACING_BACK) break;
        }
        if (id==Camera.getNumberOfCameras()) {
            if (id==0) { unavailable(); return null; }
            id=0;
            Camera.getCameraInfo(id,info);
        }
        camera=Camera.open(id);
        Camera.Parameters params=camera.getParameters();
        Camera.Size size=params.getSupportedPreviewSizes().stream()
            .min(java.util.Comparator.comparingInt(s->Math.abs(s.width*s.height-921600))).get();
        params.setPreviewSize(size.width,size.height);
        params.setPreviewFormat(ImageFormat.NV21);
        if (params.getSupportedFocusModes().contains(Camera.Parameters.FOCUS_MODE_CONTINUOUS_PICTURE))
            params.setFocusMode(Camera.Parameters.FOCUS_MODE_CONTINUOUS_PICTURE);
        camera.setParameters(params);
        int screen=owner.getWindowManager().getDefaultDisplay().getRotation()*90;
        int rotation=info.facing==Camera.CameraInfo.CAMERA_FACING_FRONT
            ? (360-(info.orientation+screen)%360)%360 : (info.orientation+360-screen)%360;
        camera.setDisplayOrientation(rotation);
        frameWidth=rotation%180==0?size.width:size.height;
        frameHeight=rotation%180==0?size.height:size.width;
        fit();
        camera.setPreviewTexture(getSurfaceTexture());
        return size;
    }

    private void scanFrame(byte[] bytes, Camera source, Camera.Size size) {
        long now=android.os.SystemClock.elapsedRealtime();
        if (bytes==null || bytes.length<size.width*size.height || source!=camera || busy || now<next) return;
        next=now+180; busy=true;
        byte[] y=java.util.Arrays.copyOf(bytes,size.width*size.height);
        worker.execute(()->{
            String text=QrDecoder.tryFrame(y,size.width,size.height,InlineQr::readFrame);
            owner.runOnUiThread(()->{
                busy=false;
                if (camera!=source || text==null || text.trim().isEmpty() || text.length()>65536) return;
                stop(); receive.accept(text);
            });
        });
    }
}
