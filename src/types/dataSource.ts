
export type DataSourceMode = 'demo' | 'backend'

export interface DataSourceState {
  mode: DataSourceMode
  isConnected: boolean
  isLoading: boolean
  error: string | null
}
