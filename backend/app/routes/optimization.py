from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import JSONResponse

from app.routes.auth import get_current_user
from app.schemas.auth import UserResponse
from app.schemas.circuit import (
    CandidateMetricsResponse,
    OptimizationResultResponse,
    OptimizationStartRequest,
    OptimizationStartResponse,
)
from app.services.circuit_service import CircuitNotFoundError, get_circuit


router = APIRouter(
    prefix="/optimization",
    tags=["optimization"],
    dependencies=[Depends(get_current_user)],
)
NOT_IMPLEMENTED_MESSAGE = (
    "The optimization engine is not implemented yet. No optimization was run "
    "and no candidate metrics are available."
)


@router.post(
    "/start",
    response_model=OptimizationStartResponse,
    responses={501: {"model": OptimizationStartResponse}},
    summary="Request a placement optimization run",
)
async def start_optimization(
    request: OptimizationStartRequest,
    user: UserResponse = Depends(get_current_user),
) -> OptimizationStartResponse | JSONResponse:
    try:
        get_circuit(request.circuit_id, user.id, require_graph=True)
    except CircuitNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))

    response = OptimizationStartResponse(
        status="not_implemented",
        optimization_id=None,
        message=NOT_IMPLEMENTED_MESSAGE,
    )
    return JSONResponse(status_code=501, content=response.model_dump())


@router.get(
    "/{optimization_id}",
    response_model=OptimizationResultResponse,
    responses={501: {"model": OptimizationResultResponse}},
    summary="Retrieve an optimization result",
)
async def get_optimization_result(optimization_id: str) -> JSONResponse:
    response = OptimizationResultResponse(
        optimization_id=optimization_id,
        status="not_implemented",
        message=NOT_IMPLEMENTED_MESSAGE,
    )
    return JSONResponse(status_code=501, content=response.model_dump())


@router.get(
    "/{optimization_id}/metrics",
    response_model=CandidateMetricsResponse,
    responses={501: {"model": CandidateMetricsResponse}},
    summary="Retrieve candidate placement metrics",
)
async def get_candidate_metrics(optimization_id: str) -> JSONResponse:
    response = CandidateMetricsResponse(
        optimization_id=optimization_id,
        status="not_implemented",
        message=NOT_IMPLEMENTED_MESSAGE,
        candidates=[],
    )
    return JSONResponse(status_code=501, content=response.model_dump())
