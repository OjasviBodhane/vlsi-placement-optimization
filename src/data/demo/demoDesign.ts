
export interface DemoCell {
  id: string
  name: string
  type: string
  x: number
  y: number
  width: number
  height: number
  color: string
}

export interface DemoNet {
  id: string
  source: string
  target: string
}

export interface DemoDesign {
  id: string
  name: string
  description: string
  cells: DemoCell[]
  nets: DemoNet[]
}

export const demoDesign: DemoDesign = {
  id: 'demo-alu-001',
  name: 'ALU Design Demo',
  description: 'Illustrative sample chip design for frontend testing',

  cells: [
    {
      id: 'C1',
      name: 'ALU_Core',
      type: 'Logic',
      x: 15,
      y: 20,
      width: 18,
      height: 14,
      color: '#3B82F6',
    },
    {
      id: 'C2',
      name: 'Register_A',
      type: 'Register',
      x: 40,
      y: 20,
      width: 14,
      height: 12,
      color: '#10B981',
    },
    {
      id: 'C3',
      name: 'Register_B',
      type: 'Register',
      x: 65,
      y: 20,
      width: 14,
      height: 12,
      color: '#10B981',
    },
    {
      id: 'C4',
      name: 'Control_Unit',
      type: 'Control',
      x: 15,
      y: 55,
      width: 18,
      height: 14,
      color: '#A855F7',
    },
    {
      id: 'C5',
      name: 'Output_Unit',
      type: 'Logic',
      x: 45,
      y: 55,
      width: 20,
      height: 14,
      color: '#F59E0B',
    },
    {
      id: 'C6',
      name: 'Data_Buffer',
      type: 'Memory',
      x: 72,
      y: 55,
      width: 15,
      height: 14,
      color: '#06B6D4',
    },
  ],

  nets: [
    { id: 'N1', source: 'C1', target: 'C2' },
    { id: 'N2', source: 'C1', target: 'C3' },
    { id: 'N3', source: 'C4', target: 'C1' },
    { id: 'N4', source: 'C1', target: 'C5' },
    { id: 'N5', source: 'C5', target: 'C6' },
    { id: 'N6', source: 'C2', target: 'C5' },
  ],
}
