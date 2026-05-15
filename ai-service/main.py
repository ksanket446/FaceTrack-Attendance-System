from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import face_utils
import liveness
import uvicorn
import traceback

app = FastAPI(title="FaceTrack AI Service")

class EncodeRequest(BaseModel):
    image_base64: str

class VerifyRequest(BaseModel):
    stored_encoding: List[float]
    captured_image_base64: str

class LivenessRequest(BaseModel):
    image_base64: str

@app.post("/encode")
async def encode_face(req: EncodeRequest):
    try:
        img = face_utils.base64_to_cv2(req.image_base64)
        encoding = face_utils.get_face_encoding(img)
        return {"encoding": encoding}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/verify")
async def verify_face_match(req: VerifyRequest):
    try:
        img = face_utils.base64_to_cv2(req.captured_image_base64)
        result = face_utils.verify_face(req.stored_encoding, img)
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/liveness")
async def check_face_liveness(req: LivenessRequest):
    try:
        img = face_utils.base64_to_cv2(req.image_base64)
        is_live, message = liveness.check_liveness(img)
        return {"isLive": is_live, "message": message}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
