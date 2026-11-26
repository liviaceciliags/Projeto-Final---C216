from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ReviewInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    rating: int = Field(ge=1, le=5, strict=True)
    comment: str = Field(default="", max_length=1000)


class ReviewRead(ReviewInput):
    model_config = ConfigDict(from_attributes=True)
    created_at: datetime


class PublicReviewRead(ReviewRead):
    id: int
    reviewer_name: str
    reviewer_photo_url: str | None = None
