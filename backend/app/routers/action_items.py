"""REST endpoints for creating, updating, toggling, and deleting action items."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ActionItem, Meeting
from app.schemas import ActionItemCreate, ActionItemResponse, ActionItemUpdate, DeleteResponse

router = APIRouter(tags=["Action Items"])


@router.post(
    "/meetings/{meeting_id}/action-items",
    response_model=ActionItemResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_action_item(
    meeting_id: str,
    payload: ActionItemCreate,
    db: Session = Depends(get_db),
) -> ActionItemResponse:
    """Add a new action item to an existing meeting."""
    meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Meeting '{meeting_id}' not found.",
        )

    cleaned_text = payload.text.strip()
    if not cleaned_text:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Action item text cannot be blank.",
        )

    item = ActionItem(
        meeting_id=meeting_id,
        text=cleaned_text,
        assignee=payload.assignee.strip() if payload.assignee and payload.assignee.strip() else None,
        is_completed=payload.is_completed,
        timestamp=payload.timestamp,
    )
    meeting.updated_at = datetime.now(timezone.utc)
    db.add(item)
    db.commit()
    db.refresh(item)
    return ActionItemResponse.model_validate(item)


@router.patch("/action-items/{item_id}", response_model=ActionItemResponse)
def update_action_item(
    item_id: int,
    payload: ActionItemUpdate,
    db: Session = Depends(get_db),
) -> ActionItemResponse:
    """Update an action item's text, assignee, completion status, or timestamp."""
    item = db.query(ActionItem).filter(ActionItem.id == item_id).first()
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Action item '{item_id}' not found.",
        )

    if payload.text is not None:
        cleaned_text = payload.text.strip()
        if not cleaned_text:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Action item text cannot be blank.",
            )
        item.text = cleaned_text

    if "assignee" in payload.model_fields_set:
        item.assignee = (
            payload.assignee.strip()
            if payload.assignee and payload.assignee.strip()
            else None
        )

    if payload.is_completed is not None:
        item.is_completed = payload.is_completed

    if "timestamp" in payload.model_fields_set:
        item.timestamp = payload.timestamp

    meeting = db.query(Meeting).filter(Meeting.id == item.meeting_id).first()
    if meeting:
        meeting.updated_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(item)
    return ActionItemResponse.model_validate(item)


@router.delete("/action-items/{item_id}", response_model=DeleteResponse)
def delete_action_item(item_id: int, db: Session = Depends(get_db)) -> DeleteResponse:
    """Delete an action item by ID."""
    item = db.query(ActionItem).filter(ActionItem.id == item_id).first()
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Action item '{item_id}' not found.",
        )

    meeting = db.query(Meeting).filter(Meeting.id == item.meeting_id).first()
    if meeting:
        meeting.updated_at = datetime.now(timezone.utc)

    db.delete(item)
    db.commit()
    return DeleteResponse(message="Action item deleted successfully", id=item_id)
