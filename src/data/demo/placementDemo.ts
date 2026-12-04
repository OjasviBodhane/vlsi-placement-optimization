
import type {
  PhysicalDesign,
  PhysicalCell,
  PhysicalNet,
  Point,
} from '../../types/physicalDesign'

export type PlacementMode = 'initial' | 'optimized'

const cellTypes = [
  'NAND2',
  'NOR2',
  'DFF',
  'MUX2',
  'INV',
  'XOR2',
  'AND2',
  'OR2',
  'BUF',
  'AOI21',
] as const

const CELL_COUNT = 250
const CELL_WIDTH = 20
const CELL_HEIGHT = 12
const CELL_SPACING = 4

/* =====================================
   MACRO BLOCKS
===================================== */

const macros: PhysicalCell[] = [
  {
    id: 'PMACRO1',
    name: 'REGISTER_BANK',
    kind: 'macro',
    type: 'SRAM',
    position: { x: 110, y: 115 },
    width: 155,
    height: 95,
    orientation: 'N',
    status: 'fixed',
  },
  {
    id: 'PMACRO2',
    name: 'DATA_MEMORY',
    kind: 'macro',
    type: 'SRAM',
    position: { x: 720, y: 115 },
    width: 170,
    height: 115,
    orientation: 'N',
    status: 'fixed',
  },
  {
    id: 'PMACRO3',
    name: 'ARITHMETIC_UNIT',
    kind: 'macro',
    type: 'ALU',
    position: { x: 110, y: 535 },
    width: 175,
    height: 130,
    orientation: 'N',
    status: 'fixed',
  },
  {
    id: 'PMACRO4',
    name: 'CONTROL_UNIT',
    kind: 'macro',
    type: 'CONTROL',
    position: { x: 720, y: 545 },
    width: 170,
    height: 120,
    orientation: 'N',
    status: 'fixed',
  },
]

/* =====================================
   PLACEMENT ROWS
===================================== */

const placementRows = Array.from(
  { length: 32 },
  (_, index) => ({
    id: `PLACEMENT_ROW_${index + 1}`,
    y: 90 + index * 19,
    height: 16,
    siteWidth: 4,
    count: 210,
  }),
)

/* =====================================
   CHECK CELL / MACRO OVERLAP
===================================== */

function overlapsMacro(
  position: Point,
  width: number,
  height: number,
): boolean {
  return macros.some((macro) => {
    const a = position
    const b = macro.position

    return (
      a.x < b.x + macro.width &&
      a.x + width > b.x &&
      a.y < b.y + macro.height &&
      a.y + height > b.y
    )
  })
}

/* =====================================
   GENERATE AVAILABLE PLACEMENT SITES
===================================== */

function createPlacementSlots(): Point[] {
  const slots: Point[] = []

  const core = {
    x: 80,
    y: 80,
    width: 840,
    height: 640,
  }

  const stepX = CELL_WIDTH + CELL_SPACING

  for (const row of placementRows) {
    const cellY = row.y + (row.height - CELL_HEIGHT) / 2

    for (
      let x = core.x + 8;
      x + CELL_WIDTH <= core.x + core.width - 8;
      x += stepX
    ) {
      const position = { x, y: cellY }

      if (!overlapsMacro(position, CELL_WIDTH, CELL_HEIGHT)) {
        slots.push(position)
      }
    }
  }

  return slots
}

/* =====================================
   FUNCTIONAL CELL CLUSTERS
===================================== */

// These associations are illustrative demo groupings.
// Real grouping will come from backend connectivity and placement results.

function getClusterAnchor(type: string): Point {
  switch (type) {
    case 'DFF':
    case 'MUX2':
      return { x: 187, y: 162 }

    case 'BUF':
    case 'INV':
      return { x: 805, y: 172 }

    case 'XOR2':
    case 'AND2':
    case 'NAND2':
    case 'AOI21':
      return { x: 197, y: 600 }

    case 'NOR2':
    case 'OR2':
      return { x: 805, y: 605 }

    default:
      return { x: 500, y: 400 }
  }
}

/* =====================================
   INITIAL PLACEMENT
===================================== */

// Distributes cells across the available rows.
// Cells remain row-aligned and do not overlap macros.

