import { useEffect, useRef } from 'react';

interface AudioVisualizerProps {
  mediaElement: HTMLMediaElement | null;
  isPlaying: boolean;
  type: 'spectrum' | 'vumeter';
}

export function AudioVisualizer({ mediaElement, isPlaying, type }: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    if (!mediaElement || !canvasRef.current) return;

    // Initialize Audio Context
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext();
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = type === 'spectrum' ? 256 : 2048;
      
      try {
        sourceRef.current = audioContextRef.current.createMediaElementSource(mediaElement);
        sourceRef.current.connect(analyserRef.current);
        analyserRef.current.connect(audioContextRef.current.destination);
      } catch (error) {
        console.error('Error creating audio source:', error);
      }
    }

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx || !analyserRef.current) return;

    const analyser = analyserRef.current;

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
        const gradient = ctx.createLinearGradient(0, height, 0, 0);
        gradient.addColorStop(0, 'rgba(0, 0, 0, 0.9)');
        gradient.addColorStop(1, 'rgba(20, 0, 40, 0.9)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);

        const barCount = 64;
        const barWidth = width / barCount;
        const spacing = 2;

        for (let i = 0; i < barCount; i++) {
          const dataIndex = Math.floor((i * bufferLength) / barCount);
          const barHeight = (dataArray[dataIndex] / 255) * height;

          // Create gradient for each bar
          const barGradient = ctx.createLinearGradient(0, height - barHeight, 0, height);
          
          if (barHeight > height * 0.7) {
            barGradient.addColorStop(0, '#ff0040');
            barGradient.addColorStop(0.5, '#ff6b00');
            barGradient.addColorStop(1, '#ffd700');
          } else if (barHeight > height * 0.4) {
            barGradient.addColorStop(0, '#00ff88');
            barGradient.addColorStop(0.5, '#00ccff');
            barGradient.addColorStop(1, '#0088ff');
          } else {
            barGradient.addColorStop(0, '#4400ff');
            barGradient.addColorStop(0.5, '#6600cc');
            barGradient.addColorStop(1, '#8800ff');
          }

          ctx.fillStyle = barGradient;
          ctx.fillRect(
            i * barWidth + spacing / 2,
            height - barHeight,
            barWidth - spacing,
            barHeight
          );

          // Add glow effect
          ctx.shadowBlur = 10;
          ctx.shadowColor = barGradient;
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
        const normalizedVolume = (average / 128) * 100;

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
            // Color based on level
            if (i < segmentCount * 0.6) {
              ctx.fillStyle = '#00ff88'; // Green
            } else if (i < segmentCount * 0.85) {
              ctx.fillStyle = '#ffcc00'; // Yellow
            } else {
              ctx.fillStyle = '#ff0040'; // Red
            }

            ctx.fillRect(
              meterX + i * segmentWidth + 2,
              meterY + 5,
              segmentWidth - 4,
              meterHeight - 10
            );

            // Add glow
            ctx.shadowBlur = 8;
            ctx.shadowColor = ctx.fillStyle;
            ctx.fillRect(
              meterX + i * segmentWidth + 2,
              meterY + 5,
              segmentWidth - 4,
              meterHeight - 10
            );
            ctx.shadowBlur = 0;
          } else {
            // Draw empty segment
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
        ctx.fillText(`${dB} dB`, width / 2 - 30, height - 15);

        // Draw peak indicator
        if (normalizedVolume > 85) {
          ctx.fillStyle = '#ff0040';
          ctx.fillText('PEAK', width / 2 - 25, 20);
        }
      };

      draw();
    };

    if (type === 'spectrum') {
      drawSpectrum();
    } else {
      drawVUMeter();
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [mediaElement, type]);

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
