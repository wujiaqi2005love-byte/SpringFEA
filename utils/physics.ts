import { SpringDesign, MaterialProps, FEACell, SimulationResult } from '../types';

export class SpringFEASolver {
  private design: SpringDesign;
  private material: MaterialProps;
  private meshDensity: number; // Cells per coil

  constructor(design: SpringDesign, material: MaterialProps, meshDensity: number = 40) {
    this.design = design;
    this.material = material;
    this.meshDensity = meshDensity;
  }

  private calculateWahlFactor(C: number): number {
    if (C <= 1.2) return 1.5; // Error case in python, handled safely here
    return (4 * C - 1) / (4 * C - 4) + (0.615 / C);
  }

  private calculateBendingFactor(C: number): number {
    if (C > 2) {
      return (4 * C + 2) / (4 * C - 3);
    }
    return 2.0;
  }

  public solve(compression: number): SimulationResult {
    const { d, D, N, pitch } = this.design;
    const { G, S_ut } = this.material;

    // Basic geometric derived values
    const R = D / 2;
    const C = D / d;
    const Kw = this.calculateWahlFactor(C);
    const Kb = this.calculateBendingFactor(C);
    
    // Spring properties
    const k = (G * Math.pow(d, 4)) / (8 * Math.pow(D, 3) * N);
    const free_height = pitch * N;
    const solid_height = d * (N + 1);
    const max_allowable = Math.max(0, free_height - solid_height);
    
    // Clamp compression
    const actual_compression = Math.min(Math.max(0, compression), max_allowable);
    const F = k * actual_compression;
    const coil_gap = pitch - d;

    // Helix angle
    const helix_angle = Math.atan(pitch / (Math.PI * D));

    // Yield strength (approx)
    const yield_strength = 0.5 * S_ut;

    // Mesh Generation & FEA Loop
    const cells: FEACell[] = [];
    const d_theta = (2 * Math.PI) / this.meshDensity;
    let cell_id = 0;

    // Statistics
    let sum_torsion = 0;
    let sum_bending = 0;
    let max_eq_stress = 0;
    let danger_count = 0;

    for (let i = 0; i < N; i++) {
      for (let j = 0; j < this.meshDensity; j++) {
        const theta_start = i * 2 * Math.PI + j * d_theta;
        const theta_end = theta_start + d_theta;
        const theta_mid = (theta_start + theta_end) / 2;

        // Coordinates
        const z_start = pitch * (theta_start / (2 * Math.PI));
        const z_end = pitch * (theta_end / (2 * Math.PI));
        
        // Dynamic Z based on compression
        // We scale the Z position based on compression ratio to simulate visual compression
        const compression_ratio = actual_compression / max_allowable;
        const z_current = ((z_start + z_end) / 2) * (1 - (actual_compression / free_height));

        const x = R * Math.cos(theta_mid);
        const y = R * Math.sin(theta_mid);

        // --- STRESS CALCULATION ---
        
        // 1. Nominal Stresses
        const tau_torsion = Kw * (8 * F * D) / (Math.PI * Math.pow(d, 3));
        const sigma_bending = Kb * (32 * F * D * Math.cos(helix_angle)) / (Math.PI * Math.pow(d, 3));

        // 2. FEA Corrections
        
        // 2.1 End Effect (First and last coil)
        const coil_pos = theta_mid / (2 * Math.PI);
        let end_factor = 1.0;
        if (coil_pos < 1.0 || coil_pos > N - 1.0) {
            const dist_to_end = Math.min(coil_pos, N - coil_pos);
            end_factor = 1.2 + 0.3 * dist_to_end;
        }

        // 2.2 Contact Stress
        const current_gap = Math.max(0, coil_gap - (actual_compression / N));
        let contact_factor = 1.0;
        let contact_stress = 0.0;
        
        if (current_gap < 0.2) {
            contact_factor = 1.0 + ((0.2 - current_gap) / 0.2) * 0.5;
            // Simplified Hertzian contact pressure proxy
            const contact_pressure = (F / (Math.PI * d * pitch)) * ((0.2 - current_gap) / 0.2) * 10;
            contact_stress = contact_pressure * 1.5;
        }

        // 2.3 Helix Gradient (Stress variation along the wire circumference, simplified here as function of theta for visualization)
        const helix_factor = 1.0 + 0.05 * Math.sin(theta_mid);

        // 3. Final Cell Stress
        const final_torsion = tau_torsion * end_factor * contact_factor * helix_factor;
        const final_bending = sigma_bending * end_factor * contact_factor * helix_factor;
        
        // Von Mises
        const eq_stress = Math.sqrt(Math.pow(final_bending, 2) + 3 * Math.pow(final_torsion, 2)) + contact_stress;

        // Safety Factor
        const safety_factor = eq_stress > 0 ? S_ut / (eq_stress * 1.1) : 99.9;
        const is_danger = safety_factor < 1.2;

        if (is_danger) danger_count++;
        if (eq_stress > max_eq_stress) max_eq_stress = eq_stress;
        sum_torsion += final_torsion;
        sum_bending += final_bending;

        cells.push({
            id: cell_id++,
            theta: theta_mid,
            x,
            y,
            z: z_current,
            torsion_stress: final_torsion,
            bending_stress: final_bending,
            contact_stress,
            eq_stress,
            safety_factor,
            is_danger
        });
      }
    }

    return {
      cells,
      k,
      free_height,
      solid_height,
      max_allowable_compression: max_allowable,
      max_force: F,
      avg_torsion: sum_torsion / cells.length || 0,
      avg_bending: sum_bending / cells.length || 0,
      max_eq_stress,
      yield_strength,
      danger_count,
      mesh_density: this.meshDensity
    };
  }
}
