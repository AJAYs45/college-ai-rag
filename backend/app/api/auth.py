from fastapi import APIRouter, Depends
from fastapi.security import OAuth2PasswordRequestForm  # <-- ही नवीन ओळ ऍड केली
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.auth import UserRegister, Token, UserOut  # <-- इथून UserLogin काढला
from app.services.auth_service import register_user, authenticate_user, issue_token
from app.auth.dependencies import get_current_user
from app.models.user import User

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])

@router.post("/register", response_model=Token, status_code=201)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    user = register_user(db, payload)
    token = issue_token(user)
    return Token(access_token=token, user=UserOut.model_validate(user))

# 👇 इथे आपण लॉगिनचा राऊट बदलला आहे (Swagger ला सपोर्ट करण्यासाठी) 👇
@router.post("/login", response_model=Token)
def login(payload: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    # Swagger username हा शब्द पाठवतो, पण आपण तिथे आपला email टाकणार आहोत
    user = authenticate_user(db, payload.username, payload.password)
    token = issue_token(user)
    return Token(access_token=token, user=UserOut.model_validate(user))

@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return current_user