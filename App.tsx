import React, { useState, useMemo, useEffect } from 'react';
import { Play, Pause, RotateCcw, Activity, AlertTriangle, CheckCircle, Sliders } from 'lucide-react';
import { MATERIALS, DEFAULT_DESIGN } from './constants';
import { SpringFEASolver } from './utils/physics';
import Spring3D from './components/Spring3D';
import { ConvergenceChart } from './components/AnalysisCharts';

const App = () => {
  // State
  const [materialIndex, setMaterialIndex] = useState(0);
  const [design, setDesign] = useState(DEFAULT_DESIGN);
  const [compression, setCompression] = useState(20);
  const [meshDensity, setMeshDensity] = useState(40);
  const [isAnimating, setIsAnimating] = useState(false);

  // Simulation
  const solver = useMemo(() => {
    return new SpringFEASolver(design, MATERIALS[materialIndex], meshDensity);
  }, [design, materialIndex, meshDensity]);

  const result = useMemo(() => {
    return solver.solve(compression);
  }, [solver, compression]);

  // Convergence Data (Simulated for Demo)
  const convergenceData = useMemo(() => {
    const densities = [10, 20, 40, 60, 80];
    return densities.map(d => {
        const s = new SpringFEASolver(design, MATERIALS[materialIndex], d);
        const r = s.solve(compression);
        return { meshDensity: d, maxStress: r.max_eq_stress };
    });
  }, [design, materialIndex, compression]);

  // Animation Loop
  useEffect(() => {
    let animationFrame: number;
    if (isAnimating) {
      const animate = () => {
        setCompression(prev => {
           const next = prev + 1;
           if (next > result.max_allowable_compression) return 0;
           return next;
        });
        animationFrame = requestAnimationFrame(animate);
      };
      animationFrame = requestAnimationFrame(animate);
    }
    return () => cancelAnimationFrame(animationFrame);
  }, [isAnimating, result.max_allowable_compression]);

  // Handlers
  const handleDesignChange = (key: keyof typeof design, value: number) => {
    setDesign(prev => ({ ...prev, [key]: value }));
  };

  const statusColor = result.max_eq_stress > result.yield_strength 
    ? "text-red-600 bg-red-50 border-red-200" 
    : result.danger_count > 0 
        ? "text-orange-600 bg-orange-50 border-orange-200" 
        : "text-green-600 bg-green-50 border-green-200";

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row font-sans text-slate-800">
      
      {/* SIDEBAR */}
      <aside className="w-full md:w-96 bg-white border-r border-slate-200 flex-shrink-0 flex flex-col h-screen overflow-y-auto z-20 shadow-xl">
        <div className="p-6 border-b border-slate-100 bg-slate-900 text-white">
          <div className="flex items-center gap-2 mb-1">
             <Activity className="w-5 h-5 text-blue-400" />
             <h1 className="text-xl font-bold tracking-tight">SpringFEA <span className="text-blue-400 font-light">Pro</span></h1>
          </div>
          <p className="text-xs text-slate-400">Industrial Finite Element Simulator</p>
        </div>

        <div className="p-6 space-y-8 flex-1">
            
            {/* Material Section */}
            <section>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
                    <Sliders className="w-4 h-4" /> Material
                </h2>
                <div className="space-y-3">
                    <label className="block text-sm font-medium text-slate-700">Select Material</label>
                    <select 
                        className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5"
                        value={materialIndex}
                        onChange={(e) => setMaterialIndex(Number(e.target.value))}
                    >
                        {MATERIALS.map((m, i) => (
                            <option key={i} value={i}>{m.name}</option>
                        ))}
                    </select>
                    
                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-500 bg-slate-50 p-3 rounded border border-slate-100">
                        <div>S_ut: <span className="font-mono text-slate-900">{MATERIALS[materialIndex].S_ut}</span> MPa</div>
                        <div>E: <span className="font-mono text-slate-900">{MATERIALS[materialIndex].E / 1000}</span> GPa</div>
                    </div>
                </div>
            </section>

            {/* Geometry Section */}
            <section>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">Geometry</h2>
                <div className="space-y-5">
                    
                    <div>
                        <div className="flex justify-between mb-1">
                            <label className="text-sm font-medium text-slate-700">Wire Diameter (d)</label>
                            <span className="text-sm font-mono text-blue-600">{design.d.toFixed(1)} mm</span>
                        </div>
                        <input type="range" min="0.5" max="30" step="0.1" value={design.d} 
                            onChange={(e) => handleDesignChange('d', parseFloat(e.target.value))}
                            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600" />
                    </div>

                    <div>
                        <div className="flex justify-between mb-1">
                            <label className="text-sm font-medium text-slate-700">Mean Diameter (D)</label>
                            <span className="text-sm font-mono text-blue-600">{design.D.toFixed(1)} mm</span>
                        </div>
                        <input type="range" min={design.d * 3} max="300" step="1" value={design.D} 
                             onChange={(e) => handleDesignChange('D', parseFloat(e.target.value))}
                            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600" />
                    </div>

                    <div>
                        <div className="flex justify-between mb-1">
                            <label className="text-sm font-medium text-slate-700">Active Coils (N)</label>
                            <span className="text-sm font-mono text-blue-600">{design.N}</span>
                        </div>
                        <input type="range" min="3" max="50" step="1" value={design.N} 
                             onChange={(e) => handleDesignChange('N', parseFloat(e.target.value))}
                            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600" />
                    </div>

                    <div>
                        <div className="flex justify-between mb-1">
                            <label className="text-sm font-medium text-slate-700">Pitch</label>
                            <span className="text-sm font-mono text-blue-600">{design.pitch.toFixed(1)} mm</span>
                        </div>
                        <input type="range" min={design.d} max={design.d * 3} step="0.1" value={design.pitch} 
                             onChange={(e) => handleDesignChange('pitch', parseFloat(e.target.value))}
                            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600" />
                    </div>

                    <div>
                        <div className="flex justify-between mb-1">
                            <label className="text-sm font-medium text-slate-700">Mesh Density</label>
                            <span className="text-sm font-mono text-slate-500">{meshDensity} / coil</span>
                        </div>
                        <input type="range" min="10" max="80" step="10" value={meshDensity} 
                             onChange={(e) => setMeshDensity(parseInt(e.target.value))}
                            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-500" />
                    </div>
                </div>
            </section>

             {/* Simulation Control */}
             <section className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                <h2 className="text-xs font-bold uppercase tracking-wider text-blue-800 mb-4">Simulation Load</h2>
                
                <div className="mb-4">
                    <div className="flex justify-between mb-1">
                        <label className="text-sm font-medium text-blue-900">Compression</label>
                        <span className="text-sm font-mono text-blue-700">{compression.toFixed(1)} mm</span>
                    </div>
                    <input type="range" min="0" max={result.max_allowable_compression} step="0.5" value={compression} 
                            onChange={(e) => setCompression(parseFloat(e.target.value))}
                        className="w-full h-2 bg-blue-200 rounded-lg appearance-none cursor-pointer accent-blue-600" />
                     <div className="flex justify-between text-xs text-blue-400 mt-1">
                        <span>0mm</span>
                        <span>Max: {result.max_allowable_compression.toFixed(1)}mm</span>
                     </div>
                </div>

                <div className="flex gap-2">
                    <button 
                        onClick={() => setIsAnimating(!isAnimating)}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${isAnimating ? 'bg-red-100 text-red-700 hover:bg-red-200' : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'}`}
                    >
                        {isAnimating ? <><Pause className="w-4 h-4"/> Stop</> : <><Play className="w-4 h-4"/> Animate</>}
                    </button>
                    <button 
                        onClick={() => { setIsAnimating(false); setCompression(0); }}
                        className="p-2 bg-white border border-blue-200 text-blue-600 rounded-lg hover:bg-blue-50"
                    >
                        <RotateCcw className="w-4 h-4" />
                    </button>
                </div>
            </section>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        
        {/* Top Stats Bar */}
        <div className="h-20 bg-white border-b border-slate-200 flex items-center px-6 gap-8 overflow-x-auto whitespace-nowrap scrollbar-hide">
            <div className="flex flex-col">
                <span className="text-xs text-slate-400 uppercase font-semibold">Spring Rate</span>
                <span className="text-lg font-mono font-bold text-slate-800">{result.k.toFixed(2)} <span className="text-xs font-sans text-slate-500">N/mm</span></span>
            </div>
             <div className="w-px h-8 bg-slate-100"></div>
             <div className="flex flex-col">
                <span className="text-xs text-slate-400 uppercase font-semibold">Max Force</span>
                <span className="text-lg font-mono font-bold text-slate-800">{result.max_force.toFixed(1)} <span className="text-xs font-sans text-slate-500">N</span></span>
            </div>
             <div className="w-px h-8 bg-slate-100"></div>
             <div className="flex flex-col">
                <span className="text-xs text-slate-400 uppercase font-semibold">Max Stress</span>
                <span className={`text-lg font-mono font-bold ${result.max_eq_stress > result.yield_strength ? 'text-red-600' : 'text-slate-800'}`}>
                    {result.max_eq_stress.toFixed(1)} <span className="text-xs font-sans text-slate-500">MPa</span>
                </span>
            </div>
             <div className="w-px h-8 bg-slate-100"></div>
             <div className="flex flex-col">
                <span className="text-xs text-slate-400 uppercase font-semibold">Safety Factor</span>
                <span className="text-lg font-mono font-bold text-slate-800">
                    {result.cells.length > 0 ? Math.min(...result.cells.map(c => c.safety_factor)).toFixed(2) : '-'}
                </span>
            </div>
        </div>

        {/* 3D Viewport */}
        <div className="flex-1 bg-slate-100 relative">
            <Spring3D 
                cells={result.cells} 
                d={design.d} 
                maxStress={Math.max(result.max_eq_stress, result.yield_strength * 1.1)} // Ensure visualization scale fits
                yieldStrength={result.yield_strength}
                solidHeight={result.solid_height}
            />
            
            {/* Overlay Status Badge */}
            <div className={`absolute top-6 left-6 px-4 py-2 rounded-full border shadow-sm flex items-center gap-2 ${statusColor}`}>
                {result.max_eq_stress > result.yield_strength ? <AlertTriangle className="w-5 h-5"/> : <CheckCircle className="w-5 h-5"/>}
                <span className="font-semibold text-sm">
                    {result.max_eq_stress > result.yield_strength ? 'Yield Strength Exceeded' : result.danger_count > 0 ? 'Warning: Danger Zones' : 'Safe Operation'}
                </span>
            </div>
        </div>

        {/* Bottom Panel (Charts) */}
        <div className="h-72 bg-white border-t border-slate-200 p-6 flex gap-6 overflow-x-auto">
            <div className="flex-1 min-w-[400px]">
                <ConvergenceChart data={convergenceData} currentStress={result.max_eq_stress} />
            </div>
            <div className="w-80 flex-shrink-0 bg-slate-50 rounded-lg border border-slate-200 p-4 shadow-sm">
                <h3 className="text-sm font-semibold text-slate-700 mb-3">Analysis Report</h3>
                <ul className="space-y-2 text-sm text-slate-600">
                    <li className="flex justify-between">
                        <span>Total Elements:</span>
                        <span className="font-mono">{result.cells.length}</span>
                    </li>
                    <li className="flex justify-between">
                        <span>Avg Torsion:</span>
                        <span className="font-mono">{result.avg_torsion.toFixed(1)} MPa</span>
                    </li>
                    <li className="flex justify-between">
                        <span>Avg Bending:</span>
                        <span className="font-mono">{result.avg_bending.toFixed(1)} MPa</span>
                    </li>
                    <li className="flex justify-between pt-2 border-t border-slate-200 mt-2">
                        <span className="font-semibold">Danger Elements:</span>
                        <span className={`font-mono font-bold ${result.danger_count > 0 ? 'text-red-600' : 'text-green-600'}`}>
                            {result.danger_count}
                        </span>
                    </li>
                </ul>
            </div>
        </div>

      </main>
    </div>
  );
};

export default App;
