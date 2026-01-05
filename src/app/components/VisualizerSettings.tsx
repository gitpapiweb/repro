import { Settings } from 'lucide-react';
import { useState } from 'react';

export interface VisualizerConfig {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  sensitivity: number;
  barCount: number;
  eqGains: number[]; // 10-band EQ gains in dB
}
 

interface VisualizerSettingsProps {
  config: VisualizerConfig;
  onConfigChange: (config: VisualizerConfig) => void;
}

export function VisualizerSettings({ config, onConfigChange }: VisualizerSettingsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'colors' | 'eq'>('colors');

  const colorPresets = [
    { name: 'Classic', primary: '#4400ff', secondary: '#00ff88', accent: '#ff0040' },
    { name: 'Fire', primary: '#ff0040', secondary: '#ff6b00', accent: '#ffd700' },
    { name: 'Ocean', primary: '#0088ff', secondary: '#00ccff', accent: '#00ff88' },
    { name: 'Sunset', primary: '#ff6b00', secondary: '#ff0077', accent: '#ffaa00' },
    { name: 'Neon', primary: '#00ff00', secondary: '#ff00ff', accent: '#00ffff' },
    { name: 'Purple', primary: '#6600cc', secondary: '#aa00ff', accent: '#ff00ff' },
  ];

  const handleColorPreset = (preset: typeof colorPresets[0]) => {
    onConfigChange({
      ...config,
      primaryColor: preset.primary,
      secondaryColor: preset.secondary,
      accentColor: preset.accent,
    });
  };

  const eqFrequencies = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];

  const eqPresets: Record<string, number[]> = {
    Flat: Array(10).fill(0),
    Rock: [4, 3, 2, 0, -1, -2, -1, 1, 3, 4],
    Pop: [3, 2, 1, 0, -1, -1, 1, 2, 3, 3],
    Classic: [0, 0, -1, -2, 0, 2, 3, 2, 1, 0],
    Jazz: [2, 1, 0, -1, 0, 1, 2, 2, 1, 1],
  };

  const applyEqPreset = (name: string) => {
    const preset = eqPresets[name];
    if (preset) onConfigChange({ ...config, eqGains: preset });
  };

  const updateEqGain = (index: number, value: number) => {
    const next = [...(config.eqGains || Array(10).fill(0))];
    next[index] = value;
    onConfigChange({ ...config, eqGains: next });
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
        title="Visualizer Settings"
      >
        <Settings className="w-5 h-5 text-white" />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-2 w-96 max-h-screen bg-gray-900 rounded-lg shadow-2xl border border-white/10 z-50 p-4 overflow-y-auto">
            <h3 className="text-white mb-4">Visualizer Settings</h3>

            <div className="mb-4 flex gap-2">
              <button
                onClick={() => setActiveTab('colors')}
                className={`px-3 py-1 rounded text-xs transition-colors ${
                  activeTab === 'colors' ? 'bg-white text-purple-600' : 'bg-white/10 text-white'
                }`}
              >
                Colors
              </button>
              <button
                onClick={() => setActiveTab('eq')}
                className={`px-3 py-1 rounded text-xs transition-colors ${
                  activeTab === 'eq' ? 'bg-white text-purple-600' : 'bg-white/10 text-white'
                }`}
              >
                EQ
              </button>
            </div>

            {activeTab === 'colors' && (
              <div>
                <div className="mb-4">
                  <label className="text-white/80 text-sm mb-2 block">Color Presets</label>
                  <div className="grid grid-cols-3 gap-2">
                    {colorPresets.map((preset) => (
                      <button
                        key={preset.name}
                        onClick={() => handleColorPreset(preset)}
                        className="p-2 rounded bg-gray-800 hover:bg-gray-700 transition-colors text-white text-xs"
                      >
                        <div className="flex gap-1 mb-1">
                          <div className="w-4 h-4 rounded" style={{ backgroundColor: preset.primary }} />
                          <div className="w-4 h-4 rounded" style={{ backgroundColor: preset.secondary }} />
                          <div className="w-4 h-4 rounded" style={{ backgroundColor: preset.accent }} />
                        </div>
                        {preset.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mb-4">
                  <label className="text-white/80 text-sm mb-2 block">Custom Colors</label>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.primaryColor}
                        onChange={(e) => onConfigChange({ ...config, primaryColor: e.target.value })}
                        className="w-10 h-10 rounded cursor-pointer bg-transparent border border-white/20"
                      />
                      <span className="text-white/60 text-xs flex-1">Primary (Low)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.secondaryColor}
                        onChange={(e) => onConfigChange({ ...config, secondaryColor: e.target.value })}
                        className="w-10 h-10 rounded cursor-pointer bg-transparent border border-white/20"
                      />
                      <span className="text-white/60 text-xs flex-1">Secondary (Mid)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.accentColor}
                        onChange={(e) => onConfigChange({ ...config, accentColor: e.target.value })}
                        className="w-10 h-10 rounded cursor-pointer bg-transparent border border-white/20"
                      />
                      <span className="text-white/60 text-xs flex-1">Accent (High)</span>
                    </div>
                  </div>
                </div>

                <div className="mb-4">
                  <label className="text-white/80 text-sm mb-2 block">Sensitivity: {config.sensitivity}x</label>
                  <input
                    type="range"
                    min="0.5"
                    max="3"
                    step="0.1"
                    value={config.sensitivity}
                    onChange={(e) => onConfigChange({ ...config, sensitivity: parseFloat(e.target.value) })}
                    className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                <div className="mb-4">
                  <label className="text-white/80 text-sm mb-2 block">Bar Count: {config.barCount}</label>
                  <input
                    type="range"
                    min="32"
                    max="128"
                    step="8"
                    value={config.barCount}
                    onChange={(e) => onConfigChange({ ...config, barCount: parseInt(e.target.value) })}
                    className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              </div>
            )}

            {activeTab === 'eq' && (
              <div className="mb-4">
                <label className="text-white/80 text-sm mb-2 block">Graphic EQ (10 bands)</label>

                <div className="flex items-end gap-1 overflow-x-auto px-1 py-4">
                  {eqFrequencies.map((f, i) => (
                    <div key={f} className="flex flex-col items-center text-white/80 text-xs" style={{ width: 24 }}>
                      <input
                        type="range"
                        min={-12}
                        max={12}
                        step={0.5}
                        value={config.eqGains?.[i] ?? 0}
                        onChange={(e) => updateEqGain(i, parseFloat(e.target.value))}
                        className="h-32 rotate-[-90deg] w-6 appearance-none"
                      />
                      <div className="mt-1 text-[9px] whitespace-nowrap">{f}Hz</div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  {Object.keys(eqPresets).map((name) => (
                    <button
                      key={name}
                      onClick={() => applyEqPreset(name)}
                      className="p-2 rounded bg-gray-800 hover:bg-gray-700 transition-colors text-white text-xs"
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={() => setIsOpen(false)}
              className="w-full py-2 bg-purple-600 hover:bg-purple-700 rounded text-white text-sm transition-colors"
            >
              Done
            </button>
          </div>
        </>
      )}
    </div>
  );
}

