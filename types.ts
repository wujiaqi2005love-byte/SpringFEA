export interface MaterialProps {
  name: string;
  S_ut: number; // Ultimate Tensile Strength (MPa)
  G: number;    // Shear Modulus (MPa)
  E: number;    // Elastic Modulus (MPa)
}

export interface SpringDesign {
  d: number;      // Wire diameter (mm)
  D: number;      // Mean diameter (mm)
  N: number;      // Active coils
  pitch: number;  // Pitch (mm)
}

export interface FEACell {
  id: number;
  theta: number;
  x: number;
  y: number;
  z: number;
  torsion_stress: number;
  bending_stress: number;
  contact_stress: number;
  eq_stress: number;      // Von Mises
  safety_factor: number;
  is_danger: boolean;
}

export interface SimulationResult {
  cells: FEACell[];
  k: number;              // Spring rate
  free_height: number;
  solid_height: number;
  max_allowable_compression: number;
  max_force: number;
  avg_torsion: number;
  avg_bending: number;
  max_eq_stress: number;
  yield_strength: number;
  danger_count: number;
  mesh_density: number; // Cells per coil
}