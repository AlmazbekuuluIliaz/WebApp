from fastapi import FastAPI
from fastapi.responses import HTMLResponse, Response

from app.api.routes import api_router

app = FastAPI(title="Beatris API", version="1.0.0")
app.include_router(api_router)


@app.get("/admin", response_class=HTMLResponse, include_in_schema=False)
@app.get("/admin/", response_class=HTMLResponse, include_in_schema=False)
@app.get("/admin.html", response_class=HTMLResponse, include_in_schema=False)
def serve_admin_html():
    with open("admin.html", "r", encoding="utf-8") as f:
        return HTMLResponse(content=f.read())


@app.get("/admin.js", include_in_schema=False)
def serve_admin_js():
    with open("admin.js", "r", encoding="utf-8") as f:
        return Response(content=f.read(), media_type="application/javascript")


@app.get("/admin.css", include_in_schema=False)
def serve_admin_css():
    with open("admin.css", "r", encoding="utf-8") as f:
        return Response(content=f.read(), media_type="text/css")
