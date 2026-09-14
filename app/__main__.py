import os

import uvicorn

from app.main import APP_HOST, APP_PORT

if __name__ == "__main__":
    port = int(os.environ.get("PORT", APP_PORT))
    uvicorn.run("app.main:app", host=APP_HOST, port=port, reload=False)
