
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

export interface PhysicalCell {
  id: string
  name: string
  kind: CellKind
  type: string
  position: Point
  width: number
  height: number
  orientation: string
  status: 'fixed' | 'placed' | 'unplaced'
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
}
