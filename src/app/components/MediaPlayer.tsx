import { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, SkipBack, SkipForward, Upload } from 'lucide-react';
import { AudioVisualizerAdvanced } from './AudioVisualizerAdvanced';
import { VisualizerSettings, VisualizerConfig } from './VisualizerSettings';

const DEFAULT_CONFIG: VisualizerConfig = {
  primaryColor: '#4400ff',
  secondaryColor: '#00ff88',
  accentColor: '#ff0040',
  sensitivity: 1.0,
  barCount: 64,
  eqGains: [0,0,0,0,0,0,0,0,0,0],
};

export function MediaPlayer() {
  const [mediaFile, setMediaFile] = useState<{ url: string; type: 'audio' | 'video'; name: string } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [visualizerType, setVisualizerType] = useState<'spectrum' | 'vumeter' | 'waveform' | 'circular'>('spectrum');
  const [visualizerConfig, setVisualizerConfig] = useState<VisualizerConfig>(() => {
    const saved = localStorage.getItem('visualizerConfig');
    return saved ? { ...DEFAULT_CONFIG, ...JSON.parse(saved) } : DEFAULT_CONFIG;
  });

  // Save preferences to localStorage
  useEffect(() => {
    localStorage.setItem('visualizerConfig', JSON.stringify(visualizerConfig));
  }, [visualizerConfig]);

  useEffect(() => {
    const savedType = localStorage.getItem('visualizerType');
    if (savedType) {
      setVisualizerType(savedType as typeof visualizerType);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('visualizerType', visualizerType);
  }, [visualizerType]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    const type = file.type.startsWith('video/') ? 'video' : 'audio';
    
    setMediaFile({ url, type, name: file.name });
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const togglePlayPause = () => {
    if (!mediaRef.current) return;

    if (isPlaying) {
      mediaRef.current.pause();
    } else {
      mediaRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    if (mediaRef.current) {
      setCurrentTime(mediaRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (mediaRef.current) {
      setDuration(mediaRef.current.duration);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (mediaRef.current) {
      mediaRef.current.currentTime = time;
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (mediaRef.current) {
      mediaRef.current.volume = newVolume;
    }
    if (newVolume === 0) {
      setIsMuted(true);
    } else if (isMuted) {
      setIsMuted(false);
    }
  };

  const toggleMute = () => {
    if (mediaRef.current) {
      mediaRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const skipTime = (seconds: number) => {
    if (mediaRef.current) {
      mediaRef.current.currentTime = Math.max(0, Math.min(duration, currentTime + seconds));
    }
  };

  const formatTime = (time: number) => {
    if (!isFinite(time)) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    return () => {
      if (mediaFile) {
        URL.revokeObjectURL(mediaFile.url);
      }
    };
  }, [mediaFile]);

  return (
    <div className="w-full max-w-4xl mx-auto p-6">
      <div className="bg-gradient-to-br from-purple-600 to-blue-600 rounded-2xl shadow-2xl overflow-hidden">
        {/* Branding Header */}
        <div className="bg-gradient-to-r from-purple-900/50 to-blue-900/50 backdrop-blur-sm px-6 py-3 border-b border-white/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-blue-400 rounded-lg flex items-center justify-center shadow-lg">
                <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6">
                  <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="white" opacity="0.9"/>
                  <path d="M2 17L12 22L22 17V12L12 17L2 12V17Z" fill="white" opacity="0.7"/>
                </svg>
              </div>
              <div>
                <h1 className="text-white font-bold tracking-tight">Papiweb</h1>
                <p className="text-white/60 text-xs">desarrollos informáticos</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-white/40 text-xs">Media Player</p>
              <p className="text-white/60 text-xs">v1.0</p>
            </div>
          </div>
        </div>

        {/* Media Display Area */}
        <div className="bg-black aspect-video flex items-center justify-center relative">
          {!mediaFile ? (
            <div className="text-center p-8">
              <div className="w-24 h-24 mx-auto mb-4 bg-white/10 rounded-full flex items-center justify-center">
                <Upload className="w-12 h-12 text-white/60" />
              </div>
              <h2 className="text-xl text-white/90 mb-2">No media loaded</h2>
              <p className="text-white/60 text-sm">Upload an MP3 or MP4 file to start</p>
            </div>
          ) : mediaFile.type === 'video' ? (
            <>
              <video
                ref={mediaRef as React.RefObject<HTMLVideoElement>}
                src={mediaFile.url}
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleLoadedMetadata}
                onEnded={() => setIsPlaying(false)}
                className="w-full h-full"
              />
              {/* Visualizer overlay for video */}
              <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/80 to-transparent">
                <AudioVisualizerAdvanced 
                  mediaElement={mediaRef.current} 
                  isPlaying={isPlaying}
                  type={visualizerType}
                  config={visualizerConfig}
                />
              </div>
            </>
          ) : (
            <div className="w-full h-full flex flex-col p-8">
              <div className="text-center mb-4">
                <div className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-pink-500 to-purple-500 rounded-full flex items-center justify-center animate-pulse">
                  <div className="w-28 h-28 bg-black rounded-full flex items-center justify-center">
                    {isPlaying ? (
                      <div className="flex gap-2">
                        <div className="w-2 h-16 bg-white rounded-full animate-[bounce_0.6s_ease-in-out_infinite]" />
                        <div className="w-2 h-12 bg-white rounded-full animate-[bounce_0.6s_ease-in-out_0.1s_infinite]" />
                        <div className="w-2 h-20 bg-white rounded-full animate-[bounce_0.6s_ease-in-out_0.2s_infinite]" />
                        <div className="w-2 h-14 bg-white rounded-full animate-[bounce_0.6s_ease-in-out_0.3s_infinite]" />
                      </div>
                    ) : (
                      <Volume2 className="w-12 h-12 text-white" />
                    )}
                  </div>
                </div>
                <h3 className="text-white text-lg mb-2">Now Playing</h3>
                <p className="text-white/80 text-sm">{mediaFile.name}</p>
                <audio
                  ref={mediaRef as React.RefObject<HTMLAudioElement>}
                  src={mediaFile.url}
                  onTimeUpdate={handleTimeUpdate}
                  onLoadedMetadata={handleLoadedMetadata}
                  onEnded={() => setIsPlaying(false)}
                />
              </div>
              
              {/* Audio Visualizer */}
              <div className="flex-1 mt-4">
                <AudioVisualizerAdvanced 
                  mediaElement={mediaRef.current} 
                  isPlaying={isPlaying}
                  type={visualizerType}
                  config={visualizerConfig}
                />
              </div>
            </div>
          )}
        </div>

        {/* Controls Section */}
        <div className="p-6 bg-white/10 backdrop-blur-sm">
          {/* File Info and Visualizer Toggle */}
          {mediaFile && (
            <div className="mb-4 flex items-center justify-between">
              <p className="text-white text-sm truncate flex-1">{mediaFile.name}</p>
              <div className="flex gap-2 ml-4">
                <button
                  onClick={() => setVisualizerType('spectrum')}
                  className={`px-3 py-1 rounded text-xs transition-colors ${
                    visualizerType === 'spectrum' 
                      ? 'bg-white text-purple-600' 
                      : 'bg-white/20 text-white hover:bg-white/30'
                  }`}
                >
                  Spectrum
                </button>
                <button
                  onClick={() => setVisualizerType('vumeter')}
                  className={`px-3 py-1 rounded text-xs transition-colors ${
                    visualizerType === 'vumeter' 
                      ? 'bg-white text-purple-600' 
                      : 'bg-white/20 text-white hover:bg-white/30'
                  }`}
                >
                  VU Meter
                </button>
                <button
                  onClick={() => setVisualizerType('waveform')}
                  className={`px-3 py-1 rounded text-xs transition-colors ${
                    visualizerType === 'waveform' 
                      ? 'bg-white text-purple-600' 
                      : 'bg-white/20 text-white hover:bg-white/30'
                  }`}
                >
                  Waveform
                </button>
                <button
                  onClick={() => setVisualizerType('circular')}
                  className={`px-3 py-1 rounded text-xs transition-colors ${
                    visualizerType === 'circular' 
                      ? 'bg-white text-purple-600' 
                      : 'bg-white/20 text-white hover:bg-white/30'
                  }`}
                >
                  Circular
                </button>
              </div>
            </div>
          )}

          {/* Progress Bar */}
          <div className="mb-6">
            <input
              type="range"
              min="0"
              max={duration || 0}
              value={currentTime}
              onChange={handleSeek}
              disabled={!mediaFile}
              className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer 
                       [&::-webkit-slider-thumb]:appearance-none 
                       [&::-webkit-slider-thumb]:w-4 
                       [&::-webkit-slider-thumb]:h-4 
                       [&::-webkit-slider-thumb]:bg-white 
                       [&::-webkit-slider-thumb]:rounded-full 
                       [&::-webkit-slider-thumb]:cursor-pointer
                       [&::-webkit-slider-thumb]:shadow-lg
                       [&::-moz-range-thumb]:w-4
                       [&::-moz-range-thumb]:h-4
                       [&::-moz-range-thumb]:bg-white
                       [&::-moz-range-thumb]:rounded-full
                       [&::-moz-range-thumb]:border-0
                       [&::-moz-range-thumb]:cursor-pointer
                       [&::-moz-range-thumb]:shadow-lg"
            />
            <div className="flex justify-between mt-2 text-white/80 text-sm">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Playback Controls */}
          <div className="flex items-center justify-center gap-4 mb-6">
            <button
              onClick={() => skipTime(-10)}
              disabled={!mediaFile}
              className="p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <SkipBack className="w-5 h-5 text-white" />
            </button>
            
            <button
              onClick={togglePlayPause}
              disabled={!mediaFile}
              className="p-5 rounded-full bg-white hover:bg-white/90 transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {isPlaying ? (
                <Pause className="w-8 h-8 text-purple-600" />
              ) : (
                <Play className="w-8 h-8 text-purple-600" />
              )}
            </button>
            
            <button
              onClick={() => skipTime(10)}
              disabled={!mediaFile}
              className="p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <SkipForward className="w-5 h-5 text-white" />
            </button>
          </div>

          {/* Volume Control */}
          <div className="flex items-center gap-3">
            <button
              onClick={toggleMute}
              className="p-2 rounded-full hover:bg-white/10 transition-colors"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-5 h-5 text-white" />
              ) : (
                <Volume2 className="w-5 h-5 text-white" />
              )}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="flex-1 h-2 bg-white/20 rounded-lg appearance-none cursor-pointer
                       [&::-webkit-slider-thumb]:appearance-none 
                       [&::-webkit-slider-thumb]:w-3 
                       [&::-webkit-slider-thumb]:h-3 
                       [&::-webkit-slider-thumb]:bg-white 
                       [&::-webkit-slider-thumb]:rounded-full 
                       [&::-webkit-slider-thumb]:cursor-pointer
                       [&::-moz-range-thumb]:w-3
                       [&::-moz-range-thumb]:h-3
                       [&::-moz-range-thumb]:bg-white
                       [&::-moz-range-thumb]:rounded-full
                       [&::-moz-range-thumb]:border-0
                       [&::-moz-range-thumb]:cursor-pointer"
            />
            <VisualizerSettings 
              config={visualizerConfig}
              onConfigChange={setVisualizerConfig}
            />
          </div>

          {/* Upload Button */}
          <div className="mt-6">
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,video/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-3 bg-white/20 hover:bg-white/30 rounded-lg text-white transition-colors flex items-center justify-center gap-2"
            >
              <Upload className="w-5 h-5" />
              <span>Upload Media File</span>
            </button>
          </div>
        </div>

        {/* Footer Branding */}
        <div className="bg-gradient-to-r from-purple-900/50 to-blue-900/50 backdrop-blur-sm px-6 py-2 border-t border-white/10">
          <div className="flex items-center justify-center gap-2">
            <p className="text-white/50 text-xs">Powered by</p>
            <p className="text-white/80 text-xs">Papiweb desarrollos informáticos</p>
            <span className="text-white/40 text-xs">© 2026</span>
          </div>
        </div>
      </div>
    </div>
  );
}