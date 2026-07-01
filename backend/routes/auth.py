from fastapi import APIRouter, HTTPException, Request, Depends
from fastapi.security import OAuth2PasswordBearer
import logging
import os
import jwt
from datetime import datetime, timedelta
import db_store
from schemas import RegisterRequest, LoginRequest

JWT_SECRET = os.getenv("JWT_SECRET", "super-secret-default-key")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 1 day

def create_access_token(data: dict, expires_delta: timedelta | None = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return encoded_jwt

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/register")
async def api_register(req: RegisterRequest):
    try:
        user = db_store.db_register_user(
            email=req.email,
            password_raw=req.password,
            first_name=req.first_name,
            last_name=req.last_name,
            company=req.company,
            role=req.role
        )
        if not user:
            raise HTTPException(status_code=400, detail="User with this email already exists.")
        return {"status": "success", "user": user}
    except Exception as e:
        logger.exception("Register error")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/login")
async def api_login(req: LoginRequest, request: Request):
    try:
        ip_address = request.client.host if request.client else "unknown"
        device_info = request.headers.get("User-Agent", "unknown")
        user = db_store.db_login_user(
            email=req.email,
            password_raw=req.password,
            ip_address=ip_address,
            device_info=device_info
        )
        if not user:
            raise HTTPException(status_code=401, detail="Invalid email or password.")
            
        access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            data={"sub": user["email"], "role": user.get("role", "USER")},
            expires_delta=access_token_expires
        )
        
        return {
            "status": "success",
            "access_token": access_token,
            "token_type": "bearer",
            "user": user
        }
    except Exception as e:
        logger.exception("Login error")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/logout")
async def api_logout(request: Request):
    # For a stateless JWT, we mainly just record the logout event.
    # The frontend will delete the token.
    # In a full implementation, we might extract the user from the token
    # using a Depends(get_current_user) but for this endpoint we'll just
    # take the email from the request body if sent, or rely on token.
    # For now, let's parse a simple body if provided or just return success.
    try:
        body = await request.json()
        email = body.get("email")
        if email:
            db_store.db_logout_user(email)
    except Exception:
        pass # Ignore body parsing errors
        
    return {"status": "success", "message": "Logged out successfully"}
