import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, PerspectiveCamera, Center, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { FEACell } from '../types';

// Helper to map stress to color (Blue -> Green -> Red)
const getStressColor = (stress: number, maxStress: number, yieldStrength: number) => {
  const normalized = Math.min(stress / (maxStress || 1), 1.0);
  
  // Custom heatmap logic
  const color = new THREE.Color();
  if (stress > yieldStrength) {
     // Danger zone - flashing or distinct color? Let's go Deep Red/Black
     color.setHSL(0.0, 1.0, 0.4); 
  } else {
    // Blue (0.6) to Red (0.0)
    color.setHSL(0.6 * (1.0 - normalized), 1.0, 0.5);
  }
  return color;
};

interface SpringMeshProps {
  cells: FEACell[];
  d: number; // Wire diameter
  maxStress: number;
  yieldStrength: number;
}

const SpringMesh: React.FC<SpringMeshProps> = ({ cells, d, maxStress, yieldStrength }) => {
  const meshRef = useRef<THREE.Mesh>(null);

  // Generate geometry data
  const { path, colors } = useMemo(() => {
    if (cells.length === 0) return { path: new THREE.CatmullRomCurve3([]), colors: new Float32Array(0) };

    const points = cells.map(c => new THREE.Vector3(c.x, c.z, c.y)); // Swap Y/Z for ThreeJS up-axis
    const curve = new THREE.CatmullRomCurve3(points);
    
    // We need to generate colors for the vertices of the tube
    // TubeGeometry has (tubularSegments + 1) * (radialSegments + 1) vertices
    // We will approximate by mapping cell stress to segment colors
    
    const colorArray: number[] = [];
    
    // For TubeGeometry, colors are per vertex.
    // We'll iterate segments matching cells
    cells.forEach((cell) => {
        const c = getStressColor(cell.eq_stress, maxStress, yieldStrength);
        // Each segment has `radialSegments + 1` vertices.
        // We'll simplisticly push the same color for the segment
        // Note: TubeGeometry vertex generation is complex to map 1:1 perfectly without a custom shader
        // but passing colors to 'vertexColors' attribute on a highly tesselated tube works reasonably well
        // if we match the number of points.
        
        // However, standard TubeGeometry interpolates. 
        // Let's just create a dense set of colors matching the points
        colorArray.push(c.r, c.g, c.b);
    });

    return { path: curve, colors: new Float32Array(colorArray) };
  }, [cells, d, maxStress, yieldStrength]);

  // Create geometry
  // tubularSegments should match cell count roughly for color mapping to align
  const tubularSegments = cells.length;
  const radialSegments = 12; // Smooth wire

  // Construct geometry manually to apply colors
  const geometry = useMemo(() => {
      const geo = new THREE.TubeGeometry(path, tubularSegments, d / 2, radialSegments, false);
      
      const count = geo.attributes.position.count;
      const colorAttribute = new Float32Array(count * 3);
      
      // Map colors to vertices
      for (let i = 0; i <= tubularSegments; i++) {
          // Get color for this segment (clamp to last cell for the final ring)
          const cellIndex = Math.min(i, cells.length - 1);
          // Standard ThreeJS TubeGeometry logic: vertices are generated ring by ring
          const c = getStressColor(cells[cellIndex].eq_stress, maxStress, yieldStrength);
          
          for (let j = 0; j <= radialSegments; j++) {
             const idx = (i * (radialSegments + 1) + j) * 3;
             colorAttribute[idx] = c.r;
             colorAttribute[idx + 1] = c.g;
             colorAttribute[idx + 2] = c.b;
          }
      }
      
      geo.setAttribute('color', new THREE.BufferAttribute(colorAttribute, 3));
      return geo;
  }, [path, tubularSegments, radialSegments, d, cells, maxStress, yieldStrength]);


  return (
    <mesh ref={meshRef} geometry={geometry}>
      <meshStandardMaterial vertexColors roughness={0.4} metalness={0.7} />
    </mesh>
  );
};

interface SceneProps {
  cells: FEACell[];
  d: number;
  maxStress: number;
  yieldStrength: number;
  solidHeight: number;
}

const Scene: React.FC<SceneProps> = ({ cells, d, maxStress, yieldStrength, solidHeight }) => {
    return (
        <>
            <PerspectiveCamera makeDefault position={[100, 100, 100]} fov={45} />
            <OrbitControls enablePan={true} enableZoom={true} enableRotate={true} minDistance={50} maxDistance={500} />
            
            <ambientLight intensity={0.5} />
            <spotLight position={[50, 50, 50]} angle={0.3} penumbra={1} intensity={1000} castShadow />
            <pointLight position={[-50, 50, -50]} intensity={500} />
            <Environment preset="city" />

            <Center top>
                <SpringMesh cells={cells} d={d} maxStress={maxStress} yieldStrength={yieldStrength} />
            </Center>
            
            <ContactShadows position={[0, -0.1, 0]} opacity={0.4} scale={200} blur={2} far={100} />
            <gridHelper args={[300, 20, 0xdddddd, 0xeeeeee]} position={[0, -0.1, 0]} />
        </>
    )
}

interface Spring3DProps {
  cells: FEACell[];
  d: number;
  maxStress: number;
  yieldStrength: number;
  solidHeight: number;
}

const Spring3D: React.FC<Spring3DProps> = (props) => {
  return (
    <div className="w-full h-full bg-slate-50 rounded-xl overflow-hidden shadow-inner border border-slate-200 relative">
        <div className="absolute top-4 right-4 z-10 bg-white/90 p-3 rounded-lg shadow-sm backdrop-blur-sm border border-slate-200">
            <h4 className="text-xs font-bold text-slate-500 uppercase mb-2">Stress Map (MPa)</h4>
            <div className="flex items-center gap-2">
                <div className="h-32 w-4 rounded-full bg-gradient-to-t from-blue-600 via-green-500 to-red-600 border border-slate-300 relative"></div>
                <div className="h-32 flex flex-col justify-between text-xs text-slate-600 font-mono">
                    <span>{props.maxStress.toFixed(0)}</span>
                    <span>{(props.maxStress / 2).toFixed(0)}</span>
                    <span>0</span>
                </div>
            </div>
             <div className="mt-2 pt-2 border-t border-slate-200">
                <div className="flex items-center gap-2 text-xs">
                    <div className="w-3 h-3 bg-red-800 rounded-sm"></div>
                    <span>Yield ({props.yieldStrength})</span>
                </div>
            </div>
        </div>
        
      <Canvas shadows dpr={[1, 2]}>
         <Scene {...props} />
      </Canvas>
    </div>
  );
};

export default Spring3D;
