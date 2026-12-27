#import <AVFoundation/AVFoundation.h>
#import <AudioToolbox/AudioToolbox.h>
#define requireOK(ok, message) do{if(!(ok)){NSLog(@"%s %@",#ok,(message));exit(2);}}while(0)
static AVAsset *input(const char *p){
  return [AVURLAsset URLAssetWithURL:[NSURL fileURLWithPath:[NSString stringWithUTF8String:p]] options:@{AVURLAssetPreferPreciseDurationAndTimingKey:@YES}];
}
static void track(AVAsset *a,AVMediaType type){
  NSError *err=nil;
  AVAssetTrack *t=[a tracksWithMediaType:type].firstObject;
  requireOK(t,@"missing track");
  AVAssetReader *rd=[[AVAssetReader alloc] initWithAsset:a error:&err];
  AVAssetReaderTrackOutput *o=[AVAssetReaderTrackOutput assetReaderTrackOutputWithTrack:t outputSettings:nil];
  [rd addOutput:o];requireOK([rd startReading],rd.error);
  BOOL video=[type isEqualToString:AVMediaTypeVideo];
  long packets=0,bytes=0,keys=0;
  int times[3510]={};
  CMFormatDescriptionRef desc=(__bridge CMFormatDescriptionRef)t.formatDescriptions.firstObject;
  uint32_t code=CFSwapInt32HostToBig(CMFormatDescriptionGetMediaSubType(desc));
  printf("%.4s start=%.6f duration=%.6f ",(char*)&code,CMTimeGetSeconds(t.timeRange.start),CMTimeGetSeconds(t.timeRange.duration));
  if(video)printf("%.0fx%.0f %.3f fps ",t.naturalSize.width,t.naturalSize.height,t.nominalFrameRate);
  else {const AudioStreamBasicDescription *fmt=CMAudioFormatDescriptionGetStreamBasicDescription(desc);printf("%.0f Hz %u channels ",fmt->mSampleRate,fmt->mChannelsPerFrame);}
  for(;;){@autoreleasepool{
    CMSampleBufferRef s=[o copyNextSampleBuffer];if(!s)break;
    if(!CMSampleBufferGetNumSamples(s)){CFRelease(s);continue;} bytes+=CMSampleBufferGetTotalSampleSize(s);packets++;
    if(video){
      CMTime pts=CMSampleBufferGetOutputPresentationTimeStamp(s);
      int n=(int)CMTimeConvertScale(pts,30,kCMTimeRoundingMethod_Default).value;
      requireOK(n>=0&&n<3510&&CMTimeCompare(pts,CMTimeMake(n,30))==0,@"bad pts");
      times[n]++;
      NSArray *att=(__bridge NSArray*)CMSampleBufferGetSampleAttachmentsArray(s,false);
      if(![att[0][(id)kCMSampleAttachmentKey_NotSync] boolValue])keys++;
    }
    CFRelease(s);
  }}
  requireOK(rd.status==AVAssetReaderStatusCompleted,rd.error);
  printf("packets=%ld payload=%ld bytes avg=%.1f kbps keyframes=%ld\n",packets,bytes,bytes*8/117000.,keys);
  if(video)for(int n=0;n<3510;n++)requireOK(times[n]==1,@"missing/repeated frame");
}
static NSData *decode(AVAsset *asset){
  AVAssetTrack *a=[asset tracksWithMediaType:AVMediaTypeAudio].firstObject;
  AVAssetReader *reader=[[AVAssetReader alloc]initWithAsset:asset error:nil];
  AVAssetReaderTrackOutput *out=[AVAssetReaderTrackOutput assetReaderTrackOutputWithTrack:a outputSettings:@{AVFormatIDKey:@(kAudioFormatLinearPCM),AVLinearPCMBitDepthKey:@16,AVLinearPCMIsFloatKey:@NO,AVLinearPCMIsNonInterleaved:@NO,AVLinearPCMIsBigEndianKey:@NO}];
  [reader addOutput:out];requireOK([reader startReading],reader.error);
  NSMutableData *result=[NSMutableData data];
  for(;;){@autoreleasepool{
    CMSampleBufferRef buf=[out copyNextSampleBuffer];if(!buf)break;
    CMBlockBufferRef data=CMSampleBufferGetDataBuffer(buf);
    size_t len=CMBlockBufferGetDataLength(data),start=result.length;
    [result increaseLengthBy:len];
    requireOK(CMBlockBufferCopyDataBytes(data,0,len,(uint8_t *)result.mutableBytes+start)==0,@"pcm");
    CFRelease(buf);
  }}
  requireOK(reader.status==AVAssetReaderStatusCompleted,reader.error);
  return result;
}
int main(int argc,const char**argv){@autoreleasepool{
  AVAsset *movie=input(argv[1]);
  printf("duration %.6f\n",CMTimeGetSeconds(movie.duration));
  track(movie,AVMediaTypeVideo);track(movie,AVMediaTypeAudio);
  NSData *pcm=decode(input(argv[2])),*aac=decode(movie);
  printf("source %ld decoded %ld stereo samples\n",pcm.length/4,aac.length/4);
  requireOK(aac.length>=4*5614000,@"short audio");
  const int16_t *x=pcm.bytes,*y=aac.bytes;
  for(NSNumber *point in @[@0.4,@15.9,@69.7,@71.0,@102.87,@115.0]){
    int f=(int)round(point.doubleValue*48000);double best=-2;int delay=0;
    for(int d=-3500;d<=3500;d++){
      double xx=0,xy=0,yy=0;
      for(int j=f;j<f+9600;j+=4){
        double u=x[j*2],v=y[(j+d)*2];xx+=u*u;xy+=u*v;yy+=v*v;
      }
      double r=xy/sqrt(xx*yy);
      if(r>best){best=r;delay=d;}
    }
    printf("%.2fs: correlation=%.5f offset=%d samples\n",point.doubleValue,best,delay);
  }
}}