function createInitialCells(slots: Point[]): PhysicalCell[] {
  return Array.from({ length: CELL_COUNT }, (_, index) => {
    const slotIndex = Math.round(
      (index * (slots.length - 1)) / (CELL_COUNT - 1),
    )

    const position = slots[slotIndex]

    return {
      id: `PLC${index + 1}`,
      name: `placement_cell_${index + 1}`,
      kind: 'standard-cell',
      type: cellTypes[index % cellTypes.length],
      position: { ...position },
      width: CELL_WIDTH,
      height: CELL_HEIGHT,
      orientation: 'N',
      status: 'placed',
    }
  })
}

/* =====================================
   OPTIMIZED DEMO PLACEMENT
===================================== */

// Groups related cell types near their functional macro blocks.
// This is illustrative frontend data, not actual GNN optimization.

function createOptimizedCells(slots: Point[]): PhysicalCell[] {
  const availableSlots = [...slots]

  const cells = Array.from({ length: CELL_COUNT }, (_, index) => ({
    id: `PLC${index + 1}`,
    name: `placement_cell_${index + 1}`,
    kind: 'standard-cell' as const,
    type: cellTypes[index % cellTypes.length],
    width: CELL_WIDTH,
    height: CELL_HEIGHT,
    orientation: 'N',
    status: 'placed' as const,
  }))

  return cells.map((cell) => {
    const anchor = getClusterAnchor(cell.type)

    let bestIndex = 0
    let bestDistance = Number.POSITIVE_INFINITY

    availableSlots.forEach((slot, index) => {
      const distance =
        Math.pow(slot.x - anchor.x, 2) +
        Math.pow(slot.y - anchor.y, 2)

      if (distance < bestDistance) {
        bestDistance = distance
        bestIndex = index
      }
    })

    const [position] = availableSlots.splice(bestIndex, 1)

    return {
      ...cell,
      position: { ...position },
    }
  })
}

/* =====================================
   GENERATE INITIAL / OPTIMIZED CELLS
===================================== */

function createCells(mode: PlacementMode): PhysicalCell[] {
  const slots = createPlacementSlots()

  if (slots.length < CELL_COUNT) {
    throw new Error(
      `Not enough placement sites: ${slots.length} available`,
    )
  }

  return mode === 'initial'
    ? createInitialCells(slots)
    : createOptimizedCells(slots)
}

/* =====================================
   I/O PINS
===================================== */

const pins: PhysicalDesign['pins'] = [
  {
    id: 'PP1',
    name: 'CLK',
    direction: 'input',
    side: 'top',
    position: { x: 250, y: 0 },
  },
  {
    id: 'PP2',
    name: 'RESET',
    direction: 'input',
    side: 'top',
    position: { x: 500, y: 0 },
  },
  {
    id: 'PP3',
    name: 'ENABLE',
    direction: 'input',
    side: 'top',
    position: { x: 750, y: 0 },
  },
  {
    id: 'PP4',
    name: 'DATA_IN',
    direction: 'input',
    side: 'left',
    position: { x: 0, y: 250 },
  },
  {
    id: 'PP5',
    name: 'ADDRESS_IN',
    direction: 'input',
    side: 'left',
    position: { x: 0, y: 520 },
  },
  {
    id: 'PP6',
    name: 'DATA_OUT',
    direction: 'output',
    side: 'right',
    position: { x: 1000, y: 300 },
  },
  {
    id: 'PP7',
    name: 'RESULT',
    direction: 'output',
    side: 'right',
    position: { x: 1000, y: 550 },
  },
  {
    id: 'PP8',
    name: 'READY',
    direction: 'output',
    side: 'bottom',
    position: { x: 350, y: 800 },
  },
  {
    id: 'PP9',
    name: 'INTERRUPT',
    direction: 'output',
    side: 'bottom',
    position: { x: 650, y: 800 },
  },
  {
    id: 'PP10',
    name: 'TEST_MODE',
    direction: 'input',
    side: 'bottom',
    position: { x: 850, y: 800 },
  },
]

/* =====================================
   GENERATE CONNECTIVITY
===================================== */

