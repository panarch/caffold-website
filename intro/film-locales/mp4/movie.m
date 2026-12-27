#import <AVFoundation/AVFoundation.h>
#import <AudioToolbox/AudioToolbox.h>
#import <arm_neon.h>
#import <unistd.h>
#define check(ok, message) do{if(!(ok)){NSLog(@"%s %@",#ok,(message));exit(2);}}while(0)
enum {W=1920,H=1080,FRAMES=3510,FPS=30};
static NSURL *path(const char *s){return [NSURL fileURLWithPath:[NSString stringWithUTF8String:s]];}
int main(int argc, const char **argv){@autoreleasepool{
  if(argc!=3)return 1;
  NSError *err=nil;
  AVAsset *music=[AVURLAsset URLAssetWithURL:path(argv[1]) options:nil];
  AVAssetTrack *at=[music tracksWithMediaType:AVMediaTypeAudio].firstObject;
  check(at && CMTimeCompare(music.duration,CMTimeMake(FRAMES,FPS))==0,@"bad WAV duration");
  AVAssetReader *reader=[[AVAssetReader alloc]initWithAsset:music error:&err];
  check(reader,err);
  AVAssetReaderTrackOutput *pcm=[AVAssetReaderTrackOutput assetReaderTrackOutputWithTrack:at outputSettings:@{AVFormatIDKey:@(kAudioFormatLinearPCM),AVLinearPCMBitDepthKey:@16,AVLinearPCMIsFloatKey:@NO,AVLinearPCMIsNonInterleaved:@NO,AVLinearPCMIsBigEndianKey:@NO}];
  [reader addOutput:pcm];
  AVAssetWriter *out=[AVAssetWriter assetWriterWithURL:path(argv[2]) fileType:AVFileTypeMPEG4 error:&err];
  check(out,err);
  out.shouldOptimizeForNetworkUse=YES;
  out.movieTimeScale=600;
  NSDictionary *vs=@{AVVideoCodecKey:AVVideoCodecTypeH264,AVVideoWidthKey:@(W),AVVideoHeightKey:@(H),
    AVVideoColorPropertiesKey:@{AVVideoColorPrimariesKey:AVVideoColorPrimaries_ITU_R_709_2,
    AVVideoTransferFunctionKey:AVVideoTransferFunction_ITU_R_709_2,AVVideoYCbCrMatrixKey:AVVideoYCbCrMatrix_ITU_R_709_2},
    AVVideoCompressionPropertiesKey:@{AVVideoAverageBitRateKey:@5000000,AVVideoMaxKeyFrameIntervalKey:@90,
    AVVideoExpectedSourceFrameRateKey:@(FPS),AVVideoProfileLevelKey:AVVideoProfileLevelH264HighAutoLevel,AVVideoAllowFrameReorderingKey:@YES}};
  AVAssetWriterInput *vi=[AVAssetWriterInput assetWriterInputWithMediaType:AVMediaTypeVideo outputSettings:vs];
  vi.mediaTimeScale=600;
  AVAssetWriterInputPixelBufferAdaptor *pool=[AVAssetWriterInputPixelBufferAdaptor assetWriterInputPixelBufferAdaptorWithAssetWriterInput:vi sourcePixelBufferAttributes:@{(id)kCVPixelBufferPixelFormatTypeKey:@(kCVPixelFormatType_32BGRA),(id)kCVPixelBufferWidthKey:@(W),(id)kCVPixelBufferHeightKey:@(H),(id)kCVPixelBufferIOSurfacePropertiesKey:@{}}];
  [out addInput:vi];
  AVAssetWriterInput *ai=[AVAssetWriterInput assetWriterInputWithMediaType:AVMediaTypeAudio outputSettings:@{AVFormatIDKey:@(kAudioFormatMPEG4AAC),AVSampleRateKey:@48000,AVNumberOfChannelsKey:@2,AVEncoderBitRateKey:@192000}];
  [out addInput:ai];
  check([reader startReading],reader.error); check([out startWriting],out.error);
  [out startSessionAtSourceTime:kCMTimeZero];
  dispatch_group_t group=dispatch_group_create();
  dispatch_group_async(group,dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{
    long samples=0;
    for(;;){@autoreleasepool{
      while(!ai.readyForMoreMediaData){check(out.status==AVAssetWriterStatusWriting,out.error);usleep(2000);}
      CMSampleBufferRef buf=[pcm copyNextSampleBuffer]; if(!buf)break;
      samples+=CMSampleBufferGetNumSamples(buf);
      check([ai appendSampleBuffer:buf],out.error);CFRelease(buf);
    }}
    check(samples==5616000 && reader.status==AVAssetReaderStatusCompleted,reader.error);
    [ai markAsFinished];
    fprintf(stderr,"PCM %ld samples per channel\n",samples);
  });
  uint8_t *rgba=malloc(W*H*4);
  for(int n=0;n<FRAMES;n++){@autoreleasepool{
    size_t got=fread(rgba,1,W*H*4,stdin);
    check(got==W*H*4,@"incomplete frame");
    while(!vi.readyForMoreMediaData){check(out.status==AVAssetWriterStatusWriting,out.error);usleep(1000);}
    CVPixelBufferRef pix=NULL;
    check(pool.pixelBufferPool && CVPixelBufferPoolCreatePixelBuffer(NULL,pool.pixelBufferPool,&pix)==kCVReturnSuccess,@"no buffer");
    CVPixelBufferLockBaseAddress(pix,0);
    size_t stride=CVPixelBufferGetBytesPerRow(pix);
    uint8_t *dest=CVPixelBufferGetBaseAddress(pix);
    for(int y=0;y<H;y++)for(int x=0;x<W;x+=16){
      uint8x16x4_t p=vld4q_u8(rgba+4*(y*W+x));
      uint8x16_t r=p.val[0];p.val[0]=p.val[2];p.val[2]=r;
      vst4q_u8(dest+y*stride+4*x,p);
    }
    CVPixelBufferUnlockBaseAddress(pix,0);
    check([pool appendPixelBuffer:pix withPresentationTime:CMTimeMake(n,FPS)],out.error);
    CVPixelBufferRelease(pix);
  }}
  free(rgba);[vi markAsFinished];
  dispatch_group_wait(group,DISPATCH_TIME_FOREVER);
  [out endSessionAtSourceTime:CMTimeMake(FRAMES,FPS)];
  dispatch_semaphore_t done=dispatch_semaphore_create(0);
  [out finishWritingWithCompletionHandler:^{dispatch_semaphore_signal(done);}];
  dispatch_semaphore_wait(done,DISPATCH_TIME_FOREVER);
  check(out.status==AVAssetWriterStatusCompleted,out.error);
  fprintf(stderr,"Done %d frames\n",FRAMES);
}}
