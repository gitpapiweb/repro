import { useEffect, useRef } from 'react';
import { VisualizerConfig } from './VisualizerSettings';

interface AudioVisualizerAdvancedProps {
  mediaElement: HTMLMediaElement | null;
  isPlaying: boolean;
  type: 'spectrum' | 'vumeter' | 'waveform' | 'circular';
  config: VisualizerConfig;
}

export function AudioVisualizerAdvanced({ 
  mediaElement, 
  isPlaying, 
  type,
  config 
}: AudioVisualizerAdvancedProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const filtersRef = useRef<BiquadFilterNode[] | null>(null);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    if (!mediaElement || !canvasRef.current) return;

    // Initialize Audio Context
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext();
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = type === 'waveform' ? 2048 : 512;
      analyserRef.current.smoothingTimeConstant = 0.8;
      
      try {
        sourceRef.current = audioContextRef.current.createMediaElementSource(mediaElement);

        // Create 10-band peaking filters if not already created
        const freqs = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
        filtersRef.current = freqs.map((f, i) => {
          const filter = audioContextRef.current!.createBiquadFilter();
          filter.type = 'peaking';
          filter.frequency.value = f;
          filter.Q.value = 1;
          // default gain 0 (will be updated from config below)
          filter.gain.value = config.eqGains?.[i] ?? 0;
          return filter;
        });

        // Connect source -> filters... -> analyser -> destination
        if (filtersRef.current.length > 0) {
          sourceRef.current.connect(filtersRef.current[0]);
          for (let i = 0; i < filtersRef.current.length - 1; i++) {
            filtersRef.current[i].connect(filtersRef.current[i + 1]);
          }
          filtersRef.current[filtersRef.current.length - 1].connect(analyserRef.current);
        } else {
          sourceRef.current.connect(analyserRef.current);
        }

        analyserRef.current.connect(audioContextRef.current.destination);
      } catch (error) {
        console.error('Error creating audio source:', error);
      }
    }

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx || !analyserRef.current) return;

    const analyser = analyserRef.current;

    // Helper function to create color gradient
    const createColorGradient = (ctx: CanvasRenderingContext2D, height: number, intensity: number) => {
      const gradient = ctx.createLinearGradient(0, height, 0, 0);
      
      if (intensity > 0.7) {
        gradient.addColorStop(0, config.accentColor);
        gradient.addColorStop(0.5, config.secondaryColor);
        gradient.addColorStop(1, config.primaryColor);
      } else if (intensity > 0.4) {
        gradient.addColorStop(0, config.secondaryColor);
        gradient.addColorStop(1, config.primaryColor);
      } else {
        gradient.addColorStop(0, config.primaryColor);
        gradient.addColorStop(1, config.primaryColor + '88');
      }
      
      return gradient;
    };

    const drawSpectrum = () => {
      if (!ctx || !analyser) return;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      
      const draw = () => {
        animationRef.current = requestAnimationFrame(draw);

        analyser.getByteFrequencyData(dataArray);

        const width = canvas.width;
        const height = canvas.height;

        // Clear canvas with gradient background
        const bgGradient = ctx.createLinearGradient(0, height, 0, 0);
        bgGradient.addColorStop(0, 'rgba(0, 0, 0, 0.9)');
        bgGradient.addColorStop(1, 'rgba(20, 0, 40, 0.9)');
        ctx.fillStyle = bgGradient;
        ctx.fillRect(0, 0, width, height);

        const barCount = config.barCount;
        const barWidth = width / barCount;
        const spacing = 2;

        for (let i = 0; i < barCount; i++) {
          const dataIndex = Math.floor((i * bufferLength) / barCount);
          const rawHeight = (dataArray[dataIndex] / 255) * height * config.sensitivity;
          const barHeight = Math.min(rawHeight, height);

          const intensity = barHeight / height;
          const barGradient = createColorGradient(ctx, height, intensity);

          ctx.fillStyle = barGradient;
          ctx.fillRect(
            i * barWidth + spacing / 2,
            height - barHeight,
            barWidth - spacing,
            barHeight
          );

          // Add glow effect
          ctx.shadowBlur = 15;
          ctx.shadowColor = config.accentColor;
          ctx.fillRect(
            i * barWidth + spacing / 2,
            height - barHeight,
            barWidth - spacing,
            barHeight
          );
          ctx.shadowBlur = 0;
        }

        // Draw frequency labels
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = '10px monospace';
        ctx.fillText('LOW', 10, height - 5);
        ctx.fillText('MID', width / 2 - 15, height - 5);
        ctx.fillText('HIGH', width - 40, height - 5);
      };

      draw();
    };

    const drawWaveform = () => {
      if (!ctx || !analyser) return;

      const bufferLength = analyser.fftSize;
      const dataArray = new Uint8Array(bufferLength);

      const draw = () => {
        animationRef.current = requestAnimationFrame(draw);

        analyser.getByteTimeDomainData(dataArray);

        const width = canvas.width;
        const height = canvas.height;

        // Clear canvas
        ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
        ctx.fillRect(0, 0, width, height);

        // Draw waveform
        ctx.lineWidth = 2;
        const gradient = ctx.createLinearGradient(0, 0, width, 0);
        gradient.addColorStop(0, config.primaryColor);
        gradient.addColorStop(0.5, config.secondaryColor);
        gradient.addColorStop(1, config.accentColor);
        ctx.strokeStyle = gradient;
        ctx.shadowBlur = 10;
        ctx.shadowColor = config.accentColor;

        ctx.beginPath();

        const sliceWidth = width / bufferLength;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const v = (dataArray[i] / 128.0) - 1;
          const y = (v * (height / 2) * config.sensitivity) + (height / 2);

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }

          x += sliceWidth;
        }

        ctx.stroke();
        ctx.shadowBlur = 0;

        // Add center line
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.stroke();

        // Add labels
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = '10px monospace';
        ctx.fillText('WAVEFORM', 10, 20);
      };

      draw();
    };

    const drawCircular = () => {
      if (!ctx || !analyser) return;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const draw = () => {
        animationRef.current = requestAnimationFrame(draw);

        analyser.getByteFrequencyData(dataArray);

        const width = canvas.width;
        const height = canvas.height;
        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) * 0.3;

        // Clear canvas
        const bgGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius * 2);
        bgGradient.addColorStop(0, 'rgba(20, 0, 40, 0.9)');
        bgGradient.addColorStop(1, 'rgba(0, 0, 0, 0.9)');
        ctx.fillStyle = bgGradient;
        ctx.fillRect(0, 0, width, height);

        const barCount = config.barCount;
        const angleStep = (Math.PI * 2) / barCount;

        for (let i = 0; i < barCount; i++) {
          const dataIndex = Math.floor((i * bufferLength) / barCount);
          const rawBarHeight = (dataArray[dataIndex] / 255) * radius * config.sensitivity;
          const barHeight = Math.min(rawBarHeight, radius);

          const angle = i * angleStep - Math.PI / 2;

          const x1 = centerX + Math.cos(angle) * radius;
          const y1 = centerY + Math.sin(angle) * radius;
          const x2 = centerX + Math.cos(angle) * (radius + barHeight);
          const y2 = centerY + Math.sin(angle) * (radius + barHeight);

          const intensity = barHeight / radius;
          
          let color;
          if (intensity > 0.7) {
            color = config.accentColor;
          } else if (intensity > 0.4) {
            color = config.secondaryColor;
          } else {
            color = config.primaryColor;
          }

          ctx.strokeStyle = color;
          ctx.lineWidth = (width / barCount) * 0.8;
          ctx.shadowBlur = 10;
          ctx.shadowColor = color;

          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }

        ctx.shadowBlur = 0;

        // Draw center circle
        const centerGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius * 0.8);
        centerGradient.addColorStop(0, config.primaryColor + '40');
        centerGradient.addColorStop(1, 'rgba(0, 0, 0, 0.5)');
        ctx.fillStyle = centerGradient;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius * 0.8, 0, Math.PI * 2);
        ctx.fill();

        // Add outer circle
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();

        // Add label
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('CIRCULAR', centerX, centerY);
      };

      draw();
    };

    const drawVUMeter = () => {
      if (!ctx || !analyser) return;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const draw = () => {
        animationRef.current = requestAnimationFrame(draw);

        analyser.getByteTimeDomainData(dataArray);

        // Calculate average volume
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          const value = Math.abs(dataArray[i] - 128);
          sum += value;
        }
        const average = sum / bufferLength;
        const normalizedVolume = (average / 128) * 100 * config.sensitivity;

        const width = canvas.width;
        const height = canvas.height;

        // Clear canvas
        ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
        ctx.fillRect(0, 0, width, height);

        // Draw VU meter background
        const meterWidth = width * 0.8;
        const meterHeight = height * 0.6;
        const meterX = (width - meterWidth) / 2;
        const meterY = (height - meterHeight) / 2;

        // Background
        ctx.fillStyle = 'rgba(40, 40, 60, 0.8)';
        ctx.fillRect(meterX, meterY, meterWidth, meterHeight);

        // Draw segments
        const segmentCount = 20;
        const segmentWidth = meterWidth / segmentCount;

        for (let i = 0; i < segmentCount; i++) {
          const segmentPercent = ((i + 1) / segmentCount) * 100;
          
          if (normalizedVolume >= segmentPercent) {
            let color;
            if (i < segmentCount * 0.6) {
              color = config.secondaryColor;
            } else if (i < segmentCount * 0.85) {
              color = config.accentColor;
            } else {
              color = '#ff0040';
            }

            ctx.fillStyle = color;
            ctx.fillRect(
              meterX + i * segmentWidth + 2,
              meterY + 5,
              segmentWidth - 4,
              meterHeight - 10
            );

            ctx.shadowBlur = 8;
            ctx.shadowColor = color;
            ctx.fillRect(
              meterX + i * segmentWidth + 2,
              meterY + 5,
              segmentWidth - 4,
              meterHeight - 10
            );
            ctx.shadowBlur = 0;
          } else {
            ctx.fillStyle = 'rgba(80, 80, 100, 0.3)';
            ctx.fillRect(
              meterX + i * segmentWidth + 2,
              meterY + 5,
              segmentWidth - 4,
              meterHeight - 10
            );
          }
        }

        // Draw level markers
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.font = '11px monospace';
        ctx.fillText('-40', meterX - 25, meterY + meterHeight / 2 + 4);
        ctx.fillText('-20', meterX + meterWidth * 0.3, meterY - 10);
        ctx.fillText('-10', meterX + meterWidth * 0.5, meterY - 10);
        ctx.fillText('-5', meterX + meterWidth * 0.7, meterY - 10);
        ctx.fillText('0', meterX + meterWidth * 0.85, meterY - 10);
        ctx.fillText('+3', meterX + meterWidth - 10, meterY - 10);

        // Draw dB value
        const dB = (20 * Math.log10(normalizedVolume / 100)).toFixed(1);
        ctx.font = 'bold 16px monospace';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText(`${dB} dB`, width / 2, height - 15);

        // Draw peak indicator
        if (normalizedVolume > 85) {
          ctx.fillStyle = '#ff0040';
          ctx.fillText('PEAK', width / 2, 20);
        }
      };

      draw();
    };

    // Choose visualization based on type
    if (type === 'spectrum') {
      drawSpectrum();
    } else if (type === 'waveform') {
      drawWaveform();
    } else if (type === 'circular') {
      drawCircular();
    } else {
      drawVUMeter();
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [mediaElement, type, config]);

  // Update EQ gains when config changes
  useEffect(() => {
    if (filtersRef.current && config.eqGains) {
      for (let i = 0; i < filtersRef.current.length; i++) {
        const g = config.eqGains[i] ?? 0;
        filtersRef.current[i].gain.setTargetAtTime(g, audioContextRef.current?.currentTime ?? 0, 0.01);
      }
    }
  }, [config.eqGains]);

  // Resume audio context on user interaction
  useEffect(() => {
    if (isPlaying && audioContextRef.current?.state === 'suspended') {
      audioContextRef.current.resume();
    }
  }, [isPlaying]);

  return (
    <canvas
      ref={canvasRef}
      width={800}
      height={200}
      className="w-full h-full rounded-lg"
    />
  );
}
