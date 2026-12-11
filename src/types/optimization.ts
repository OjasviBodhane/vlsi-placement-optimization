
export type Objective =
  | 'Wirelength'
  | 'Congestion'
  | 'Timing'
  | 'Power'
  | 'Area'

export type SolutionId = 'A' | 'B' | 'C'

export interface OptimizationSolution {
  id: SolutionId
  name: string
  subtitle: string
  tag: string
  wirelength: number
  congestion: number
  timing: number
  power: number
  area: number
  explanation: string
  color: string
}

export interface OptimizationResult {
  selectedObjectives: Objective[]
  selectedSolution: OptimizationSolution
  recommendedSolutionId: SolutionId
  isDemo: boolean
}
