from fastapi import APIRouter, HTTPException, status
import logging
import db_store
import auth_utils
from schemas import RegisterRequest, LoginRequest

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/register")
async def api_register(req: RegisterRequest):
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Self-registration is disabled. Please contact an administrator to create an account."
    )


@router.post("/login")
async def api_login(req: LoginRequest):
    try:
        user = db_store.db_login_user(
            email=req.email,
            password_raw=req.password
        )
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password."
            )
            
        token_payload = {
            "id": user["id"],
            "email": user["email"],
            "role": user["role"]
        }
        token = auth_utils.create_access_token(token_payload)
        
        return {
            "status": "success",
            "token": token,
            "user": user
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Login error")
        raise HTTPException(status_code=500, detail=str(e))

