
import type { PhysicalDesign } from '../../types/physicalDesign'

const standardCells: PhysicalDesign['cells'] = Array.from(
  { length: 90 },
  (_, index) => {
    const columns = 15
    const row = Math.floor(index / columns)
    const column = index % columns

    return {
      id: `SC${index + 1}`,
      name: `cell_${index + 1}`,
      kind: 'standard-cell',
      type: ['NAND2', 'NOR2', 'DFF', 'MUX2', 'INV', 'XOR2'][index % 6],
      position: {
        x: 120 + column * 48,
        y: 150 + row * 72,
      },
      width: 30,
      height: 22,
      orientation: 'N',
      status: 'placed',
    }
  },
)

export const physicalDesignDemo: PhysicalDesign = {
  id: 'demo-physical-001',
  name: 'ALU Physical Design Demo',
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
    ...standardCells,

    {
      id: 'MACRO1',
      name: 'SRAM_0',
      kind: 'macro',
      type: 'SRAM',
      position: { x: 150, y: 540 },
      width: 180,
      height: 110,
      orientation: 'N',
      status: 'placed',
    },
    {
      id: 'MACRO2',
      name: 'SRAM_1',
      kind: 'macro',
      type: 'SRAM',
      position: { x: 670, y: 540 },
      width: 180,
      height: 110,
      orientation: 'N',
      status: 'placed',
    },
    {
      id: 'MACRO3',
      name: 'ALU_MACRO',
      kind: 'macro',
      type: 'Arithmetic',
      position: { x: 410, y: 350 },
      width: 170,
      height: 100,
      orientation: 'N',
      status: 'placed',
    },
  ],

  pins: [
    { id: 'P1', name: 'clk', direction: 'input', side: 'top', position: { x: 250, y: 0 } },
    { id: 'P2', name: 'reset', direction: 'input', side: 'top', position: { x: 450, y: 0 } },
    { id: 'P3', name: 'data_in', direction: 'input', side: 'left', position: { x: 0, y: 300 } },
    { id: 'P4', name: 'data_out', direction: 'output', side: 'right', position: { x: 1000, y: 400 } },
    { id: 'P5', name: 'enable', direction: 'input', side: 'bottom', position: { x: 700, y: 800 } },
    { id: 'P6', name: 'ready', direction: 'output', side: 'bottom', position: { x: 850, y: 800 } },
  ],

  nets: [
    { id: 'N1', name: 'clk_net', source: 'P1', targets: ['MACRO1', 'MACRO2', 'MACRO3'], layer: 'Metal5' },
    { id: 'N2', name: 'reset_net', source: 'P2', targets: ['MACRO3', 'SC1'], layer: 'Metal4' },
    { id: 'N3', name: 'data_bus', source: 'P3', targets: ['MACRO1', 'MACRO3'], layer: 'Metal3' },
    { id: 'N4', name: 'result_bus', source: 'MACRO3', targets: ['MACRO2', 'P4'], layer: 'Metal4' },
    { id: 'N5', name: 'control_net', source: 'MACRO3', targets: ['SC20', 'SC35', 'SC50'], layer: 'Metal2' },
  ],

  rows: Array.from({ length: 32 }, (_, index) => ({
    id: `ROW${index + 1}`,
    y: 90 + index * 19,
    height: 16,
    siteWidth: 4,
    count: 210,
  })),

  powerRings: [
    { id: 'RING1', layer: 'Metal6', width: 8, offset: 12 },
    { id: 'RING2', layer: 'Metal5', width: 5, offset: 25 },
  ],
}
