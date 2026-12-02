from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI
from sqlalchemy import text

from app.models.user import User
from app.models.progress import Progress
from app.database import engine, Base
from app.models.user import User
from app.routes import auth_routes
from app.routes import body_routes
from app.models.progress import Progress
from app.routes import progress_routes
from app.routes.progress_routes import router as progress_router
from app.routes import dashboard_routes
from app.routes import ai_routes
from app.routes import coach_routes
from app.routes import analysis_routes

app = FastAPI(title="DailyFuel API")

Base.metadata.create_all(bind=engine)

app.include_router(auth_routes.router)
app.include_router(body_routes.router)
app.include_router(progress_routes.router, prefix="/progress")
app.include_router(dashboard_routes.router, prefix="/dashboard")
app.include_router(ai_routes.router)
app.include_router(coach_routes.router)
app.include_router(analysis_routes.router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {"message": "DailyFuel backend is running"}


@app.get("/db-test")
def db_test():

    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))

    return {"database": "connected"}