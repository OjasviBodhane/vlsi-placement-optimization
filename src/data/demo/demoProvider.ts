
import { demoDesign } from './demoDesign'
import type { DemoDesign } from './demoDesign'

export async function getDemoDesign(): Promise<DemoDesign> {
  // Simulate a short loading delay for frontend testing.
  await new Promise((resolve) => setTimeout(resolve, 500))

  return demoDesign
}
