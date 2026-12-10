from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.routes.auth import get_current_user
from app.schemas.auth import UserResponse
from app.schemas.circuit import CircuitInfoResponse, CircuitUploadResponse
from app.services.circuit_service import (
    CircuitStorageError,
    CircuitValidationError,
    CircuitNotFoundError,
    get_circuit,
    save_uploaded_circuit,
)


router = APIRouter(
    prefix="/circuits",
    tags=["circuits"],
    dependencies=[Depends(get_current_user)],
)


@router.get(
    "/{circuit_id}",
    response_model=CircuitInfoResponse,
    summary="Retrieve uploaded circuit information",
)
async def get_circuit_info(
    circuit_id: str,
    user: UserResponse = Depends(get_current_user),
) -> CircuitInfoResponse:
    try:
        circuit = get_circuit(circuit_id, user.id)
    except CircuitNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))

    return CircuitInfoResponse(
        circuit_id=circuit.circuit_id,
        filename=circuit.filename,
        module_name=circuit.module_name,
        size_bytes=circuit.size_bytes,
        graph_ready=circuit.graph is not None,
        graph=circuit.graph,
    )


@router.post(
    "/upload",
    response_model=CircuitUploadResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload a BENCH or Verilog circuit",
)
async def upload_circuit(
    file: UploadFile = File(
        ...,
        description="A `.bench` file, BENCH-formatted `.txt`, or Verilog `.v`/`.sv` file",
    ),
    user: UserResponse = Depends(get_current_user),
) -> CircuitUploadResponse:
    try:
        circuit = await save_uploaded_circuit(file, user.id)
    except CircuitValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    except CircuitStorageError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Could not store the uploaded circuit: {exc}",
        )

    print(
        "[Circuit Upload]",
        {"filename": circuit.filename, "circuit_id": circuit.circuit_id,
         "saved_path": str(circuit.path), "size_bytes": circuit.size_bytes},
    )
    return CircuitUploadResponse(
        circuit_id=circuit.circuit_id,
        filename=circuit.filename,
        size_bytes=circuit.size_bytes,
        message="Circuit uploaded. You can now prepare its graph representation.",
    )
