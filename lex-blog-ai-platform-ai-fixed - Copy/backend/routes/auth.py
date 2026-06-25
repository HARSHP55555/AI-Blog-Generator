from fastapi import APIRouter, HTTPException
import logging
import db_store
from schemas import RegisterRequest, LoginRequest

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/register")
async def api_register(req: RegisterRequest):
    try:
        user = db_store.db_register_user(
            email=req.email,
            password_raw=req.password,
            first_name=req.first_name,
            last_name=req.last_name
        )
        if not user:
            raise HTTPException(status_code=400, detail="User with this email already exists.")
        return {"status": "success", "user": user}
    except Exception as e:
        logger.exception("Register error")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/login")
async def api_login(req: LoginRequest):
    try:
        user = db_store.db_login_user(
            email=req.email,
            password_raw=req.password
        )
        if not user:
            raise HTTPException(status_code=401, detail="Invalid email or password.")
        return {"status": "success", "user": user}
    except Exception as e:
        logger.exception("Login error")
        raise HTTPException(status_code=500, detail=str(e))
