// Offline sanity pass on final H.264, not the source image sequence.
// Request native 4:2:0; inspect just a sparse luma grid on each decoded frame.
#import <AVFoundation/AVFoundation.h>
static int inspect(const char *file) {
    NSString *path=[NSString stringWithUTF8String:file];
    AVURLAsset *a=[AVURLAsset URLAssetWithURL:[NSURL fileURLWithPath:path] options:nil];
    AVAssetTrack *t=[a tracksWithMediaType:AVMediaTypeVideo].firstObject;
    if (!t) return 1;
    NSError *err=nil;
    AVAssetReader *reader=[[AVAssetReader alloc] initWithAsset:a error:&err];
    AVAssetReaderTrackOutput *out=[AVAssetReaderTrackOutput assetReaderTrackOutputWithTrack:t outputSettings:@{(id)kCVPixelBufferPixelFormatTypeKey:@(kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange)}];
    out.alwaysCopiesSampleData=NO;
    [reader addOutput:out];
    if(![reader startReading]){NSLog(@"%@",reader.error);return 2;}
    int frame=0,smallest=256,lowFrame=-1;
    for(;;){@autoreleasepool{
      CMSampleBufferRef b=[out copyNextSampleBuffer];
      if(!b)break;
      CVPixelBufferRef pix=CMSampleBufferGetImageBuffer(b);
      if(!pix||CVPixelBufferGetWidth(pix)!=1920||CVPixelBufferGetHeight(pix)!=1080||
         CMTimeCompare(CMSampleBufferGetOutputPresentationTimeStamp(b),CMTimeMake(frame,30))!=0)return 3;
      if(CVPixelBufferLockBaseAddress(pix,kCVPixelBufferLock_ReadOnly))return 4;
      const uint8_t *Y=CVPixelBufferGetBaseAddressOfPlane(pix,0);
      size_t stride=CVPixelBufferGetBytesPerRowOfPlane(pix,0);
      int lo=255,hi=0;
      for(int y=8;y<1080;y+=16){
        const uint8_t *line=Y+y*stride;
        for(int x=8;x<1920;x+=16){
          int v=line[x]; if(v<lo)lo=v;if(v>hi)hi=v;
        }
      }
      if(hi-lo<smallest){smallest=hi-lo;lowFrame=frame;}
      CVPixelBufferUnlockBaseAddress(pix,kCVPixelBufferLock_ReadOnly);
      CFRelease(b);
      frame++;
    }}
    if(reader.status!=AVAssetReaderStatusCompleted){NSLog(@"%@",reader.error);return 5;}
    printf("%s %d frames min_luma_span=%d at=%d\n",path.lastPathComponent.UTF8String,frame,smallest,lowFrame);
    fflush(stdout);
    return frame==3510&&smallest>0?0:6;
}
int main(int argc,const char **argv) {
    for(int i=1;i<argc;i++){@autoreleasepool{
      int error=inspect(argv[i]);
      if(error){fprintf(stderr,"Decode error %d for %s\n",error,argv[i]);return error;}
    }}
    return 0;
}
