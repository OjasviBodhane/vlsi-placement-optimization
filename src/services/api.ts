import axios from 'axios'
import type { AxiosProgressEvent } from 'axios'

export interface CircuitUploadResponse {
  circuit_id: string
  filename: string
  size_bytes: number
  message: string
}

export interface CircuitGraphNode {
  id: string
  label?: string | null
  kind: 'input' | 'gate' | 'output' | 'constant'
  gate_type: string | null
}

export interface CircuitGraphEdge {
  source: string
  target: string
  signal?: string | null
  source_port?: string | null
  target_port?: string | null
}

export interface CircuitGraphStatistics {
  input_count: number
  output_count: number
  input_bit_count: number
  output_bit_count: number
  gate_count: number
  edge_count: number
  signal_count: number
}

export interface CircuitGraphPort {
  name: string
  direction: 'input' | 'output'
  width: number
  signals: string[]
}

export interface CircuitGraphResponse {
  circuit_id: string
  filename: string
  module_name?: string | null
  status: 'graph_prepared'
  note: string
  graph: {
    nodes: CircuitGraphNode[]
    edges: CircuitGraphEdge[]
    inputs: string[]
    outputs: string[]
    node_count: number
    edge_count: number
    ports: CircuitGraphPort[]
    internal_signals: string[]
    statistics: CircuitGraphStatistics | null
  }
}

export interface OptimizationStartResponse {
  status: 'not_implemented'
  optimization_id: string | null
  message: string
}

export interface HealthResponse {
  status: 'ok'
}

export interface CircuitInfoResponse {
  circuit_id: string
  filename: string
  module_name?: string | null
  size_bytes: number
  graph_ready: boolean
  graph: CircuitGraphResponse['graph'] | null
}

export interface CircuitFloorplanResponse {
  circuit_id: string
  filename: string
  module_name: string
  placement_method: 'deterministic_grid'
  note: string
  floorplan: {
    width: number
    height: number
  }
  blocks: Array<{
    id: string
    name: string
    type: string
    x: number
    y: number
    width: number
    height: number
  }>
  ports: Array<{
    id: string
    name: string
    port_name: string
    direction: 'input' | 'output'
    x: number
    y: number
  }>
  connections: Array<{
    id: string
    source: string
    target: string
    signal?: string | null
    source_port?: string | null
    target_port?: string | null
  }>
  statistics: {
    total_cells: number
    total_ports: number
    input_port_count: number
    output_port_count: number
    total_connections: number
  }
}

export interface AuthUser {
  id: string
  full_name: string
  email: string
}

export interface SignupResponse {
  message: string
  user: AuthUser
}

export interface LoginResponse {
  access_token: string
  token_type: 'bearer'
  user: AuthUser
}

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim()
const apiBaseUrl = (configuredBaseUrl || 'http://127.0.0.1:8000').replace(/\/+$/, '')
const accessTokenKey = 'vlsi_access_token'

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 30_000,
})

export function getAccessToken(): string | null {
  return localStorage.getItem(accessTokenKey) ?? sessionStorage.getItem(accessTokenKey)
}

export function saveAccessToken(token: string, rememberMe: boolean): void {
  clearAccessToken()
  const storage = rememberMe ? localStorage : sessionStorage
  storage.setItem(accessTokenKey, token)
}

export function clearAccessToken(): void {
  localStorage.removeItem(accessTokenKey)
  sessionStorage.removeItem(accessTokenKey)
}

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      getAccessToken()
    ) {
      clearAccessToken()
      window.dispatchEvent(new Event('auth:unauthorized'))
    }
    return Promise.reject(error)
  },
)

export async function signup(
  fullName: string,
  email: string,
  password: string,
): Promise<SignupResponse> {
  const response = await apiClient.post<SignupResponse>('/api/auth/signup', {
    full_name: fullName,
    email,
    password,
  })
  return response.data
}

export async function login(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const response = await apiClient.post<LoginResponse>('/api/auth/login', {
    email,
    password,
  })
  return response.data
}

export async function getCurrentUser(): Promise<AuthUser> {
  const response = await apiClient.get<AuthUser>('/api/auth/me')
  return response.data
}

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data: unknown = error.response?.data

    if (data && typeof data === 'object' && 'detail' in data) {
      const { detail } = data
      if (typeof detail === 'string') return detail
      if (Array.isArray(detail)) {
        return detail
          .map((item) =>
            item && typeof item === 'object' && 'msg' in item
              ? String(item.msg)
              : String(item),
          )
          .join('; ')
      }
    }

    if (data && typeof data === 'object' && 'message' in data) {
      return String(data.message)
    }

    if (!error.response) {
      return `Unable to reach the backend at ${apiBaseUrl}. Check that FastAPI is running.`
    }

    return `Backend request failed with HTTP ${error.response.status}.`
  }

  return error instanceof Error ? error.message : 'An unexpected API error occurred.'
}

export function getApiErrorStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined
}

export function getApiErrorResponse(error: unknown): unknown {
  return axios.isAxiosError(error) ? error.response?.data : undefined
}

export async function uploadCircuit(
  file: File,
  onProgress?: (percentage: number) => void,
): Promise<CircuitUploadResponse> {
  const formData = new FormData()
  formData.append('file', file)

  const response = await apiClient.post<CircuitUploadResponse>(
    '/api/circuits/upload',
    formData,
    {
      onUploadProgress: (event: AxiosProgressEvent) => {
        if (event.total) {
          onProgress?.(Math.round((event.loaded / event.total) * 100))
        }
      },
    },
  )

  return response.data
}

export async function processCircuitGraph(
  circuitId: string,
): Promise<CircuitGraphResponse> {
  const response = await apiClient.post<CircuitGraphResponse>(
    `/api/circuits/${encodeURIComponent(circuitId)}/process`,
    undefined,
    { timeout: 150_000 },
  )
  return response.data
}

export async function getBackendHealth(): Promise<HealthResponse> {
  const response = await apiClient.get<HealthResponse>('/health')
  return response.data
}

export async function getCircuitInfo(
  circuitId: string,
): Promise<CircuitInfoResponse> {
  const response = await apiClient.get<CircuitInfoResponse>(
    `/api/circuits/${encodeURIComponent(circuitId)}`,
  )
  return response.data
}

export async function getCircuitFloorplan(
  circuitId: string,
): Promise<CircuitFloorplanResponse> {
  const response = await apiClient.get<CircuitFloorplanResponse>(
    `/api/circuits/${encodeURIComponent(circuitId)}/floorplan`,
    { timeout: 150_000 },
  )
  return response.data
}

export async function startOptimization(
  circuitId: string,
): Promise<OptimizationStartResponse> {
  const response = await apiClient.post<OptimizationStartResponse>(
    '/api/optimization/start',
    { circuit_id: circuitId },
  )
  return response.data
}