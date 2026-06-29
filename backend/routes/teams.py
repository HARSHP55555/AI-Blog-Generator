from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Optional
from datetime import datetime
import uuid

import db_store
import auth_utils
from dependencies import get_current_user, require_roles
from schemas import UserCreate, UserUpdate, UserResponse, PasswordResetRequest

router = APIRouter(prefix="/api/team", tags=["team"])

@router.get("/members", response_model=List[UserResponse])
async def list_team_members(
    search: Optional[str] = "",
    role: Optional[str] = "All",
    current_user: dict = Depends(require_roles(["SUPER_ADMIN", "ADMIN"]))
):
    """Lists, searches, and filters team members. Accessible by SUPER_ADMIN and ADMIN."""
    try:
        members = db_store.db_get_team_members(search_query=search, role_filter=role)
        return members
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch team members: {str(e)}"
        )

@router.post("/members", response_model=UserResponse)
async def create_team_member(
    req: UserCreate,
    current_user: dict = Depends(require_roles(["SUPER_ADMIN", "ADMIN"]))
):
    """Creates a new team member. Enforces RBAC creation rules."""
    # Normalize email
    email = req.email.strip().lower()
    
    # Check if user already exists
    existing = db_store.db_get_user_by_email(email)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists."
        )
        
    # Enforce RBAC rules
    creator_role = current_user.get("role")
    target_role = req.role.strip()
    
    # 1. No one can create a SUPER_ADMIN via this endpoint
    if target_role == "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Creating SUPER_ADMIN accounts is disabled."
        )
        
    # 2. Only SUPER_ADMIN can create ADMIN
    if target_role == "ADMIN" and creator_role != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only a Super Admin is authorized to create Admin accounts."
        )
        
    # Standard properties
    member_id = str(uuid.uuid4())
    now = datetime.utcnow().isoformat()
    
    user_doc = {
        "id": member_id,
        "first_name": req.first_name.strip(),
        "last_name": req.last_name.strip(),
        "designation": req.designation.strip(),
        "email": email,
        "phone": req.phone.strip(),
        "password_hash": auth_utils.hash_password(req.password),
        "role": target_role,
        "status": "Active",
        "created_by": current_user.get("email"),
        "created_at": now,
        "updated_at": now,
        "last_login": None
    }
    
    created = db_store.db_create_team_member(user_doc)
    return created

@router.put("/members/{id}", response_model=UserResponse)
async def update_team_member(
    id: str,
    req: UserUpdate,
    current_user: dict = Depends(require_roles(["SUPER_ADMIN", "ADMIN"]))
):
    """Updates team member details. Enforces RBAC protection guards."""
    member = db_store.db_get_user_by_id(id)
    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team member not found."
        )
        
    creator_role = current_user.get("role")
    target_role = member.get("role")
    
    # 1. ADMIN cannot modify a SUPER_ADMIN user
    if target_role == "SUPER_ADMIN" and creator_role != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to modify a Super Admin account."
        )
        
    # 2. ADMIN cannot escalate a user to ADMIN or escalate their own role
    if req.role == "SUPER_ADMIN" and member.get("role") != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Promoting accounts to SUPER_ADMIN is disabled."
        )
    if req.role == "ADMIN" and target_role != "ADMIN" and creator_role != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Super Admins can promote users to Admin."
        )
        
    update_data = {
        "first_name": req.first_name.strip(),
        "last_name": req.last_name.strip(),
        "designation": req.designation.strip(),
        "phone": req.phone.strip(),
        "role": req.role,
        "status": req.status,
        "updated_at": datetime.utcnow().isoformat()
    }
    
    success = db_store.db_update_team_member(id, update_data)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update member in database."
        )
        
    # Return updated member
    updated_member = db_store.db_get_user_by_id(id)
    return updated_member

@router.delete("/members/{id}")
async def delete_team_member(
    id: str,
    current_user: dict = Depends(require_roles(["SUPER_ADMIN", "ADMIN"]))
):
    """Deletes a team member. Restricts self-deletion and admin-on-super-admin actions."""
    member = db_store.db_get_user_by_id(id)
    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team member not found."
        )
        
    # Prevent self-deletion
    if id == current_user.get("id"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Self-deletion is blocked to prevent lockouts. Have another admin delete your account."
        )
        
    creator_role = current_user.get("role")
    target_role = member.get("role")
    
    # ADMIN cannot delete a SUPER_ADMIN or ADMIN
    if target_role == "SUPER_ADMIN" and creator_role != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only a Super Admin can delete a Super Admin."
        )
    if target_role == "ADMIN" and creator_role != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only a Super Admin can delete Admin accounts."
        )
        
    success = db_store.db_delete_team_member(id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete member from database."
        )
        
    return {"status": "success", "message": "Team member successfully deleted."}

@router.post("/members/{id}/reset-password")
async def reset_member_password(
    id: str,
    req: PasswordResetRequest,
    current_user: dict = Depends(require_roles(["SUPER_ADMIN", "ADMIN"]))
):
    """Allows admins or super admins to reset a user's password."""
    member = db_store.db_get_user_by_id(id)
    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team member not found."
        )
        
    creator_role = current_user.get("role")
    target_role = member.get("role")
    
    # ADMIN cannot reset SUPER_ADMIN or other ADMIN passwords
    if target_role == "SUPER_ADMIN" and creator_role != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to reset the Super Admin password."
        )
    if target_role == "ADMIN" and creator_role != "SUPER_ADMIN" and id != current_user.get("id"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only a Super Admin can reset Admin passwords."
        )
        
    hashed = auth_utils.hash_password(req.password)
    success = db_store.db_update_team_member(id, {"password_hash": hashed, "updated_at": datetime.utcnow().isoformat()})
    if not success:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to reset password."
        )
        
    return {"status": "success", "message": "Password reset successfully."}

@router.post("/members/{id}/toggle-status", response_model=UserResponse)
async def toggle_member_status(
    id: str,
    current_user: dict = Depends(require_roles(["SUPER_ADMIN", "ADMIN"]))
):
    """Toggles the status of a team member (Active <-> Inactive)."""
    member = db_store.db_get_user_by_id(id)
    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team member not found."
        )
        
    # Prevent self-disabling/toggling
    if id == current_user.get("id"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot disable or toggle your own account status."
        )
        
    creator_role = current_user.get("role")
    target_role = member.get("role")
    
    # 1. ADMIN cannot toggle a SUPER_ADMIN status
    if target_role == "SUPER_ADMIN" and creator_role != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to toggle a Super Admin's status."
        )
        
    # 2. ADMIN cannot toggle another ADMIN status
    if target_role == "ADMIN" and creator_role != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only a Super Admin can toggle Admin account status."
        )
        
    current_status = member.get("status", "Active")
    new_status = "Inactive" if current_status == "Active" else "Active"
    
    update_data = {
        "status": new_status,
        "updated_at": datetime.utcnow().isoformat()
    }
    
    success = db_store.db_update_team_member(id, update_data)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update member status in database."
        )
        
    updated_member = db_store.db_get_user_by_id(id)
    return updated_member

