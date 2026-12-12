from pydantic import BaseModel, Field
from typing import Literal

class CompareRequest(BaseModel):
    function: Literal["sphere", "rastrigin", "rosenbrock"] = "rastrigin"
    algorithms: list[Literal["firefly", "harmony"]] = Field(default_factory=lambda: ["firefly", "harmony"])
    dimensions: int = Field(default=10, ge=2, le=50)
    population: int = Field(default=25, ge=5, le=100)
    iterations: int = Field(default=150, ge=10, le=1000)
    seed: int = Field(default=42, ge=0, le=2_000_000_000)
    repeats: int = Field(default=1, ge=1, le=20)
