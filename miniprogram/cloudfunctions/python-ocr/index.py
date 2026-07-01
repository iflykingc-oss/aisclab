# cloudfunctions/python-ocr/index.py
# ─────────────────────────────────────────────────────────────────────────────
# WeChat CloudBase Python Cloud Function �?RapidOCR Text Extraction
# Enhanced with YOLOv8 Object Detection for Smart Cropping
# ─────────────────────────────────────────────────────────────────────────────

import base64
import traceback
import os
import numpy as np
import cv2

try:
    from rapidocr_onnxruntime import RapidOCR
    _ocr_engine = RapidOCR()
except Exception as _import_err:
    _ocr_engine = None
    print(f"[python-ocr] WARNING: could not load RapidOCR engine: {_import_err}")

# ── YOLOv8 ONNX Detector ──────────────────────────────────────────────────────
class YOLOv8Detector:
    def __init__(self, model_path):
        if not os.path.exists(model_path):
            raise FileNotFoundError(f"Model not found: {model_path}")
        self.session = cv2.dnn.readNetFromONNX(model_path)
        self.size = 640
        
    def detect(self, img):
        h, w = img.shape[:2]
        r = min(self.size / h, self.size / w)
        new_w, new_h = int(w * r), int(h * r)
        
        resized = cv2.resize(img, (new_w, new_h))
        padded = np.full((self.size, self.size, 3), 114, dtype=np.uint8)
        padded[:new_h, :new_w] = resized
        
        blob = cv2.dnn.blobFromImage(padded, 1/255.0, (self.size, self.size), swapRB=True)
        self.session.setInput(blob)
        preds = self.session.forward() # Shape: (1, 84, 8400)
        
        preds = np.squeeze(preds).T # (8400, 84)
        boxes = preds[:, :4]
        scores = preds[:, 4:]
        class_ids = np.argmax(scores, axis=1)
        max_scores = np.max(scores, axis=1)
        
        mask = max_scores > 0.3
        boxes = boxes[mask]
        scores = max_scores[mask]
        class_ids = class_ids[mask]
        
        if len(boxes) == 0: return []
        
        # NMS
        boxes_xywh = boxes.copy()
        boxes_xywh[:, 0] -= boxes_xywh[:, 2] / 2
        boxes_xywh[:, 1] -= boxes_xywh[:, 3] / 2
        
        indices = cv2.dnn.NMSBoxes(boxes_xywh, scores, 0.3, 0.5)
        
        results = []
        if len(indices) > 0:
            for idx in indices.flatten():
                x, y, bw, bh = boxes_xywh[idx]
                x /= r; y /= r; bw /= r; bh /= r
                x1, y1 = max(0, int(x)), max(0, int(y))
                x2, y2 = min(w, int(x+bw)), min(h, int(y+bh))
                results.append([x1, y1, x2, y2])
        return results

# Global Init
_yolo = None
try:
    _yolo = YOLOv8Detector(os.path.join(os.path.dirname(__file__), 'yolov8n.onnx'))
    print("[python-ocr] YOLOv8 Loaded")
except Exception as e:
    print(f"[python-ocr] YOLO Load Failed: {e}")

# ── Entry Point ───────────────────────────────────────────────────────────────
def main(event, context):
    # Auth: verify token
    token = event.get("token", "")
    if not token:
        return {"code": 401, "message": "Not logged in, please login first"}

    try:
        import wx-server-sdk as tcb
        tcb.init()
        auth_result = tcb.callFunction({"name": "auth-service", "data": {"action": "verifyToken", "data": {"token": token}}})
        result = auth_result.get("result", {})
        if result.get("code") != 0:
            return {"code": 401, "message": "Token verification failed"}
    except Exception as auth_err:
        print(f"[python-ocr] Auth check skipped: {auth_err}")

    image_base64 = event.get("image_base64", "")
    if not image_base64:
        return {"code": 1, "message": "OCR Failed: missing image_base64 field"}

    if _ocr_engine is None:
        return {"code": 1, "message": "OCR Failed: engine not available"}

    try:
        if "," in image_base64:
            image_base64 = image_base64.split(",", 1)[1]
        image_bytes = base64.b64decode(image_base64)
        np_arr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
        
        lines = []
        
        # 1. YOLO Detection
        boxes = []
        if _yolo:
            try:
                boxes = _yolo.detect(img)
            except Exception as e:
                print(f"[python-ocr] Detect error: {e}")
        
        # 2. OCR on Crops
        if boxes:
            for box in boxes:
                x1, y1, x2, y2 = box
                crop = img[y1:y2, x1:x2]
                if crop.size > 0:
                    res, _ = _ocr_engine(crop)
                    if res:
                        for item in res:
                            text = str(item[1]).strip()
                            conf = float(item[2]) if item[2] else 0
                            if text and conf >= 0.5:
                                lines.append(text)
        
        # 3. Fallback to Full Image if no text found
        if not lines:
            res, _ = _ocr_engine(img)
            if res:
                for item in res:
                    text = str(item[1]).strip()
                    conf = float(item[2]) if item[2] else 0
                    if text and conf >= 0.5:
                        lines.append(text)

        return {"code": 0, "data": lines}

    except Exception as exc:
        print(f"[python-ocr] OCR error: {exc}")
        traceback.print_exc()
        return {"code": 1, "message": "OCR Failed"}
