
export interface Point {
  x: number
  y: number
}

export interface Rectangle {
  x: number
  y: number
  width: number
  height: number
}

export interface DieArea extends Rectangle {}

export interface CoreArea extends Rectangle {}

export type CellKind = 'standard-cell' | 'macro'

export type PlacementStatus = 'fixed' | 'placed' | 'unplaced'

export type PlacementType = 'initial' | 'optimized' | 'candidate'

export interface PhysicalCell {
  id: string
  name: string
  kind: CellKind
  type: string
  position: Point
  width: number
  height: number
  orientation: string
  status: PlacementStatus
}

export interface PhysicalPin {
  id: string
  name: string
  direction: 'input' | 'output' | 'inout'
  side: 'top' | 'bottom' | 'left' | 'right'
  position: Point
}

export interface PhysicalNet {
  id: string
  name: string
  source: string
  targets: string[]
  layer?: string
}

export interface PlacementRow {
  id: string
  y: number
  height: number
  siteWidth: number
  count: number
}

export interface PowerRing {
  id: string
  layer: string
  width: number
  offset: number
}

/* =====================================
   PHYSICAL DESIGN METRICS
===================================== */

export interface MetricValue {
  value: number
  unit: string
}

export interface PhysicalMetrics {
  hpwl?: MetricValue
  wirelength?: MetricValue
  congestion?: MetricValue
  timing?: MetricValue
  power?: MetricValue
  area?: MetricValue
  utilization?: MetricValue
}

/* =====================================
   ROUTING INFORMATION
===================================== */

export interface RoutingSegment {
  id: string
  netId: string
  layer: string
  points: Point[]
  width?: number
}

/* =====================================
   CONGESTION INFORMATION
===================================== */

export interface CongestionGrid {
  rows: number
  columns: number
  bounds: Rectangle
  values: number[]
  maxValue?: number
}

/* =====================================
   PLACEMENT METADATA
===================================== */

export interface PlacementMetadata {
  projectId?: string
  designId?: string
  placementId?: string
  placementType?: PlacementType
  backendTool?: string
  generatedAt?: string
}

/* =====================================
   COMPLETE PHYSICAL DESIGN
===================================== */

export interface PhysicalDesign {
  id: string
  name: string
  units: 'micron'

  die: DieArea
  core: CoreArea

  cells: PhysicalCell[]
  pins: PhysicalPin[]
  nets: PhysicalNet[]
  rows: PlacementRow[]
  powerRings: PowerRing[]

  // Additional backend information
  metadata?: PlacementMetadata
  metrics?: PhysicalMetrics
  routing?: RoutingSegment[]
  congestion?: CongestionGrid
}

/* =====================================
   MULTIPLE PLACEMENT CANDIDATES
===================================== */

export interface PlacementCandidate {
  id: string
  name: string
  description?: string
  placement: PhysicalDesign
  metrics?: PhysicalMetrics
}

export interface PlacementCandidatesResponse {
  projectId: string
  designId: string
  candidates: PlacementCandidate[]
}
