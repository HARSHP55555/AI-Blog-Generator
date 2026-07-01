from fastapi import APIRouter, HTTPException, Query
import logging
import db_store

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/users", tags=["users"])

@router.get("")
async def get_all_users(role: str = Query("USER", description="Role of the requesting user")):
    """
    Returns users based on the requester's role.
    SUPER_ADMIN can see all users.
    ADMIN can see only USERs.
    USER cannot see anyone (returns empty).
    """
    try:
        if role == "USER":
            return {"status": "success", "users": []}
            
        all_users = db_store.get_users()
        
        if role == "SUPER_ADMIN":
            return {"status": "success", "users": all_users}
            
        if role == "ADMIN":
            # Admin only sees users
            filtered = [u for u in all_users if u.get("role") == "USER"]
            return {"status": "success", "users": filtered}
            
        return {"status": "success", "users": []}
    except Exception as e:
        logger.exception("Get users error")
        raise HTTPException(status_code=500, detail=str(e))