function createNets(): PhysicalNet[] {
  const nets: PhysicalNet[] = []

  const metalLayers = [
    'Metal2',
    'Metal3',
    'Metal4',
    'Metal5',
  ]

  const cellId = (index: number) => `PLC${index + 1}`

  nets.push({
    id: 'PN1',
    name: 'clock_network',
    source: 'PP1',
    targets: Array.from(
      { length: 25 },
      (_, index) => cellId(index),
    ),
    layer: 'Metal5',
  })

  nets.push({
    id: 'PN2',
    name: 'reset_network',
    source: 'PP2',
    targets: Array.from(
      { length: 16 },
      (_, index) => cellId(index + 25),
    ),
    layer: 'Metal4',
  })

  nets.push({
    id: 'PN3',
    name: 'input_data',
    source: 'PP4',
    targets: [
      'PMACRO1',
      ...Array.from({ length: 12 }, (_, index) =>
        cellId(index + 45),
      ),
    ],
    layer: 'Metal3',
  })

  nets.push({
    id: 'PN4',
    name: 'memory_bus',
    source: 'PMACRO1',
    targets: [
      'PMACRO2',
      ...Array.from({ length: 15 }, (_, index) =>
        cellId(index + 70),
      ),
    ],
    layer: 'Metal2',
  })

  nets.push({
    id: 'PN5',
    name: 'alu_result',
    source: 'PMACRO3',
    targets: [
      ...Array.from({ length: 18 }, (_, index) =>
        cellId(index + 100),
      ),
      'PP7',
    ],
    layer: 'Metal4',
  })

  nets.push({
    id: 'PN6',
    name: 'control_bus',
    source: 'PMACRO4',
    targets: [
      'PMACRO1',
      'PMACRO2',
      ...Array.from({ length: 12 }, (_, index) =>
        cellId(index + 130),
      ),
    ],
    layer: 'Metal3',
  })

  for (let index = 0; index < 30; index++) {
    const sourceIndex = (index * 7) % CELL_COUNT
    const targetIndex = (sourceIndex + 11 + index * 3) % CELL_COUNT

    nets.push({
      id: `PN${nets.length + 1}`,
      name: `signal_net_${index + 1}`,
      source: cellId(sourceIndex),
      targets: [
        cellId(targetIndex),
        cellId((targetIndex + 17) % CELL_COUNT),
      ],
      layer: metalLayers[index % metalLayers.length],
    })
  }

  nets.push({
    id: `PN${nets.length + 1}`,
    name: 'output_data',
    source: cellId(220),
    targets: ['PP6', 'PP8'],
    layer: 'Metal5',
  })

  nets.push({
    id: `PN${nets.length + 1}`,
    name: 'interrupt_control',
    source: cellId(235),
    targets: ['PP9', 'PP10'],
    layer: 'Metal3',
  })

  return nets
}

/* =====================================
   COMPLETE PHYSICAL DESIGN
===================================== */

export function createPlacementDemo(
  mode: PlacementMode = 'initial',
): PhysicalDesign {
  return {
    id: `placement-demo-${mode}`,

    name:
      mode === 'initial'
        ? 'ALU Initial Placement'
        : 'ALU Optimized Placement',

    units: 'micron',

    die: {
      x: 0,
      y: 0,
      width: 1000,
      height: 800,
    },

    core: {
      x: 80,
      y: 80,
      width: 840,
      height: 640,
    },

    cells: [
      ...createCells(mode),

      ...macros.map((macro) => ({
        ...macro,
        position: { ...macro.position },
      })),
    ],

    pins: pins.map((pin) => ({
      ...pin,
      position: { ...pin.position },
    })),

    nets: createNets().map((net) => ({
      ...net,
      targets: [...net.targets],
    })),

    rows: placementRows.map((row) => ({
      ...row,
    })),

    powerRings: [
      {
        id: 'PR1',
        layer: 'Metal6',
        width: 8,
        offset: 12,
      },
      {
        id: 'PR2',
        layer: 'Metal5',
        width: 5,
        offset: 25,
      },
    ],

    metadata: {
      projectId: 'demo-project',
      designId: 'alu-design',
      placementId: `placement-demo-${mode}`,
      placementType: mode,
      backendTool: 'Frontend Demo',
    },
  }
}
