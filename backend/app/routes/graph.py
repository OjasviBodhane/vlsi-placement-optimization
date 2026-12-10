from fastapi import APIRouter, Depends, HTTPException, status

from app.routes.auth import get_current_user
from app.schemas.auth import UserResponse
from app.schemas.circuit import CircuitFloorplanResponse, CircuitGraphResponse
from app.services.circuit_service import (
    CircuitNotFoundError,
    CircuitParseError,
    CircuitSynthesisTimeoutError,
    CircuitSynthesisUnavailableError,
    prepare_circuit_floorplan,
    prepare_circuit_graph,
)


router = APIRouter(
    prefix="/circuits",
    tags=["circuits"],
    dependencies=[Depends(get_current_user)],
)


@router.post(
    "/{circuit_id}/process",
    response_model=CircuitGraphResponse,
    summary="Parse a circuit and prepare its connectivity graph",
)
async def process_circuit(
    circuit_id: str,
    user: UserResponse = Depends(get_current_user),
) -> CircuitGraphResponse:
    try:
        circuit, graph = prepare_circuit_graph(circuit_id, user.id)
    except CircuitNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except CircuitParseError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
    except CircuitSynthesisUnavailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))
    except CircuitSynthesisTimeoutError as exc:
        raise HTTPException(status_code=status.HTTP_504_GATEWAY_TIMEOUT, detail=str(exc))

    print(
        "[Circuit Graph]",
        {"circuit_id": circuit_id, "filename": circuit.filename,
         "nodes": len(graph["nodes"]), "edges": len(graph["edges"]),
         "graph": graph},
    )
    return CircuitGraphResponse(
        circuit_id=circuit.circuit_id,
        filename=circuit.filename,
        module_name=circuit.module_name,
        status="graph_prepared",
        note=(
            "This graph was extracted from Yosys-synthesized Verilog RTL. "
            "No GNN inference or placement optimization has been performed."
            if circuit.path.suffix.lower() in {".v", ".sv"}
            else "This is a connectivity graph parsed from BENCH syntax. "
            "No GNN inference or placement optimization has been performed."
        ),
        graph=graph,
    )


@router.get(
    "/{circuit_id}/floorplan",
    response_model=CircuitFloorplanResponse,
    summary="Generate a deterministic initial floorplan from synthesized cells",
)
async def get_circuit_floorplan(
    circuit_id: str,
    user: UserResponse = Depends(get_current_user),
) -> CircuitFloorplanResponse:
    try:
        circuit, floorplan = prepare_circuit_floorplan(circuit_id, user.id)
    except CircuitNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except CircuitParseError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
    except CircuitSynthesisUnavailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))
    except CircuitSynthesisTimeoutError as exc:
        raise HTTPException(status_code=status.HTTP_504_GATEWAY_TIMEOUT, detail=str(exc))

    return CircuitFloorplanResponse(
        circuit_id=circuit.circuit_id,
        filename=circuit.filename,
        module_name=circuit.module_name,
        **{
            key: value
            for key, value in floorplan.items()
            if key not in {"circuit_id", "module_name"}
        },
    )
