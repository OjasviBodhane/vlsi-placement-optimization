from typing import Literal

from pydantic import BaseModel, Field


class WelcomeResponse(BaseModel):
    message: str


class HealthResponse(BaseModel):
    status: Literal["ok"]


class CircuitUploadResponse(BaseModel):
    circuit_id: str
    filename: str
    size_bytes: int
    message: str


class GraphNode(BaseModel):
    id: str
    kind: Literal["input", "gate", "output", "constant"]
    label: str | None = None
    gate_type: str | None = None


class GraphEdge(BaseModel):
    source: str
    target: str
    signal: str | None = None
    source_port: str | None = None
    target_port: str | None = None


class CircuitGraphPort(BaseModel):
    name: str
    direction: Literal["input", "output"]
    width: int
    signals: list[str]


class CircuitGraphStatistics(BaseModel):
    input_count: int
    output_count: int
    input_bit_count: int
    output_bit_count: int
    gate_count: int
    edge_count: int
    signal_count: int


class CircuitGraph(BaseModel):
    nodes: list[GraphNode]
    edges: list[GraphEdge]
    inputs: list[str]
    outputs: list[str]
    node_count: int
    edge_count: int
    ports: list[CircuitGraphPort] = Field(default_factory=list)
    internal_signals: list[str] = Field(default_factory=list)
    statistics: CircuitGraphStatistics | None = None


class CircuitGraphResponse(BaseModel):
    circuit_id: str
    filename: str
    module_name: str | None = None
    status: Literal["graph_prepared"]
    note: str
    graph: CircuitGraph


class CircuitInfoResponse(BaseModel):
    circuit_id: str
    filename: str
    module_name: str | None = None
    size_bytes: int
    graph_ready: bool
    graph: CircuitGraph | None = None


class FloorplanBoundary(BaseModel):
    width: int
    height: int


class FloorplanBlock(BaseModel):
    id: str
    name: str
    type: str
    x: int
    y: int
    width: int
    height: int


class FloorplanPort(BaseModel):
    id: str
    name: str
    port_name: str
    direction: Literal["input", "output"]
    x: int
    y: int


class FloorplanConnection(BaseModel):
    id: str
    source: str
    target: str
    signal: str | None = None
    source_port: str | None = None
    target_port: str | None = None


class FloorplanStatistics(BaseModel):
    total_cells: int
    total_ports: int
    input_port_count: int
    output_port_count: int
    total_connections: int


class CircuitFloorplanResponse(BaseModel):
    circuit_id: str
    filename: str
    module_name: str
    placement_method: Literal["deterministic_grid"]
    note: str
    floorplan: FloorplanBoundary
    blocks: list[FloorplanBlock]
    ports: list[FloorplanPort]
    connections: list[FloorplanConnection]
    statistics: FloorplanStatistics


class OptimizationStartRequest(BaseModel):
    circuit_id: str = Field(..., description="ID returned by the circuit upload endpoint")


class OptimizationStartResponse(BaseModel):
    status: Literal["not_implemented"]
    optimization_id: str | None
    message: str


class OptimizationResultResponse(BaseModel):
    optimization_id: str
    status: Literal["not_implemented"]
    message: str


class CandidateMetricsResponse(BaseModel):
    optimization_id: str
    status: Literal["not_implemented"]
    message: str
    candidates: list[dict] = Field(
        description="Empty until a real placement optimization engine is integrated."
    )
