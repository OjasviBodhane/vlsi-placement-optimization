import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import graph, optimization, upload
from app.schemas.circuit import HealthResponse, WelcomeResponse


app = FastAPI(
    title="VLSI Placement Optimization Backend",
    description=(
        "A starter API for uploading BENCH circuits and preparing their "
        "connectivity graph. AI optimization is not implemented yet."
    ),
    version="0.1.0",
)

frontend_origins = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=frontend_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload.router, prefix="/api")
app.include_router(graph.router, prefix="/api")
app.include_router(optimization.router, prefix="/api")


@app.get("/", response_model=WelcomeResponse, tags=["general"])
async def welcome() -> WelcomeResponse:
    return WelcomeResponse(
        message="Welcome to the VLSI Placement Optimization Backend."
    )


@app.get("/health", response_model=HealthResponse, tags=["general"])
async def health_check() -> HealthResponse:
    return HealthResponse(status="ok")
